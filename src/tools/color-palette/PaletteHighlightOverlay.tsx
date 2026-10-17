import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { ExtractedColor } from './types';
import { Eye, X } from 'lucide-react';

interface PaletteHighlightOverlayProps {
  color: ExtractedColor | null;
  onClear: () => void;
}

export const PaletteHighlightOverlay: React.FC<PaletteHighlightOverlayProps> = ({
  color,
  onClear,
}) => {
  const [elementRects, setElementRects] = useState<DOMRect[]>([]);

  useEffect(() => {
    if (!color || color.elements.length === 0) {
      setElementRects([]);
      return;
    }

    const updateRects = () => {
      const validRects: DOMRect[] = [];
      for (const el of color.elements) {
        if (!document.body.contains(el)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          validRects.push(rect);
        }
      }
      setElementRects(validRects);
    };

    updateRects();

    // Scroll first element into view if not in viewport
    const first = color.elements.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    if (first) {
      const r = first.getBoundingClientRect();
      const inView = r.top >= 0 && r.bottom <= window.innerHeight;
      if (!inView) {
        first.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(updateRects, 350);
      }
    }

    const handleScrollOrResize = () => {
      updateRects();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClear();
      }
    };

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [color, onClear]);

  if (!color || elementRects.length === 0) return null;

  const mount = getShadowRootMount();

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483642,
        pointerEvents: 'none',
        userSelect: 'none',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Top Banner showing highlighted color info */}
      <div
        style={{
          position: 'fixed',
          top: 18,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 2147483646,
          background: 'rgba(15, 23, 42, 0.94)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(244, 63, 94, 0.4)',
          borderRadius: 9999,
          padding: '8px 18px 8px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.6), 0 0 16px rgba(244, 63, 94, 0.25)',
          pointerEvents: 'auto',
          animation: 'auzaar-slide-in 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Color swatch dot */}
        <div
          style={{
            width: 18,
            height: 18,
            borderRadius: 6,
            background: color.hex,
            border: '1.5px solid #ffffff',
            boxShadow: '0 0 6px rgba(0, 0, 0, 0.4)',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#f8fafc', fontWeight: 500 }}>
          <span>Highlighting</span>
          <span style={{ color: '#fb7185', fontWeight: 700, fontFamily: 'monospace' }}>
            {color.hex}
          </span>
          <span style={{ opacity: 0.75 }}>({elementRects.length} elements on page)</span>
        </div>

        <button
          onClick={onClear}
          title="Press ESC to close highlight"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            background: 'rgba(255, 255, 255, 0.1)',
            border: 'none',
            borderRadius: 9999,
            padding: '3px 10px',
            color: '#cbd5e1',
            fontSize: 11.5,
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.25)';
            e.currentTarget.style.color = '#fca5a5';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
            e.currentTarget.style.color = '#cbd5e1';
          }}
        >
          <X size={12} />
          <span>Clear</span>
        </button>
      </div>

      {/* Bounding boxes around every matching DOM element */}
      {elementRects.map((rect, idx) => (
        <div
          key={idx}
          style={{
            position: 'fixed',
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
            border: '2px solid #f43f5e',
            backgroundColor: 'rgba(244, 63, 94, 0.16)',
            borderRadius: 4,
            boxShadow: '0 0 12px rgba(244, 63, 94, 0.5), inset 0 0 8px rgba(244, 63, 94, 0.2)',
            pointerEvents: 'none',
            transition: 'all 0.05s ease-out',
            zIndex: 2147483643,
          }}
        />
      ))}
    </div>,
    mount
  );
};
