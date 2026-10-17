import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { CropArea } from './types';
import { getShadowRootMount } from './portalHelper';

interface CaptureOverlayProps {
  mode: 'area' | 'element';
  onSelectArea: (crop: CropArea) => void;
  onSelectElement: (element: Element) => void;
  onCancel: () => void;
}

export const CaptureOverlay: React.FC<CaptureOverlayProps> = ({
  mode,
  onSelectArea,
  onSelectElement,
  onCancel,
}) => {
  // Area selection state
  const [isDragging, setIsDragging] = useState(false);
  const [startPos, setStartPos] = useState<{ x: number; y: number } | null>(null);
  const [currentPos, setCurrentPos] = useState<{ x: number; y: number } | null>(null);

  // Element hover state
  const [hoveredRect, setHoveredRect] = useState<DOMRect | null>(null);
  const [hoveredTag, setHoveredTag] = useState<string>('');
  const lastHoveredElementRef = useRef<Element | null>(null);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [onCancel]);

  // Area Mode Mouse Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (mode !== 'area') return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
    setStartPos({ x: e.clientX, y: e.clientY });
    setCurrentPos({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (mode === 'area') {
      if (!isDragging || !startPos) return;
      setCurrentPos({ x: e.clientX, y: e.clientY });
    } else if (mode === 'element') {
      // Find element under cursor (ignoring tool-box elements)
      const overlayEl = e.currentTarget as HTMLElement;
      overlayEl.style.pointerEvents = 'none';
      const target = document.elementFromPoint(e.clientX, e.clientY);
      overlayEl.style.pointerEvents = 'auto';

      if (target && !target.closest('tool-box-root, auzaar-pro-root')) {
        lastHoveredElementRef.current = target;
        const rect = target.getBoundingClientRect();
        setHoveredRect(rect);
        const className = typeof target.className === 'string' && target.className.trim()
          ? `.${target.className.trim().split(/\s+/)[0]}`
          : '';
        const idName = target.id ? `#${target.id}` : '';
        setHoveredTag(`<${target.tagName.toLowerCase()}${idName}${className}>`);
      }
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (mode === 'area') {
      if (!isDragging || !startPos || !currentPos) {
        setIsDragging(false);
        return;
      }
      setIsDragging(false);
      const x = Math.min(startPos.x, currentPos.x);
      const y = Math.min(startPos.y, currentPos.y);
      const width = Math.abs(currentPos.x - startPos.x);
      const height = Math.abs(currentPos.y - startPos.y);

      if (width < 10 || height < 10) {
        onCancel();
        return;
      }
      onSelectArea({ x, y, width, height });
    } else if (mode === 'element') {
      if (lastHoveredElementRef.current) {
        onSelectElement(lastHoveredElementRef.current);
      } else {
        onCancel();
      }
    }
  };

  // Compute selection rect for area drag
  const getSelectionBox = () => {
    if (!startPos || !currentPos) return null;
    const x = Math.min(startPos.x, currentPos.x);
    const y = Math.min(startPos.y, currentPos.y);
    const w = Math.abs(currentPos.x - startPos.x);
    const h = Math.abs(currentPos.y - startPos.y);
    return { x, y, w, h };
  };

  const selBox = getSelectionBox();

  return createPortal(
    <div
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483645,
        cursor: mode === 'area' ? 'crosshair' : 'pointer',
        background: isDragging
          ? 'rgba(0, 0, 0, 0.45)'
          : mode === 'element'
          ? 'rgba(0, 0, 0, 0.25)'
          : 'rgba(0, 0, 0, 0.35)',
        userSelect: 'none',
        backdropFilter: 'blur(1px)',
      }}
    >
      {/* Top Banner Guide */}
      <div
        style={{
          position: 'fixed',
          top: 24,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(15, 17, 26, 0.95)',
          color: '#f8fafc',
          padding: '10px 20px',
          borderRadius: '999px',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          fontSize: '13px',
          fontWeight: 500,
          border: '1px solid rgba(255, 255, 255, 0.15)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(99, 102, 241, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          pointerEvents: 'none',
          letterSpacing: '-0.01em',
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            backgroundColor: '#6366f1',
            boxShadow: '0 0 8px #6366f1',
            display: 'inline-block',
          }}
        />
        <span>
          {mode === 'area'
            ? 'Click and drag to select capture area'
            : 'Hover and click any element to capture'}
        </span>
        <span
          style={{
            background: 'rgba(255, 255, 255, 0.12)',
            padding: '2px 8px',
            borderRadius: '6px',
            fontSize: '11px',
            color: '#94a3b8',
          }}
        >
          ESC to cancel
        </span>
      </div>

      {/* Area Selection Box */}
      {mode === 'area' && selBox && (
        <div
          style={{
            position: 'fixed',
            left: selBox.x,
            top: selBox.y,
            width: selBox.w,
            height: selBox.h,
            border: '2px solid #818cf8',
            backgroundColor: 'rgba(99, 102, 241, 0.12)',
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.35), 0 0 15px rgba(99, 102, 241, 0.4)',
            borderRadius: '2px',
            pointerEvents: 'none',
          }}
        >
          {/* Dimensions Pill */}
          <div
            style={{
              position: 'absolute',
              bottom: -28,
              right: 0,
              background: '#4f46e5',
              color: '#ffffff',
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '11px',
              fontFamily: 'monospace',
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            }}
          >
            {Math.round(selBox.w)} × {Math.round(selBox.h)} px
          </div>
        </div>
      )}

      {/* Element Picker Highlight Box */}
      {mode === 'element' && hoveredRect && (
        <div
          style={{
            position: 'fixed',
            left: hoveredRect.left,
            top: hoveredRect.top,
            width: hoveredRect.width,
            height: hoveredRect.height,
            border: '2px solid #06b6d4',
            backgroundColor: 'rgba(6, 182, 212, 0.15)',
            boxShadow: '0 0 20px rgba(6, 182, 212, 0.4)',
            borderRadius: '4px',
            pointerEvents: 'none',
            transition: 'all 0.12s ease-out',
          }}
        >
          {/* Element Tag Badge */}
          <div
            style={{
              position: 'absolute',
              top: -24,
              left: 0,
              background: '#0891b2',
              color: '#ffffff',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '11px',
              fontFamily: 'monospace',
              fontWeight: 600,
              boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
              whiteSpace: 'nowrap',
              maxWidth: 320,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {hoveredTag} ({Math.round(hoveredRect.width)}×{Math.round(hoveredRect.height)})
          </div>
        </div>
      )}
    </div>,
    getShadowRootMount()
  );
};
