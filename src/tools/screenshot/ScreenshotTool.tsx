import React, { useState, useEffect } from 'react';
import {
  Camera,
  Pin,
  X,
  Sparkles,
  Download,
  Copy,
  Check,
  RotateCcw,
  AlertCircle,
  Pencil,
} from 'lucide-react';
import {
  CaptureFormat,
  CaptureProgress,
  CaptureResult,
  CropArea,
} from './types';
import {
  captureVisibleArea,
  captureSelectedArea,
  captureFullPage,
  captureElement,
  formatBytes,
} from './captureEngine';
import {
  VisibleAreaIcon,
  SelectAreaIcon,
  FullPageIcon,
  GestureIcon,
} from './Icons';
import { CaptureOverlay } from './CaptureOverlay';
import { ImageStudioModal } from './ImageStudioModal';

interface ScreenshotToolProps {
  onSetTransientHide: (hide: boolean) => void;
  onClose?: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  onSetOverlayActive?: (active: boolean) => void;
}

export const ScreenshotTool: React.FC<ScreenshotToolProps> = ({
  onSetTransientHide,
  onClose,
  onSwitchTool,
  isPinned = false,
  onTogglePin,
  onSetOverlayActive,
}) => {
  // Format & Quality settings
  const [format, setFormat] = useState<CaptureFormat>('png');
  const [quality, setQuality] = useState<number>(0.9);

  // Flow states
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [progress, setProgress] = useState<CaptureProgress | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<CaptureResult | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isDownloaded, setIsDownloaded] = useState<boolean>(false);

  // Overlay & Studio modals
  const [activeOverlayMode, setActiveOverlayMode] = useState<'area' | 'element' | null>(null);
  const [isStudioOpen, setIsStudioOpen] = useState<boolean>(false);

  // Sync overlay active state with parent sidebar to hide dock during area dragging or studio editing
  useEffect(() => {
    onSetOverlayActive?.(activeOverlayMode !== null || isStudioOpen);
  }, [activeOverlayMode, isStudioOpen, onSetOverlayActive]);

  // Keyboard Shortcuts (⌘1, ⌘2, ⌘3, Esc, ⌘K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in text inputs
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Esc handler
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isStudioOpen) {
          setIsStudioOpen(false);
          return;
        }
        if (activeOverlayMode) {
          setActiveOverlayMode(null);
          return;
        }
        if (result) {
          setResult(null);
          return;
        }
        if (!isPinned && onClose) {
          onClose();
        }
        return;
      }

      // ⌘K / Ctrl+K tool switcher
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        onSwitchTool?.();
        return;
      }

      // Capture shortcuts (⌘1, ⌘2, ⌘3)
      if ((e.metaKey || e.ctrlKey) && !isCapturing && !activeOverlayMode && !isStudioOpen) {
        if (e.key === '1') {
          e.preventDefault();
          executeCapture('visible');
        } else if (e.key === '2') {
          e.preventDefault();
          setActiveOverlayMode('area');
        } else if (e.key === '3') {
          e.preventDefault();
          executeCapture('fullPage');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCapturing, activeOverlayMode, result, format, quality, isPinned, isStudioOpen, onClose, onSwitchTool]);

  // Execute captures
  const executeCapture = async (mode: 'visible' | 'fullPage') => {
    setErrorMsg(null);
    try {
      setIsCapturing(true);
      // Transiently hide sidebar so it's not captured in screenshot!
      onSetTransientHide(true);
      await new Promise((r) => setTimeout(r, 120));

      let res: CaptureResult;
      if (mode === 'visible') {
        res = await captureVisibleArea(format, quality);
      } else {
        res = await captureFullPage(format, quality, (p) => setProgress(p));
      }
      setResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Screenshot capture failed.');
    } finally {
      setIsCapturing(false);
      setProgress(null);
      onSetTransientHide(false);
    }
  };

  // Handle Area Selection callback
  const handleAreaSelected = async (crop: CropArea) => {
    setActiveOverlayMode(null);
    try {
      setIsCapturing(true);
      onSetTransientHide(true);
      await new Promise((r) => setTimeout(r, 80));

      const res = await captureSelectedArea(crop, format, quality);
      setResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to capture selected area.');
    } finally {
      setIsCapturing(false);
      onSetTransientHide(false);
    }
  };

  // Handle Element Selection callback (Gesture icon)
  const handleElementSelected = async (element: Element) => {
    setActiveOverlayMode(null);
    try {
      setIsCapturing(true);
      onSetTransientHide(true);
      await new Promise((r) => setTimeout(r, 80));

      const res = await captureElement(element, format, quality);
      setResult(res);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to capture DOM element.');
    } finally {
      setIsCapturing(false);
      onSetTransientHide(false);
    }
  };

  // Copy to clipboard
  const handleCopyClipboard = async () => {
    if (!result) return;
    try {
      const response = await fetch(result.dataUrl);
      const blob = await response.blob();
      let pngBlob = blob;

      if (blob.type !== 'image/png') {
        const img = new Image();
        img.src = result.dataUrl;
        await new Promise((r) => (img.onload = r));
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);
        pngBlob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/png'));
      }

      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 1500);
    } catch {
      setErrorMsg('Clipboard copy failed. Try downloading instead.');
    }
  };

  // Download screenshot
  const handleDownload = () => {
    if (!result) return;
    const hostname = window.location.hostname.replace(/[^a-z0-9]/gi, '_') || 'page';
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const ext = result.format === 'jpeg' ? 'jpg' : 'png';
    const filename = `auzaar-pro-${hostname}-${timestamp}.${ext}`;

    try {
      chrome.runtime.sendMessage(
        { type: 'DOWNLOAD_IMAGE', url: result.dataUrl, filename },
        (res) => {
          if (chrome.runtime.lastError || res?.error) {
            triggerLinkDownload(result.dataUrl, filename);
          }
        }
      );
    } catch {
      triggerLinkDownload(result.dataUrl, filename);
    }

    setIsDownloaded(true);
    setTimeout(() => setIsDownloaded(false), 1500);
  };

  const triggerLinkDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: '100%',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        boxSizing: 'border-box',
        userSelect: 'none',
      }}
    >
      {/* Interactive Overlays */}
      {activeOverlayMode && (
        <CaptureOverlay
          mode={activeOverlayMode}
          onSelectArea={handleAreaSelected}
          onSelectElement={handleElementSelected}
          onCancel={() => setActiveOverlayMode(null)}
        />
      )}

      {/* Image Annotate & Beautify Studio */}
      {isStudioOpen && result && (
        <ImageStudioModal
          initialResult={result}
          onSave={(updatedUrl) => {
            setResult({
              ...result,
              dataUrl: updatedUrl,
              sizeBytes: Math.round((updatedUrl.length * 3) / 4),
            });
            setIsStudioOpen(false);
          }}
          onClose={() => setIsStudioOpen(false)}
        />
      )}

      {/* 1. Header */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.01)',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        {/* Left: Icon, Title, Status Dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#f8fafc',
            }}
          >
            <Camera size={15} strokeWidth={1.9} />
          </div>

          <span
            style={{
              fontSize: 14.5,
              fontWeight: 600,
              color: '#ffffff',
              letterSpacing: '-0.01em',
            }}
          >
            Screenshot
          </span>

          {/* Green Online / Ready indicator */}
          <span
            style={{
              width: 6.5,
              height: 6.5,
              borderRadius: '50%',
              backgroundColor: '#22c55e',
              boxShadow: '0 0 8px rgba(34, 197, 94, 0.8)',
              display: 'inline-block',
              marginLeft: 2,
            }}
          />
        </div>

        {/* Right Action Icons: Gesture / Element, Pin, Close */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Gesture / Element capture */}
          <button
            onClick={() => setActiveOverlayMode('element')}
            title="Inspect & capture element"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 5,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s ease, color 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <GestureIcon size={15} />
          </button>

          {/* Pin */}
          <button
            onClick={onTogglePin}
            title={isPinned ? 'Unpin panel' : 'Pin to stay open'}
            style={{
              background: isPinned ? 'rgba(99, 102, 241, 0.18)' : 'transparent',
              border: 'none',
              color: isPinned ? '#818cf8' : '#94a3b8',
              cursor: 'pointer',
              padding: 5,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (!isPinned) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.color = '#ffffff';
              }
            }}
            onMouseLeave={(e) => {
              if (!isPinned) {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#94a3b8';
              }
            }}
          >
            <Pin
              size={14}
              fill={isPinned ? 'currentColor' : 'none'}
              style={{
                transform: isPinned ? 'rotate(45deg)' : 'none',
                transition: 'transform 0.15s ease',
              }}
            />
          </button>

          {/* Close */}
          <button
            onClick={onClose}
            title="Close · Esc"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 5,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background 0.15s ease, color 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Main Panel Content */}
      <div
        style={{
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          flex: 1,
          overflowY: 'auto',
        }}
      >
        {/* 2. FORMAT Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: 2,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.06em',
              color: '#64748b',
              textTransform: 'uppercase',
            }}
          >
            FORMAT
          </span>

          <div
            style={{
              display: 'inline-flex',
              background: '#1d1f25',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 8,
              padding: 2,
            }}
          >
            {(['png', 'jpeg'] as CaptureFormat[]).map((fmt) => {
              const isActive = format === fmt;
              return (
                <button
                  key={fmt}
                  onClick={() => setFormat(fmt)}
                  disabled={isCapturing}
                  style={{
                    background: isActive ? '#2d2f38' : 'transparent',
                    color: isActive ? '#ffffff' : '#94a3b8',
                    border: 'none',
                    borderRadius: 6,
                    padding: '3px 12px',
                    fontSize: 11.5,
                    fontWeight: 600,
                    letterSpacing: '0.02em',
                    cursor: isCapturing ? 'not-allowed' : 'pointer',
                    textTransform: 'uppercase',
                    transition: 'all 0.15s ease',
                    boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive && !isCapturing) {
                      e.currentTarget.style.color = '#f8fafc';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.color = '#94a3b8';
                    }
                  }}
                >
                  {fmt === 'jpeg' ? 'JPEG' : 'PNG'}
                </button>
              );
            })}
          </div>
        </div>

        {/* JPEG Quality Slider (if JPEG selected) */}
        {format === 'jpeg' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: 10,
              padding: '8px 12px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8' }}>
              <span style={{ textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600, fontSize: 10.5 }}>
                Quality
              </span>
              <span style={{ color: '#ffffff', fontFamily: 'monospace', fontWeight: 600 }}>
                {Math.round(quality * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.3"
              max="1.0"
              step="0.05"
              value={quality}
              onChange={(e) => setQuality(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#818cf8', cursor: 'pointer' }}
            />
          </div>
        )}

        {/* 3. Three Capture Mode Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          {/* Card 1: Visible area */}
          <button
            onClick={() => executeCapture('visible')}
            disabled={isCapturing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '9px 12px',
              background: 'rgba(255, 255, 255, 0.035)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 12,
              cursor: isCapturing ? 'not-allowed' : 'pointer',
              textAlign: 'left',
              color: '#f8fafc',
              transition: 'background 0.15s ease, border-color 0.15s ease, transform 0.1s ease',
              width: '100%',
              boxSizing: 'border-box',
            }}
            onMouseEnter={(e) => {
              if (!isCapturing) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.07)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.14)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.035)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                flexShrink: 0,
              }}
            >
              <VisibleAreaIcon size={19} color="#f8fafc" />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#ffffff', lineHeight: 1.25 }}>
                Visible area
              </div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                Capture what's on screen now
              </div>
            </div>

            <kbd
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 5,
                padding: '2px 6px',
                fontSize: 10.5,
                fontFamily: 'monospace',
                color: '#94a3b8',
                fontWeight: 500,
                flexShrink: 0,
              }}
            >
              ⌘1
            </kbd>
          </button>

          {/* Card 2: Select area */}
          <button
            onClick={() => setActiveOverlayMode('area')}
            disabled={isCapturing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '9px 12px',
              background: 'rgba(255, 255, 255, 0.035)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 12,
              cursor: isCapturing ? 'not-allowed' : 'pointer',
              textAlign: 'left',
              color: '#f8fafc',
              transition: 'background 0.15s ease, border-color 0.15s ease, transform 0.1s ease',
              width: '100%',
              boxSizing: 'border-box',
            }}
            onMouseEnter={(e) => {
              if (!isCapturing) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.07)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.14)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.035)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                flexShrink: 0,
              }}
            >
              <SelectAreaIcon size={19} color="#f8fafc" />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#ffffff', lineHeight: 1.25 }}>
                Select area
              </div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                Drag a rectangle to capture
              </div>
            </div>

            <kbd
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 5,
                padding: '2px 6px',
                fontSize: 10.5,
                fontFamily: 'monospace',
                color: '#94a3b8',
                fontWeight: 500,
                flexShrink: 0,
              }}
            >
              ⌘2
            </kbd>
          </button>

          {/* Card 3: Full page */}
          <button
            onClick={() => executeCapture('fullPage')}
            disabled={isCapturing}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '9px 12px',
              background: 'rgba(255, 255, 255, 0.035)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 12,
              cursor: isCapturing ? 'not-allowed' : 'pointer',
              textAlign: 'left',
              color: '#f8fafc',
              transition: 'background 0.15s ease, border-color 0.15s ease, transform 0.1s ease',
              width: '100%',
              boxSizing: 'border-box',
            }}
            onMouseEnter={(e) => {
              if (!isCapturing) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.07)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.14)';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.035)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                flexShrink: 0,
              }}
            >
              <FullPageIcon size={19} color="#f8fafc" />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#ffffff', lineHeight: 1.25 }}>
                Full page
              </div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                Scroll & stitch the entire page
              </div>
            </div>

            <kbd
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 5,
                padding: '2px 6px',
                fontSize: 10.5,
                fontFamily: 'monospace',
                color: '#94a3b8',
                fontWeight: 500,
                flexShrink: 0,
              }}
            >
              ⌘3
            </kbd>
          </button>
        </div>

        {/* 4. Busy Indicator during Capture */}
        {isCapturing && (
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              borderRadius: 10,
              padding: '10px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              fontSize: 12,
              color: '#ffffff',
            }}
          >
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#818cf8',
              }}
            >
              <Camera size={14} className="auzaar-spin" />
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 500, fontSize: 12 }}>
                {progress ? progress.statusText : 'Capturing…'}
              </div>
              {progress && (
                <div
                  style={{
                    height: 4,
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: 2,
                    marginTop: 6,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${progress.percentage}%`,
                      background: '#818cf8',
                      transition: 'width 0.18s ease',
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. Error Notice */}
        {errorMsg && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              borderRadius: 10,
              padding: '8px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 11.5,
              color: '#f87171',
            }}
          >
            <AlertCircle size={14} />
            <span style={{ flex: 1 }}>{errorMsg}</span>
            <button
              onClick={() => setErrorMsg(null)}
              style={{
                background: 'none',
                border: 'none',
                color: '#f87171',
                cursor: 'pointer',
                padding: 2,
                display: 'flex',
              }}
            >
              <X size={12} />
            </button>
          </div>
        )}

        {/* 6. Captured Result Showcase (Image 2) */}
        {result && (
          <div
            style={{
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              paddingTop: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {/* Metadata row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '2px 2px 2px 2px',
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  color: '#64748b',
                  textTransform: 'uppercase',
                }}
              >
                CAPTURED
              </span>
              <span
                style={{
                  fontFamily: 'monospace',
                  color: '#94a3b8',
                  fontSize: 11.5,
                  fontWeight: 500,
                }}
              >
                {formatBytes(result.sizeBytes)}
              </span>
            </div>

            {/* Preview image */}
            <div
              style={{
                background: '#0d0e12',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                maxHeight: 180,
                overflow: 'hidden',
                padding: 4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <img
                src={result.dataUrl}
                alt="Screenshot Preview"
                style={{
                  maxWidth: '100%',
                  maxHeight: 172,
                  borderRadius: 6,
                  display: 'block',
                  objectFit: 'contain',
                }}
              />
            </div>

            {/* Result actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 2 }}>
              {/* Annotate & beautify primary studio button (Image 2) */}
              <button
                onClick={() => setIsStudioOpen(true)}
                style={{
                  width: '100%',
                  background: '#2563eb',
                  border: 'none',
                  color: '#ffffff',
                  padding: '9px 12px',
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: 12.5,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  boxShadow: '0 2px 10px rgba(37, 99, 235, 0.35)',
                  transition: 'background 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#1d4ed8')}
                onMouseLeave={(e) => (e.currentTarget.style.background = '#2563eb')}
              >
                <Pencil size={14} /> Edit
              </button>

              {/* 3-way Export Row: Download, Copy, New (Image 2) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                <button
                  onClick={handleDownload}
                  title="Download screenshot file"
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: isDownloaded ? '#34d399' : '#f8fafc',
                    padding: '7px 8px',
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.09)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)')}
                >
                  {isDownloaded ? <Check size={12} color="#34d399" /> : <Download size={12} />}
                  {isDownloaded ? 'Saved' : 'Download'}
                </button>

                <button
                  onClick={handleCopyClipboard}
                  title="Copy to clipboard"
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: isCopied ? '#34d399' : '#f8fafc',
                    padding: '7px 8px',
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.09)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)')}
                >
                  {isCopied ? <Check size={12} color="#34d399" /> : <Copy size={12} />}
                  {isCopied ? 'Copied' : 'Copy'}
                </button>

                <button
                  onClick={() => setResult(null)}
                  title="New screenshot / Clear"
                  style={{
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: '#f8fafc',
                    padding: '7px 8px',
                    borderRadius: 8,
                    fontSize: 11.5,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    transition: 'background 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.09)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)')}
                >
                  <RotateCcw size={12} /> New
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 7. Footer: Esc close · ⌘K switch tool */}
      <footer
        style={{
          borderTop: '1px solid rgba(255, 255, 255, 0.07)',
          padding: '10px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          background: 'rgba(255, 255, 255, 0.015)',
        }}
      >
        <span
          onClick={onClose}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            color: '#94a3b8',
            cursor: 'pointer',
          }}
        >
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 4,
              padding: '1px 5px',
              fontSize: 10,
              fontFamily: 'monospace',
              color: '#cbd5e1',
            }}
          >
            Esc
          </kbd>
          close
        </span>

        <span
          onClick={onSwitchTool}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            color: '#94a3b8',
            cursor: 'pointer',
          }}
        >
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 4,
              padding: '1px 5px',
              fontSize: 10,
              fontFamily: 'monospace',
              color: '#cbd5e1',
            }}
          >
            ⌘K
          </kbd>
          switch tool
        </span>
      </footer>
    </div>
  );
};
