import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { DetectedPattern } from './types';
import { detectRepeatingPattern } from './scrapeEngine';
import { getShadowRootMount } from '../screenshot/portalHelper';

interface ScrapeHighlightOverlayProps {
  isActive: boolean;
  onPatternSelect: (pattern: DetectedPattern) => void;
  onCancel: () => void;
}

export const ScrapeHighlightOverlay: React.FC<ScrapeHighlightOverlayProps> = ({
  isActive,
  onPatternSelect,
  onCancel,
}) => {
  const [hoveredPattern, setHoveredPattern] = useState<DetectedPattern | null>(null);
  const [elementRects, setElementRects] = useState<DOMRect[]>([]);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const lastThrottleRef = useRef<number>(0);
  const hoveredPatternRef = useRef<DetectedPattern | null>(null);

  // Keep ref synchronized for event listener
  useEffect(() => {
    hoveredPatternRef.current = hoveredPattern;
  }, [hoveredPattern]);

  // Global mousemove and click tracking with capture to intercept clicks on the webpage
  useEffect(() => {
    if (!isActive) {
      setHoveredPattern(null);
      setElementRects([]);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as Element | null;

      // If hovering over Auzaar Pro's toolbar or widget, clear highlight
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) {
        setHoveredPattern(null);
        setElementRects([]);
        return;
      }

      // Throttle to 30fps
      const now = performance.now();
      if (now - lastThrottleRef.current < 32) return;
      lastThrottleRef.current = now;

      setMousePos({ x: e.clientX, y: e.clientY });

      try {
        const pattern = detectRepeatingPattern(target);
        if (pattern && pattern.elements.length > 0) {
          setHoveredPattern(pattern);
          const rects = pattern.elements.map((el) => el.getBoundingClientRect());
          setElementRects(rects);
        } else {
          setHoveredPattern(null);
          setElementRects([]);
        }
      } catch (err) {
        console.error('[Web Scrape] Detection error:', err);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;

      // Allow clicks inside Auzaar Pro (widget buttons, cancel, rail)
      if (target?.closest('tool-box-root, auzaar-pro-root')) {
        return;
      }

      // If clicked on webpage with an active pattern
      const current = hoveredPatternRef.current;
      if (current && current.elements.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onPatternSelect(current);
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
  }, [isActive, onPatternSelect, onCancel]);

  if (!isActive) return null;

  const mount = getShadowRootMount();

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483642,
        pointerEvents: 'none', // Critical: do NOT block pointer events so page hover and scrolling work naturally
        userSelect: 'none',
      }}
    >
      {/* Blue bounding boxes around all repeating elements in the detected pattern */}
      {hoveredPattern &&
        elementRects.map((rect, idx) => (
          <div
            key={idx}
            style={{
              position: 'fixed',
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              border: '2px solid #3b82f6',
              backgroundColor: idx === 0 ? 'rgba(59, 130, 246, 0.12)' : 'rgba(59, 130, 246, 0.05)',
              borderRadius: 6,
              boxShadow: '0 0 14px rgba(59, 130, 246, 0.35)',
              pointerEvents: 'none',
              transition: 'all 0.06s ease-out',
              zIndex: 2147483643,
            }}
          />
        ))}

      {/* Floating pill badge near cursor */}
      {hoveredPattern && mousePos && (
        <div
          style={{
            position: 'fixed',
            left: Math.min(window.innerWidth - 220, mousePos.x + 16),
            top: Math.max(16, mousePos.y - 36),
            background: '#2563eb',
            color: '#ffffff',
            padding: '5px 12px',
            borderRadius: 9999,
            fontSize: 12,
            fontWeight: 600,
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.5)',
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            zIndex: 2147483644,
            animation: 'auzaar-slide-in 0.1s ease',
          }}
        >
          <span>{hoveredPattern.count} items</span>
          <span style={{ fontSize: 10.5, opacity: 0.85, fontWeight: 400 }}>· Click to select</span>
        </div>
      )}
    </div>,
    mount
  );
};
