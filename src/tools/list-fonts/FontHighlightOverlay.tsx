import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { FontUsage } from './types';
import { extractCleanFamilyName } from './fontsEngine';
import { MousePointerClick, X } from 'lucide-react';

interface FontHighlightOverlayProps {
  highlightedFont: FontUsage | null;
  onClearHighlight: () => void;
  isInspectMode: boolean;
  onSelectInspectedFont?: (family: string) => void;
  onExitInspectMode?: () => void;
}

export const FontHighlightOverlay: React.FC<FontHighlightOverlayProps> = ({
  highlightedFont,
  onClearHighlight,
  isInspectMode,
  onSelectInspectedFont,
  onExitInspectMode,
}) => {
  const [elementRects, setElementRects] = useState<DOMRect[]>([]);

  // Inspect mode states
  const [hoveredEl, setHoveredEl] = useState<Element | null>(null);
  const [hoveredRect, setHoveredRect] = useState<DOMRect | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredFontInfo, setHoveredFontInfo] = useState<{
    family: string;
    size: string;
    weight: string;
    color: string;
  } | null>(null);

  // 1. Highlight mode logic: tracking elements using highlightedFont
  useEffect(() => {
    if (!highlightedFont || highlightedFont.elements.length === 0) {
      setElementRects([]);
      return;
    }

    const updateRects = () => {
      const validRects: DOMRect[] = [];
      for (const el of highlightedFont.elements) {
        if (!document.body.contains(el)) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          validRects.push(rect);
        }
      }
      setElementRects(validRects);
    };

    updateRects();

    // Scroll first element into view if not visible
    const first = highlightedFont.elements.find((el) => {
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

    const handleScrollOrResize = () => updateRects();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClearHighlight();
    };

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [highlightedFont, onClearHighlight]);

  // 2. Interactive Inspect mode logic: mousemove & click
  useEffect(() => {
    if (!isInspectMode) {
      setHoveredEl(null);
      setHoveredRect(null);
      setHoveredFontInfo(null);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) {
        setHoveredEl(null);
        setHoveredRect(null);
        setHoveredFontInfo(null);
        return;
      }

      setMousePos({ x: e.clientX, y: e.clientY });
      setHoveredEl(target);
      setHoveredRect(target.getBoundingClientRect());

      try {
        const computed = window.getComputedStyle(target);
        setHoveredFontInfo({
          family: extractCleanFamilyName(computed.fontFamily),
          size: Math.round(parseFloat(computed.fontSize)) + 'px',
          weight: computed.fontWeight,
          color: computed.color,
        });
      } catch {}
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('tool-box-root, auzaar-pro-root')) return;

      if (target && onSelectInspectedFont) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        try {
          const computed = window.getComputedStyle(target);
          const clean = extractCleanFamilyName(computed.fontFamily);
          onSelectInspectedFont(clean);
        } catch {}
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onExitInspectMode) {
        e.preventDefault();
        onExitInspectMode();
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true, capture: true });
    window.addEventListener('click', handleClick, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove, { capture: true });
      window.removeEventListener('click', handleClick, { capture: true });
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [isInspectMode, onSelectInspectedFont, onExitInspectMode]);

  const hasOverlay = (highlightedFont && elementRects.length > 0) || (isInspectMode && hoveredRect);
  if (!hasOverlay) return null;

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
      {/* ── MODE A: Font Highlight Mode ── */}
      {highlightedFont && (
        <>
          {/* Top Banner */}
          <div
            style={{
              position: 'fixed',
              top: 18,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 2147483646,
              background: 'rgba(15, 23, 42, 0.94)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              borderRadius: 9999,
              padding: '8px 18px 8px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              boxShadow: '0 12px 32px rgba(0, 0, 0, 0.6), 0 0 16px rgba(56, 189, 248, 0.25)',
              pointerEvents: 'auto',
              animation: 'auzaar-slide-in 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#f8fafc', fontWeight: 500 }}>
              <span>Font:</span>
              <span style={{ color: '#38bdf8', fontWeight: 700, fontFamily: 'monospace' }}>
                {highlightedFont.cleanFamily}
              </span>
              <span style={{ opacity: 0.75 }}>({elementRects.length} elements on page)</span>
            </div>

            <button
              onClick={onClearHighlight}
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

          {/* Outlines on all elements using this font */}
          {elementRects.map((rect, idx) => (
            <div
              key={idx}
              style={{
                position: 'fixed',
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                border: '2px solid #38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.12)',
                borderRadius: 4,
                boxShadow: '0 0 10px rgba(56, 189, 248, 0.4), inset 0 0 6px rgba(56, 189, 248, 0.1)',
                pointerEvents: 'none',
                transition: 'all 0.05s ease-out',
                zIndex: 2147483643,
              }}
            />
          ))}
        </>
      )}

      {/* ── MODE B: Interactive Inspect Mode ── */}
      {isInspectMode && (
        <>
          {/* Top Banner indicating Inspecting mode */}
          <div
            style={{
              position: 'fixed',
              top: 18,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 2147483646,
              background: '#ffffff',
              color: '#0f172a',
              borderRadius: 9999,
              padding: '7px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)',
              pointerEvents: 'auto',
              fontWeight: 600,
              fontSize: 12.5,
              animation: 'auzaar-slide-in 0.2s ease',
            }}
          >
            <MousePointerClick size={15} color="#0f172a" />
            <span>Hover &amp; click any text to inspect font</span>
            <button
              onClick={onExitInspectMode}
              style={{
                marginLeft: 4,
                padding: '2px 8px',
                borderRadius: 9999,
                background: '#f1f5f9',
                border: '1px solid #cbd5e1',
                fontSize: 11,
                cursor: 'pointer',
                fontWeight: 600,
                color: '#475569',
              }}
            >
              ESC
            </button>
          </div>

          {/* Hover highlight border */}
          {hoveredRect && (
            <div
              style={{
                position: 'fixed',
                left: hoveredRect.left,
                top: hoveredRect.top,
                width: hoveredRect.width,
                height: hoveredRect.height,
                border: '2px solid #00f0ff',
                backgroundColor: 'rgba(0, 240, 255, 0.1)',
                borderRadius: 4,
                boxShadow: '0 0 16px rgba(0, 240, 255, 0.45)',
                pointerEvents: 'none',
                zIndex: 2147483644,
              }}
            />
          )}

          {/* Floating Pill Tooltip near cursor */}
          {hoveredFontInfo && mousePos && (
            <div
              style={{
                position: 'fixed',
                left: Math.min(window.innerWidth - 240, Math.max(16, mousePos.x + 14)),
                top: Math.max(65, Math.min(window.innerHeight - 50, mousePos.y - 38)),
                background: '#090d16',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                color: '#ffffff',
                padding: '6px 12px',
                borderRadius: 9999,
                fontSize: 11.5,
                fontWeight: 600,
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.7)',
                pointerEvents: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                zIndex: 2147483645,
                animation: 'auzaar-slide-in 0.1s ease',
              }}
            >
              <span style={{ color: '#38bdf8', fontFamily: 'monospace' }}>
                {hoveredFontInfo.family}
              </span>
              <span style={{ opacity: 0.6 }}>·</span>
              <span style={{ color: '#f1f5f9' }}>{hoveredFontInfo.size}</span>
              <span style={{ opacity: 0.6 }}>·</span>
              <span style={{ color: '#94a3b8' }}>w{hoveredFontInfo.weight}</span>
            </div>
          )}
        </>
      )}
    </div>,
    mount
  );
};
