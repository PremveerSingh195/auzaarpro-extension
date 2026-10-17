import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Download,
  Copy,
  Check,
  RotateCcw,
  RotateCw,
  Trash2,
  ArrowUpRight,
  Minus,
  Square,
  Circle,
  Type,
  Pen,
  Highlighter,
  ListOrdered,
  Grid3X3,
  Crop,
  X,
  Palette,
  CheckSquare,
  SquareDashed,
  Layers,
} from 'lucide-react';
import { CaptureResult } from './types';
import { getShadowRootMount } from './portalHelper';

interface ImageStudioModalProps {
  initialResult: CaptureResult;
  onSave: (updatedDataUrl: string) => void;
  onClose: () => void;
}

type StudioTool =
  | 'pen'
  | 'highlighter'
  | 'arrow'
  | 'line'
  | 'rect'
  | 'circle'
  | 'step'
  | 'blur'
  | 'text'
  | 'crop';

interface DrawingAction {
  type: StudioTool;
  color: string;
  size: number;
  isFilled?: boolean;
  points?: { x: number; y: number }[];
  start?: { x: number; y: number };
  end?: { x: number; y: number };
  text?: string;
  stepNumber?: number;
}

const COLOR_SWATCHES = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#eab308', // Yellow
  '#22c55e', // Green
  '#3b82f6', // Blue
  '#a855f7', // Purple
  '#ec4899', // Pink
  '#ffffff', // White
  '#111827', // Black
];

const STROKE_SIZES = [
  { label: 'S', value: 2 },
  { label: 'M', value: 4 },
  { label: 'L', value: 8 },
];

const GRADIENTS = [
  { id: 'violet', name: 'Midnight Violet', c1: '#1e1b4b', c2: '#312e81' },
  { id: 'aurora', name: 'Aurora Sunset', c1: '#4338ca', c2: '#db2777' },
  { id: 'space', name: 'Deep Space', c1: '#0f172a', c2: '#1e293b' },
  { id: 'emerald', name: 'Emerald Cyber', c1: '#064e3b', c2: '#0284c7' },
  { id: 'sunset', name: 'Sunset Glow', c1: '#ea580c', c2: '#e11d48' },
  { id: 'slate', name: 'Dark Slate', c1: '#181920', c2: '#181920' },
];

