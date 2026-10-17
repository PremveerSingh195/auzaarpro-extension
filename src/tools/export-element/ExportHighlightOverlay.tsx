import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { extractElementStyles, exportToCodePen } from './cssExtractEngine';
import { ExtractedElementData } from './types';
import { ExportElementIcon } from './ExportElementIcon';
import { X, ExternalLink } from 'lucide-react';

interface ExportHighlightOverlayProps {
  isActive: boolean;
  onElementSelected: (data: ExtractedElementData) => void;
  onCancel: () => void;
}

export const ExportHighlightOverlay: React.FC<ExportHighlightOverlayProps> = ({
  isActive,
  onElementSelected,
  onCancel,
}) => {
  const [hoveredEl, setHoveredEl] = useState<Element | null>(null);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const lastThrottleRef = useRef<number>(0);
  const hoveredElRef = useRef<Element | null>(null);

  useEffect(() => {
    hoveredElRef.current = hoveredEl;
  }, [hoveredEl]);

  useEffect(() => {
    if (!isActive) {
      setHoveredEl(null);
      setTargetRect(null);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as Element | null;

      // Ignore Auzaar Pro's internal UI elements
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) {
        setHoveredEl(null);
        setTargetRect(null);
        return;
      }

      // Throttle to 30fps
      const now = performance.now();
      if (now - lastThrottleRef.current < 32) return;
      lastThrottleRef.current = now;

      setMousePos({ x: e.clientX, y: e.clientY });

      try {
        setHoveredEl(target);
        setTargetRect(target.getBoundingClientRect());
      } catch (err) {
        console.warn('[Auzaar Pro] Hover error:', err);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;

      // Allow clicks inside Auzaar Pro toolbar/mount
      if (target?.closest('tool-box-root, auzaar-pro-root')) {
        return;
      }

      const current = hoveredElRef.current;
      if (current) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        // 1. Extract HTML + CSS
        const data = extractElementStyles(current);

        // 2. Redirect/Open in CodePen via Prefill POST API
        exportToCodePen({
          title: data.title,
          html: data.html,
          css: data.css,
          externalCssUrls: data.externalCssUrls,
        });

        // 3. Notify parent component
        onElementSelected(data);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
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
  }, [isActive, onElementSelected, onCancel]);

  if (!isActive) return null;

  const mount = getShadowRootMount();

  // Helper to format tag name and selector
  const getTagDisplay = (el: Element) => {
    const tag = el.tagName.toLowerCase();
    const cls = el.classList.length > 0 ? '.' + el.classList[0] : '';
    const id = el.id ? '#' + el.id : '';
    return `${tag}${id || cls}`;
  };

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
      {/* Top Banner with Instructions and Cancel */}
      <div
        style={{
          position: 'fixed',
          top: 18,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 2147483646,
          background: 'rgba(15, 23, 42, 0.94)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(56, 189, 248, 0.35)',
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
        <div
          style={{
            width: 26,
            height: 26,
            borderRadius: 8,
            background: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#38bdf8',
          }}
        >
          <ExportElementIcon size={14} color="#38bdf8" />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#f8fafc', fontWeight: 500 }}>
          <span>Click any element to export to</span>
          <span style={{ color: '#38bdf8', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
            CodePen <ExternalLink size={12} />
          </span>
        </div>

        <div
          style={{
            height: 16,
            width: 1,
            background: 'rgba(255, 255, 255, 0.15)',
          }}
        />

        <button
          onClick={onCancel}
          title="Press ESC to cancel"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            background: 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: 9999,
            padding: '3px 10px',
            color: '#cbd5e1',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
            e.currentTarget.style.color = '#f87171';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
            e.currentTarget.style.color = '#cbd5e1';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
          }}
        >
          <span>Cancel</span>
          <span style={{ fontSize: 10, opacity: 0.65, fontWeight: 700 }}>ESC</span>
        </button>
      </div>

      {/* Glowing Neon Box around Target Element */}
      {targetRect && (
        <div
          style={{
            position: 'fixed',
            left: targetRect.left,
            top: targetRect.top,
            width: targetRect.width,
            height: targetRect.height,
            border: '2px solid #00f0ff',
            backgroundColor: 'rgba(0, 240, 255, 0.12)',
            borderRadius: 6,
            boxShadow: '0 0 20px rgba(0, 240, 255, 0.45), inset 0 0 14px rgba(0, 240, 255, 0.15)',
            pointerEvents: 'none',
            transition: 'all 0.05s ease-out',
            zIndex: 2147483643,
          }}
        />
      )}

      {/* Floating Pill Badge near Cursor */}
      {hoveredEl && targetRect && mousePos && (
        <div
          style={{
            position: 'fixed',
            left: Math.min(window.innerWidth - 280, Math.max(16, mousePos.x + 16)),
            top: Math.max(70, Math.min(window.innerHeight - 60, mousePos.y - 42)),
            background: 'linear-gradient(135deg, #0284c7, #0369a1)',
            color: '#ffffff',
            padding: '6px 14px',
            borderRadius: 9999,
            fontSize: 12,
            fontWeight: 600,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6), 0 0 14px rgba(2, 132, 199, 0.5)',
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            zIndex: 2147483645,
            animation: 'auzaar-slide-in 0.1s ease',
          }}
        >
          <span style={{ fontFamily: 'monospace', fontSize: 11, background: 'rgba(0, 0, 0, 0.25)', padding: '2px 6px', borderRadius: 4 }}>
            {getTagDisplay(hoveredEl)}
          </span>
          <span style={{ fontSize: 11, opacity: 0.85, fontWeight: 400 }}>
            {Math.round(targetRect.width)} × {Math.round(targetRect.height)}
          </span>
          <span style={{ fontSize: 10.5, fontWeight: 700, opacity: 0.95, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            · Click to Export
          </span>
        </div>
      )}
    </div>,
    mount
  );
};