export const ImageStudioModal: React.FC<ImageStudioModalProps> = ({
  initialResult,
  onSave,
  onClose,
}) => {
  // Primary tool state
  const [activeTool, setActiveTool] = useState<StudioTool>('arrow');
  const [activeColor, setActiveColor] = useState<string>('#ef4444');
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [outputFormat, setOutputFormat] = useState<'png' | 'jpeg'>('png');
  const [isShapeFilled, setIsShapeFilled] = useState<boolean>(false);

  // History state for undo & redo
  const [history, setHistory] = useState<DrawingAction[]>([]);
  const [redoStack, setRedoStack] = useState<DrawingAction[]>([]);

  // Action status indicators
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // Background frame beautify settings
  const [backgroundEnabled, setBackgroundEnabled] = useState<boolean>(false);
  const [bgGradientIndex, setBgGradientIndex] = useState<number>(0);
  const [bgPadding, setBgPadding] = useState<number>(48);
  const [showMacHeader, setShowMacHeader] = useState<boolean>(true);
  const [showBgSettings, setShowBgSettings] = useState<boolean>(false);

  // In-canvas Text placement state
  const [activeTextInput, setActiveTextInput] = useState<{
    x: number;
    y: number;
    text: string;
  } | null>(null);

  // In-canvas Crop selection state
  const [cropBox, setCropBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  // Active image data URL (updates when cropped) and crop undo history
  const [currentImageDataUrl, setCurrentImageDataUrl] = useState<string>(initialResult.dataUrl);
  const [cropHistoryStack, setCropHistoryStack] = useState<string[]>([]);

  // Canvas interaction refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);
  const currentActionRef = useRef<DrawingAction | null>(null);
  const baseImageRef = useRef<HTMLImageElement | null>(null);

  // Calculate next step number dynamically based on existing step items in history
  const nextStepNumber = history.filter((a) => a.type === 'step').length + 1;

  // Arrow drawing function
  const drawArrow = (
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    size: number
  ) => {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const distance = Math.hypot(dx, dy);
    if (distance < 2) return;

    const headLen = Math.min(distance * 0.45, Math.max(12, size * 3.5));
    const angle = Math.atan2(dy, dx);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(toX, toY);
    ctx.stroke();

    // Arrowhead triangle
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(
      toX - headLen * Math.cos(angle - Math.PI / 6),
      toY - headLen * Math.sin(angle - Math.PI / 6)
    );
    ctx.lineTo(
      toX - headLen * Math.cos(angle + Math.PI / 6),
      toY - headLen * Math.sin(angle + Math.PI / 6)
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Mosaic / Pixelate privacy blur
  const applyMosaicBlur = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number
  ) => {
    if (w <= 0 || h <= 0) return;
    try {
      const imgData = ctx.getImageData(x, y, w, h);
      const pixelSize = 10;
      for (let py = 0; py < h; py += pixelSize) {
        for (let px = 0; px < w; px += pixelSize) {
          const i = (py * w + px) * 4;
          const r = imgData.data[i];
          const g = imgData.data[i + 1];
          const b = imgData.data[i + 2];
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(x + px, y + py, Math.min(pixelSize, w - px), Math.min(pixelSize, h - py));
        }
      }
    } catch {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(x, y, w, h);
    }
  };

  // Render all annotations onto canvas context
  const drawAnnotations = (
    ctx: CanvasRenderingContext2D,
    offsetX: number,
    offsetY: number,
    actions: DrawingAction[]
  ) => {
    actions.forEach((act) => {
      ctx.save();
      ctx.strokeStyle = act.color;
      ctx.fillStyle = act.color;
      ctx.lineWidth = act.size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // 1. Pen Tool (Freehand)
      if (act.type === 'pen' && act.points && act.points.length > 1) {
        ctx.beginPath();
        ctx.moveTo(act.points[0].x + offsetX, act.points[0].y + offsetY);
        for (let i = 1; i < act.points.length; i++) {
          ctx.lineTo(act.points[i].x + offsetX, act.points[i].y + offsetY);
        }
        ctx.stroke();
      }
      // 2. Highlighter Tool (Semi-transparent wide stroke)
      else if (act.type === 'highlighter' && act.points && act.points.length > 1) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = act.color;
        ctx.lineWidth = Math.max(16, act.size * 5);
        ctx.lineCap = 'square';
        ctx.beginPath();
        ctx.moveTo(act.points[0].x + offsetX, act.points[0].y + offsetY);
        for (let i = 1; i < act.points.length; i++) {
          ctx.lineTo(act.points[i].x + offsetX, act.points[i].y + offsetY);
        }
        ctx.stroke();
        ctx.restore();
      }
      // 3. Arrow Tool
      else if (act.type === 'arrow' && act.start && act.end) {
        drawArrow(
          ctx,
          act.start.x + offsetX,
          act.start.y + offsetY,
          act.end.x + offsetX,
          act.end.y + offsetY,
          act.size
        );
      }
      // 4. Straight Line Tool
      else if (act.type === 'line' && act.start && act.end) {
        ctx.beginPath();
        ctx.moveTo(act.start.x + offsetX, act.start.y + offsetY);
        ctx.lineTo(act.end.x + offsetX, act.end.y + offsetY);
        ctx.stroke();
      }
      // 5. Rectangle Tool (Box / Fill)
      else if (act.type === 'rect' && act.start && act.end) {
        const x = Math.min(act.start.x, act.end.x) + offsetX;
        const y = Math.min(act.start.y, act.end.y) + offsetY;
        const w = Math.abs(act.end.x - act.start.x);
        const h = Math.abs(act.end.y - act.start.y);
        if (act.isFilled) {
          ctx.fillStyle = act.color;
          ctx.fillRect(x, y, w, h);
        } else {
          ctx.strokeRect(x, y, w, h);
        }
      }
      // 6. Circle Tool (Outline / Fill)
      else if (act.type === 'circle' && act.start && act.end) {
        const x1 = act.start.x + offsetX;
        const y1 = act.start.y + offsetY;
        const x2 = act.end.x + offsetX;
        const y2 = act.end.y + offsetY;
        const centerX = (x1 + x2) / 2;
        const centerY = (y1 + y2) / 2;
        const radiusX = Math.abs(x2 - x1) / 2;
        const radiusY = Math.abs(y2 - y1) / 2;
        ctx.beginPath();
        ctx.ellipse(centerX, centerY, Math.max(1, radiusX), Math.max(1, radiusY), 0, 0, Math.PI * 2);
        if (act.isFilled) {
          ctx.fillStyle = act.color;
          ctx.fill();
        } else {
          ctx.stroke();
        }
      }
      // 7. Step Badge Tool (①, ②, ③...)
      else if (act.type === 'step' && act.start) {
        const badgeRadius = Math.max(13, act.size * 3.5);
        const bx = act.start.x + offsetX;
        const by = act.start.y + offsetY;

        // Shadow
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;

        // Circle background
        ctx.beginPath();
        ctx.arc(bx, by, badgeRadius, 0, Math.PI * 2);
        ctx.fillStyle = act.color;
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // Step number text
        ctx.fillStyle = act.color === '#ffffff' ? '#000000' : '#ffffff';
        ctx.font = `bold ${Math.round(badgeRadius * 1.15)}px 'Inter', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(act.stepNumber || 1), bx, by);
      }
      // 8. Mosaic Privacy Blur Tool
      else if (act.type === 'blur' && act.start && act.end) {
        const x = Math.min(act.start.x, act.end.x) + offsetX;
        const y = Math.min(act.start.y, act.end.y) + offsetY;
        const w = Math.abs(act.end.x - act.start.x);
        const h = Math.abs(act.end.y - act.start.y);
        applyMosaicBlur(ctx, x, y, w, h);
      }
      // 9. Text Tool
      else if (act.type === 'text' && act.start && act.text) {
        const fontSize = Math.max(16, act.size * 5);
        ctx.font = `600 ${fontSize}px 'Inter', sans-serif`;
        const metrics = ctx.measureText(act.text);
        const textW = metrics.width;
        const textH = fontSize;

        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.beginPath();
        ctx.roundRect(act.start.x + offsetX - 6, act.start.y + offsetY - textH - 2, textW + 12, textH + 8, 4);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = act.color;
        ctx.fillText(act.text, act.start.x + offsetX, act.start.y + offsetY);
      }

      ctx.restore();
    });
  };

  // Perform render without reallocating canvas dimensions
  const renderCanvas = useCallback(
    (extraAction?: DrawingAction) => {
      const canvas = canvasRef.current;
      const baseImg = baseImageRef.current;
      if (!canvas || !baseImg) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      try {
        const imgW = baseImg.naturalWidth;
        const imgH = baseImg.naturalHeight;
        const pad = backgroundEnabled ? bgPadding : 0;
        const titleBarH = backgroundEnabled && showMacHeader ? 36 : 0;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (backgroundEnabled) {
          const gradConfig = GRADIENTS[bgGradientIndex % GRADIENTS.length];
          const bgGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
          bgGrad.addColorStop(0, gradConfig.c1);
          bgGrad.addColorStop(1, gradConfig.c2);
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          const cardX = pad;
          const cardY = pad;
          const cardW = imgW;
          const cardH = imgH + titleBarH;
          const cardRadius = 12;

          // Shadow
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = 40;
          ctx.shadowOffsetY = 20;

          ctx.beginPath();
          ctx.roundRect(cardX, cardY, cardW, cardH, cardRadius);
          ctx.fillStyle = '#0f172a';
          ctx.fill();
          ctx.restore();

          // macOS Header Window Frame
          if (showMacHeader) {
            ctx.fillStyle = '#161822';
            ctx.beginPath();
            ctx.roundRect(cardX, cardY, cardW, titleBarH, [cardRadius, cardRadius, 0, 0]);
            ctx.fill();

            // 3 Traffic light dots (Red, Yellow, Green)
            const dotY = cardY + titleBarH / 2;
            const dots = ['#ff5f56', '#ffbd2e', '#27c93f'];
            dots.forEach((dotColor, i) => {
              ctx.beginPath();
              ctx.arc(cardX + 16 + i * 16, dotY, 5, 0, Math.PI * 2);
              ctx.fillStyle = dotColor;
              ctx.fill();
            });

            // Page title in center
            ctx.fillStyle = '#94a3b8';
            ctx.font = "500 11.5px 'Inter', sans-serif";
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const displayTitle = (initialResult.pageTitle || 'Auzaar Pro').slice(0, 42);
            ctx.fillText(displayTitle, cardX + cardW / 2, dotY);
          }

          // Clip image to frame
          const imgY = cardY + titleBarH;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(cardX, imgY, imgW, imgH, showMacHeader ? [0, 0, cardRadius, cardRadius] : cardRadius);
          ctx.clip();
          ctx.drawImage(baseImg, cardX, imgY);

          const allActions = extraAction ? [...history, extraAction] : history;
          drawAnnotations(ctx, cardX, imgY, allActions);
          ctx.restore();
        } else {
          ctx.drawImage(baseImg, 0, 0);
          const allActions = extraAction ? [...history, extraAction] : history;
          drawAnnotations(ctx, 0, 0, allActions);
        }

        // Draw interactive crop box overlay if in Crop mode
        if (activeTool === 'crop' && cropBox && cropBox.w > 0 && cropBox.h > 0) {
          ctx.save();
          const offX = backgroundEnabled ? pad : 0;
          const offY = backgroundEnabled ? pad + (showMacHeader ? 36 : 0) : 0;
          const rx = cropBox.x + offX;
          const ry = cropBox.y + offY;

          // Shaded backdrop around crop rect (strictly bounded)
          ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
          // Top
          if (cropBox.y > 0) {
            ctx.fillRect(offX, offY, imgW, cropBox.y);
          }
          // Bottom
          const bottomH = imgH - (cropBox.y + cropBox.h);
          if (bottomH > 0) {
            ctx.fillRect(offX, ry + cropBox.h, imgW, bottomH);
          }
          // Left
          if (cropBox.x > 0) {
            ctx.fillRect(offX, ry, cropBox.x, cropBox.h);
          }
          // Right
          const rightW = imgW - (cropBox.x + cropBox.w);
          if (rightW > 0) {
            ctx.fillRect(rx + cropBox.w, ry, rightW, cropBox.h);
          }

          // Crop outline border
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.strokeRect(rx, ry, cropBox.w, cropBox.h);

          // Corner handles
          const handleSize = 8;
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 2;
          ctx.setLineDash([]);
          const corners = [
            [rx, ry],
            [rx + cropBox.w, ry],
            [rx, ry + cropBox.h],
            [rx + cropBox.w, ry + cropBox.h],
          ];
          corners.forEach(([cx, cy]) => {
            ctx.fillRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
            ctx.strokeRect(cx - handleSize / 2, cy - handleSize / 2, handleSize, handleSize);
          });

          ctx.restore();
        }
      } catch (e) {
        console.warn('[Auzaar Pro Studio] Render canvas error:', e);
      }
    },
    [history, backgroundEnabled, bgGradientIndex, bgPadding, showMacHeader, cropBox, activeTool, initialResult.pageTitle]
  );

  // Sync canvas dimensions when beautify background mode or padding changes
  useEffect(() => {
    const canvas = canvasRef.current;
    const baseImg = baseImageRef.current;
    if (!canvas || !baseImg) return;

    const pad = backgroundEnabled ? bgPadding : 0;
    const titleBarH = backgroundEnabled && showMacHeader ? 36 : 0;
    const targetW = baseImg.naturalWidth + pad * 2;
    const targetH = baseImg.naturalHeight + pad * 2 + titleBarH;

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    renderCanvas();
  }, [backgroundEnabled, bgPadding, showMacHeader, renderCanvas]);

  // Load current image (initial screenshot or when cropped / reverted)
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = currentImageDataUrl;
    img.onload = () => {
      baseImageRef.current = img;
      const canvas = canvasRef.current;
      if (canvas) {
        const pad = backgroundEnabled ? bgPadding : 0;
        const titleBarH = backgroundEnabled && showMacHeader ? 36 : 0;
        canvas.width = img.naturalWidth + pad * 2;
        canvas.height = img.naturalHeight + pad * 2 + titleBarH;
      }
      renderCanvas();
    };
  }, [currentImageDataUrl]);

  // Redraw when history, crop box, or tool changes
  useEffect(() => {
    renderCanvas();
  }, [history, cropBox, activeTool, renderCanvas]);

  // ESC key closes modal cleanly
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (showBgSettings) {
          setShowBgSettings(false);
          return;
        }
        if (cropBox) {
          setCropBox(null);
          return;
        }
        if (activeTextInput) {
          setActiveTextInput(null);
          return;
        }
        onClose();
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        e.stopPropagation();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [history, redoStack, cropBox, activeTextInput, showBgSettings, onClose]);

  // Canvas Mouse Coordinates relative to original image
  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);

    let x = (e.clientX - rect.left) * scaleX;
    let y = (e.clientY - rect.top) * scaleY;

    if (backgroundEnabled) {
      x -= bgPadding;
      y -= bgPadding + (showMacHeader ? 36 : 0);
    }

    return { x: Math.round(x), y: Math.round(y) };
  };

  // POINTER EVENTS WITH POINTER CAPTURE (100% reliable drawing)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    const coords = getCanvasCoords(e);
    isDrawingRef.current = true;
    startPointRef.current = coords;

    // 1. Text Tool -> open inline input right at cursor location!
    if (activeTool === 'text') {
      setActiveTextInput({ x: coords.x, y: coords.y, text: '' });
      isDrawingRef.current = false;
      return;
    }

    // 2. Step Badge Tool -> place numbered bubble immediately
    if (activeTool === 'step') {
      setHistory((prev) => [
        ...prev,
        {
          type: 'step',
          color: activeColor,
          size: strokeWidth,
          start: coords,
          stepNumber: nextStepNumber,
        },
      ]);
      setRedoStack([]);
      isDrawingRef.current = false;
      return;
    }

    // 3. Crop Tool
    if (activeTool === 'crop') {
      const baseImg = baseImageRef.current;
      const maxX = baseImg ? baseImg.naturalWidth : coords.x;
      const maxY = baseImg ? baseImg.naturalHeight : coords.y;
      const cx = Math.max(0, Math.min(maxX, coords.x));
      const cy = Math.max(0, Math.min(maxY, coords.y));
      startPointRef.current = { x: cx, y: cy };
      setCropBox({ x: cx, y: cy, w: 0, h: 0 });
      return;
    }

    // 4. Freehand Pen or Highlighter
    if (activeTool === 'pen' || activeTool === 'highlighter') {
      currentActionRef.current = {
        type: activeTool,
        color: activeColor,
        size: strokeWidth,
        points: [coords],
      };
    }
    // 5. Shapes & Arrows & Blur
    else {
      currentActionRef.current = {
        type: activeTool,
        color: activeColor,
        size: strokeWidth,
        isFilled: isShapeFilled,
        start: coords,
        end: coords,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    const coords = getCanvasCoords(e);

    // Crop dragging (safely bounded within image)
    if (activeTool === 'crop' && startPointRef.current) {
      const baseImg = baseImageRef.current;
      const maxX = baseImg ? baseImg.naturalWidth : coords.x;
      const maxY = baseImg ? baseImg.naturalHeight : coords.y;
      const curX = Math.max(0, Math.min(maxX, coords.x));
      const curY = Math.max(0, Math.min(maxY, coords.y));

      const x = Math.min(startPointRef.current.x, curX);
      const y = Math.min(startPointRef.current.y, curY);
      const w = Math.abs(curX - startPointRef.current.x);
      const h = Math.abs(curY - startPointRef.current.y);
      setCropBox({ x, y, w, h });
      renderCanvas();
      return;
    }

    if (!currentActionRef.current) return;

    if (
      (activeTool === 'pen' || activeTool === 'highlighter') &&
      currentActionRef.current.points
    ) {
      currentActionRef.current.points.push(coords);
      renderCanvas(currentActionRef.current);
    } else if (currentActionRef.current.start) {
      currentActionRef.current.end = coords;
      renderCanvas(currentActionRef.current);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    isDrawingRef.current = false;

    if (activeTool === 'crop') {
      if (cropBox && (cropBox.w < 10 || cropBox.h < 10)) {
        setCropBox(null);
        renderCanvas();
      }
      return;
    }

    if (currentActionRef.current) {
      const act = currentActionRef.current;
      let valid = false;
      if (
        (act.type === 'pen' || act.type === 'highlighter') &&
        act.points &&
        act.points.length > 1
      ) {
        valid = true;
      } else if (act.start && act.end) {
        const dist = Math.hypot(act.end.x - act.start.x, act.end.y - act.start.y);
        if (dist >= 3) {
          valid = true;
        }
      }

      if (valid) {
        setHistory((prev) => [...prev, act]);
        setRedoStack([]);
      }
      currentActionRef.current = null;
      renderCanvas();
    }
  };

  // Apply Crop Action
  const handleApplyCrop = () => {
    if (!cropBox || !baseImageRef.current || cropBox.w < 10 || cropBox.h < 10) {
      setCropBox(null);
      return;
    }

    const baseImg = baseImageRef.current;
    const naturalW = baseImg.naturalWidth;
    const naturalH = baseImg.naturalHeight;

    // Strict boundary clamping to prevent Canvas IndexSizeError
    const sx = Math.max(0, Math.min(naturalW - 1, Math.round(cropBox.x)));
    const sy = Math.max(0, Math.min(naturalH - 1, Math.round(cropBox.y)));
    const sw = Math.max(1, Math.min(naturalW - sx, Math.round(cropBox.w)));
    const sh = Math.max(1, Math.min(naturalH - sy, Math.round(cropBox.h)));

    if (sw < 10 || sh < 10) {
      setCropBox(null);
      return;
    }

    try {
      // 1. Create a source canvas with base image + existing annotations baked in
      const sourceCanvas = document.createElement('canvas');
      sourceCanvas.width = naturalW;
      sourceCanvas.height = naturalH;
      const sourceCtx = sourceCanvas.getContext('2d');
      if (!sourceCtx) return;

      sourceCtx.drawImage(baseImg, 0, 0);
      if (history.length > 0) {
        drawAnnotations(sourceCtx, 0, 0, history);
      }

      // 2. Create the destination cropped canvas
      const cropCanvas = document.createElement('canvas');
      cropCanvas.width = sw;
      cropCanvas.height = sh;
      const cropCtx = cropCanvas.getContext('2d');
      if (!cropCtx) return;

      cropCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

      const croppedUrl = cropCanvas.toDataURL('image/png');

      // 3. Save current image to crop undo stack
      setCropHistoryStack((prev) => [...prev, currentImageDataUrl]);

      // 4. Load cropped image into base image ref and canvas
      const newImg = new Image();
      newImg.crossOrigin = 'anonymous';
      newImg.src = croppedUrl;
      newImg.onload = () => {
        baseImageRef.current = newImg;
        setCurrentImageDataUrl(croppedUrl);

        // Reset history, annotations and crop box
        setHistory([]);
        setRedoStack([]);
        setCropBox(null);
        setActiveTool('arrow');

        // Resize the canvas immediately
        const canvas = canvasRef.current;
        if (canvas) {
          const pad = backgroundEnabled ? bgPadding : 0;
          const titleBarH = backgroundEnabled && showMacHeader ? 36 : 0;
          canvas.width = sw + pad * 2;
          canvas.height = sh + pad * 2 + titleBarH;
        }

        renderCanvas();
      };
    } catch (err) {
      console.error('[Auzaar Pro Studio] Apply crop error:', err);
    }
  };

  // Revert crop back to previous image
  const handleRevertCrop = () => {
    if (cropHistoryStack.length === 0) return;
    const prevUrl = cropHistoryStack[cropHistoryStack.length - 1];
    setCropHistoryStack((prev) => prev.slice(0, -1));
    setCurrentImageDataUrl(prevUrl);
    setHistory([]);
    setRedoStack([]);
    setCropBox(null);
  };

  // Submit in-canvas text
  const handleCommitText = () => {
    if (!activeTextInput || !activeTextInput.text.trim()) {
      setActiveTextInput(null);
      return;
    }
    setHistory((prev) => [
      ...prev,
      {
        type: 'text',
        color: activeColor,
        size: strokeWidth,
        start: { x: activeTextInput.x, y: activeTextInput.y },
        text: activeTextInput.text.trim(),
      },
    ]);
    setRedoStack([]);
    setActiveTextInput(null);
  };

  // Undo & Redo Handlers
  const handleUndo = () => {
    if (history.length > 0) {
      const last = history[history.length - 1];
      setHistory((prev) => prev.slice(0, -1));
      setRedoStack((prev) => [...prev, last]);
    } else if (cropHistoryStack.length > 0) {
      handleRevertCrop();
    }
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setHistory((prev) => [...prev, next]);
  };

  const handleClearAll = () => {
    if (history.length === 0) return;
    setHistory([]);
    setRedoStack([]);
  };

  // Copy to clipboard
  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (blob) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 1600);
      }
    } catch {
      alert('Could not copy to clipboard.');
    }
  };

  // Download export
  const handleSaveDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = outputFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
    const ext = outputFormat === 'jpeg' ? 'jpg' : 'png';
    const url = canvas.toDataURL(mime, 0.95);
    const a = document.createElement('a');
    const timeStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    a.href = url;
    a.download = `auzaar-pro-annotated-${timeStr}.${ext}`;
    a.click();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 1600);
  };

  // Done button: saves back into the screenshot panel preview!
  const handleDone = (e: React.MouseEvent) => {
    e.stopPropagation();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const mime = outputFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
    const finalDataUrl = canvas.toDataURL(mime, 0.95);
    onSave(finalDataUrl);
  };

  return createPortal(
    <div
      onClick={(e) => {
        e.stopPropagation();
        setShowBgSettings(false);
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(5, 7, 12, 0.93)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        userSelect: 'none',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: '#f8fafc',
      }}
    >
      {/* 1. TOP FLOATING TOOLBAR */}
      <div
        style={{
          position: 'fixed',
          top: 16,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 2147483647,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
          pointerEvents: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Main Floating Capsule with All Basic Tools */}
        <div
          style={{
            background: '#161820',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: 14,
            padding: '6px 12px',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.65)',
            display: 'flex',
            alignItems: 'center',
            gap: 9,
          }}
        >
          {/* Tool Selector Icons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {[
              { id: 'pen', icon: Pen, title: 'Freehand Pen' },
              { id: 'highlighter', icon: Highlighter, title: 'Highlighter' },
              { id: 'arrow', icon: ArrowUpRight, title: 'Arrow (↗)' },
              { id: 'line', icon: Minus, title: 'Straight Line' },
              { id: 'rect', icon: Square, title: 'Rectangle' },
              { id: 'circle', icon: Circle, title: 'Circle / Ellipse' },
              { id: 'step', icon: ListOrdered, title: `Step Number (Next: ${nextStepNumber})` },
              { id: 'blur', icon: Grid3X3, title: 'Mosaic Privacy Blur' },
              { id: 'text', icon: Type, title: 'Text Annotation' },
              { id: 'crop', icon: Crop, title: 'Crop / Trim Image' },
            ].map((t) => {
              const IconComp = t.icon;
              const isSelected = activeTool === t.id;
              return (
                <button
                  key={t.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveTool(t.id as StudioTool);
                    if (t.id !== 'crop') setCropBox(null);
                  }}
                  title={t.title}
                  style={{
                    background: isSelected ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                    color: isSelected ? '#ffffff' : '#94a3b8',
                    border: 'none',
                    borderRadius: 7,
                    padding: '6px 7px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.color = '#ffffff';
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.color = '#94a3b8';
                      e.currentTarget.style.background = 'transparent';
                    }
                  }}
                >
                  <IconComp size={15} strokeWidth={isSelected ? 2.3 : 1.9} />
                </button>
              );
            })}
          </div>

          {/* Outline vs Fill toggle for shapes */}
          {(activeTool === 'rect' || activeTool === 'circle') && (
            <button
              onClick={() => setIsShapeFilled((prev) => !prev)}
              title={isShapeFilled ? 'Switch to Outline' : 'Switch to Solid Fill'}
              style={{
                background: isShapeFilled ? 'rgba(99, 102, 241, 0.22)' : 'rgba(255, 255, 255, 0.06)',
                border: isShapeFilled ? '1px solid #818cf8' : '1px solid rgba(255, 255, 255, 0.1)',
                color: isShapeFilled ? '#a5b4fc' : '#94a3b8',
                borderRadius: 6,
                padding: '4px 7px',
                fontSize: 11,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {isShapeFilled ? <CheckSquare size={12} /> : <SquareDashed size={12} />}
              <span>{isShapeFilled ? 'Filled' : 'Outline'}</span>
            </button>
          )}

          {/* Divider */}
          <div style={{ width: 1, height: 18, background: 'rgba(255, 255, 255, 0.1)' }} />

          {/* Color Palette Swatches */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            {COLOR_SWATCHES.map((color) => {
              const isSelected = activeColor === color;
              return (
                <button
                  key={color}
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveColor(color);
                  }}
                  style={{
                    width: 17,
                    height: 17,
                    borderRadius: '50%',
                    background: color,
                    border: color === '#ffffff' ? '1px solid rgba(0,0,0,0.2)' : 'none',
                    cursor: 'pointer',
                    padding: 0,
                    outline: 'none',
                    boxShadow: isSelected
                      ? '0 0 0 2px #ffffff, 0 0 8px rgba(255,255,255,0.4)'
                      : '0 0 0 1px rgba(255,255,255,0.15)',
                    transform: isSelected ? 'scale(1.18)' : 'scale(1)',
                    transition: 'transform 0.12s ease, box-shadow 0.12s ease',
                  }}
                />
              );
            })}
          </div>

          {/* Divider */}
          <div style={{ width: 1, height: 18, background: 'rgba(255, 255, 255, 0.1)' }} />

          {/* Stroke Size Selector (S, M, L) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            {STROKE_SIZES.map((sz) => {
              const isSelected = strokeWidth === sz.value;
              return (
                <button
                  key={sz.label}
                  onClick={(e) => {
                    e.stopPropagation();
                    setStrokeWidth(sz.value);
                  }}
                  style={{
                    background: isSelected ? 'rgba(255, 255, 255, 0.16)' : 'transparent',
                    color: isSelected ? '#ffffff' : '#94a3b8',
                    border: 'none',
                    borderRadius: 6,
                    padding: '3px 7px',
                    fontSize: 11.5,
                    fontWeight: isSelected ? 700 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                  }}
                >
                  {sz.label}
                </button>
              );
            })}
          </div>

          {/* Divider */}
          <div style={{ width: 1, height: 18, background: 'rgba(255, 255, 255, 0.1)' }} />

          {/* Undo / Redo / Clear Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {cropHistoryStack.length > 0 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRevertCrop();
                }}
                title="Revert Crop back to previous size"
                style={{
                  background: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.35)',
                  color: '#38bdf8',
                  padding: '3px 7px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  marginRight: 4,
                }}
              >
                <RotateCcw size={11} />
                <span>Revert Crop</span>
              </button>
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleUndo();
              }}
              disabled={history.length === 0 && cropHistoryStack.length === 0}
              title="Undo (⌘Z)"
              style={{
                background: 'transparent',
                border: 'none',
                color: history.length === 0 ? '#475569' : '#cbd5e1',
                padding: '5px 6px',
                borderRadius: 6,
                cursor: history.length === 0 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <RotateCcw size={14} />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleRedo();
              }}
              disabled={redoStack.length === 0}
              title="Redo (⌘⇧Z)"
              style={{
                background: 'transparent',
                border: 'none',
                color: redoStack.length === 0 ? '#475569' : '#cbd5e1',
                padding: '5px 6px',
                borderRadius: 6,
                cursor: redoStack.length === 0 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <RotateCw size={14} />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleClearAll();
              }}
              disabled={history.length === 0}
              title="Clear all annotations"
              style={{
                background: 'transparent',
                border: 'none',
                color: history.length === 0 ? '#475569' : '#f87171',
                padding: '5px 6px',
                borderRadius: 6,
                cursor: history.length === 0 ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Beautify Background Pill Button with Customizer Popover */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (!backgroundEnabled) {
                setBackgroundEnabled(true);
              }
              setShowBgSettings((prev) => !prev);
            }}
            title="Configure beautiful background framing"
            style={{
              background: backgroundEnabled ? 'rgba(99, 102, 241, 0.22)' : '#191b24',
              border: backgroundEnabled ? '1px solid #818cf8' : '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 999,
              padding: '4px 12px',
              fontSize: 11.5,
              color: backgroundEnabled ? '#c7d2fe' : '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
              transition: 'all 0.15s ease',
            }}
          >
            <Palette size={13} color={backgroundEnabled ? '#818cf8' : '#94a3b8'} />
            <span>
              {backgroundEnabled ? GRADIENTS[bgGradientIndex % GRADIENTS.length].name : 'Background'}
            </span>
          </button>

          {/* Background Settings Popover */}
          {showBgSettings && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                top: 32,
                left: '50%',
                transform: 'translateX(-50%)',
                background: '#181b24',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                borderRadius: 12,
                padding: 12,
                boxShadow: '0 16px 36px rgba(0, 0, 0, 0.7)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                width: 240,
                zIndex: 2147483647,
              }}
            >
              {/* Enable / Disable Switch + Close (X) button */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={backgroundEnabled}
                    onChange={(e) => setBackgroundEnabled(e.target.checked)}
                    style={{ accentColor: '#6366f1', cursor: 'pointer', width: 14, height: 14 }}
                  />
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#f8fafc' }}>
                    Enable Background
                  </span>
                </label>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowBgSettings(false);
                  }}
                  title="Close"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 3,
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <X size={14} />
                </button>
              </div>

              {backgroundEnabled && (
                <>
                  {/* Gradient Presets */}
                  <div>
                    <div style={{ fontSize: 10.5, color: '#94a3b8', marginBottom: 6 }}>
                      Gradient Preset
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                      {GRADIENTS.map((g, idx) => (
                        <button
                          key={g.id}
                          onClick={() => setBgGradientIndex(idx)}
                          title={g.name}
                          style={{
                            height: 24,
                            borderRadius: 5,
                            background: `linear-gradient(135deg, ${g.c1}, ${g.c2})`,
                            border: bgGradientIndex === idx ? '2px solid #ffffff' : 'none',
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Padding */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 11, color: '#94a3b8' }}>Padding</span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {[24, 48, 64].map((p) => (
                        <button
                          key={p}
                          onClick={() => setBgPadding(p)}
                          style={{
                            background: bgPadding === p ? '#6366f1' : 'rgba(255, 255, 255, 0.06)',
                            border: 'none',
                            color: '#ffffff',
                            borderRadius: 4,
                            padding: '2px 6px',
                            fontSize: 10.5,
                            cursor: 'pointer',
                          }}
                        >
                          {p}px
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* macOS Header Toggle */}
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontSize: 11,
                      color: '#cbd5e1',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={showMacHeader}
                      onChange={(e) => setShowMacHeader(e.target.checked)}
                      style={{ accentColor: '#6366f1' }}
                    />
                    <span>macOS Window Dots</span>
                  </label>
                </>
              )}

              {/* Done button to save/close background card */}
              <div style={{ marginTop: 4, paddingTop: 8, borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowBgSettings(false);
                  }}
                  style={{
                    width: '100%',
                    background: '#6366f1',
                    border: 'none',
                    color: '#ffffff',
                    borderRadius: 6,
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    boxShadow: '0 2px 8px rgba(99, 102, 241, 0.35)',
                    transition: 'background 0.12s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#4f46e5')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#6366f1')}
                >
                  <Check size={13} strokeWidth={2.5} />
                  <span>Done</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. CENTER CANVAS AREA */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          padding: '80px 24px',
          boxSizing: 'border-box',
          overflow: 'auto',
          touchAction: 'none',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          style={{
            maxWidth: 'calc(100vw - 64px)',
            maxHeight: 'calc(100vh - 160px)',
            objectFit: 'contain',
            borderRadius: backgroundEnabled ? 14 : 8,
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
            cursor:
              activeTool === 'text'
                ? 'text'
                : activeTool === 'crop'
                ? 'crosshair'
                : 'crosshair',
            touchAction: 'none',
          }}
        />

        {/* Floating Mini Action Bar for Crop Tool */}
        {activeTool === 'crop' && cropBox && cropBox.w >= 10 && cropBox.h >= 10 ? (
          <div
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: 104,
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#181b24',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: 10,
              padding: '6px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              boxShadow: '0 12px 32px rgba(0,0,0,0.65)',
              zIndex: 2147483647,
            }}
          >
            <span style={{ fontSize: 12, color: '#38bdf8', fontWeight: 600 }}>
              Crop: {cropBox.w} × {cropBox.h} px
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                handleApplyCrop();
              }}
              style={{
                background: '#0284c7',
                border: 'none',
                color: '#fff',
                borderRadius: 6,
                padding: '5px 12px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                boxShadow: '0 2px 8px rgba(2, 132, 199, 0.4)',
              }}
            >
              <Check size={13} strokeWidth={2.5} />
              <span>Apply Crop</span>
            </button>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setCropBox(null);
                renderCanvas();
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: 'none',
                color: '#cbd5e1',
                borderRadius: 6,
                padding: '5px 10px',
                fontSize: 12,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <X size={13} />
              <span>Cancel</span>
            </button>
          </div>
        ) : activeTool === 'crop' ? (
          <div
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: 104,
              left: '50%',
              transform: 'translateX(-50%)',
              background: 'rgba(24, 27, 36, 0.95)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              borderRadius: 999,
              padding: '6px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
              zIndex: 2147483647,
              pointerEvents: 'none',
            }}
          >
            <Crop size={13} color="#38bdf8" />
            <span style={{ fontSize: 11.5, color: '#94a3b8' }}>
              Click & drag across image to select crop area
            </span>
          </div>
        ) : null}

        {/* Inline Text Input Overlay on canvas when Text tool is clicked */}
        {activeTextInput && (
          <div
            style={{
              position: 'fixed',
              top: 76,
              left: '50%',
              transform: 'translateX(-50%)',
              background: '#181b24',
              border: '1px solid #818cf8',
              borderRadius: 8,
              padding: '8px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
              zIndex: 2147483647,
            }}
          >
            <input
              type="text"
              autoFocus
              placeholder="Type annotation text…"
              value={activeTextInput.text}
              onChange={(e) =>
                setActiveTextInput({ ...activeTextInput, text: e.target.value })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCommitText();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setActiveTextInput(null);
                }
              }}
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: 5,
                padding: '5px 10px',
                color: activeColor,
                fontSize: 13,
                fontWeight: 600,
                outline: 'none',
                width: 220,
              }}
            />
            <button
              onClick={handleCommitText}
              style={{
                background: '#6366f1',
                border: 'none',
                color: '#fff',
                borderRadius: 5,
                padding: '5px 10px',
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Add
            </button>
            <button
              onClick={() => setActiveTextInput(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: 4,
              }}
            >
              <X size={14} />
            </button>
          </div>
        )}
      </div>

      {/* 3. BOTTOM FLOATING BAR */}
      <div
        style={{
          position: 'fixed',
          bottom: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 2147483647,
          background: '#161820',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 14,
          padding: '7px 14px',
          boxShadow: '0 16px 36px rgba(0, 0, 0, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 24,
          minWidth: 480,
          boxSizing: 'border-box',
          pointerEvents: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Cancel button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#cbd5e1',
            borderRadius: 8,
            padding: '6px 12px',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            transition: 'background 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)')}
        >
          <X size={13} /> Cancel
        </button>

        {/* Right Action Suite: Format Toggle, Copy, Save, Done */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Format Toggle Pill */}
          <div
            style={{
              display: 'inline-flex',
              background: '#1f222c',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 7,
              padding: 2,
            }}
          >
            {(['png', 'jpeg'] as const).map((fmt) => {
              const isActive = outputFormat === fmt;
              return (
                <button
                  key={fmt}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOutputFormat(fmt);
                  }}
                  style={{
                    background: isActive ? '#2d313c' : 'transparent',
                    color: isActive ? '#ffffff' : '#94a3b8',
                    border: 'none',
                    borderRadius: 5,
                    padding: '3px 9px',
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                  }}
                >
                  {fmt}
                </button>
              );
            })}
          </div>

          {/* Copy Button */}
          <button
            onClick={handleCopy}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              color: isCopied ? '#34d399' : '#f8fafc',
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.11)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)')}
          >
            {isCopied ? <Check size={13} color="#34d399" /> : <Copy size={13} />}
            {isCopied ? 'Copied' : 'Copy'}
          </button>

          {/* Save (Download) Button */}
          <button
            onClick={handleSaveDownload}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              color: isSaved ? '#34d399' : '#f8fafc',
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.11)')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)')}
          >
            {isSaved ? <Check size={13} color="#34d399" /> : <Download size={13} />}
            {isSaved ? 'Saved' : 'Save'}
          </button>

          {/* Done Button (White solid pill in Image 3) */}
          <button
            onClick={handleDone}
            style={{
              background: '#ffffff',
              color: '#000000',
              border: 'none',
              borderRadius: 999,
              padding: '6px 16px',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              boxShadow: '0 2px 10px rgba(255, 255, 255, 0.25)',
              transition: 'transform 0.12s ease, opacity 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.92')}
            onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
          >
            <Check size={14} strokeWidth={2.6} /> Done
          </button>
        </div>
      </div>
    </div>,
    getShadowRootMount()
  );
};
