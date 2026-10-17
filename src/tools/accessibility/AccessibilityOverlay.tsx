import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { A11yIssue } from './types';

interface AccessibilityOverlayProps {
  highlightedElement: Element | null;
  highlightedIssue: A11yIssue | null;
  onClearHighlight: () => void;
}

export const AccessibilityOverlay: React.FC<AccessibilityOverlayProps> = ({
  highlightedElement,
  highlightedIssue,
  onClearHighlight,
}) => {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const dismissTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!highlightedElement || !highlightedIssue) {
      setRect(null);
      return;
    }

    // Verify element still exists in document
    if (!document.contains(highlightedElement)) {
      setRect(null);
      return;
    }

    // Scroll element smoothly into center view
    try {
      highlightedElement.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    } catch {}

    const updateRect = () => {
      try {
        if (!document.contains(highlightedElement)) {
          onClearHighlight();
          return;
        }
        const b = highlightedElement.getBoundingClientRect();
        // Fallback for 0x0 or inline elements
        setRect(b);
      } catch {
        setRect(null);
      }
    };

    updateRect();
    window.addEventListener('scroll', updateRect, { passive: true });
    window.addEventListener('resize', updateRect, { passive: true });

    // Set 5-second auto-dismiss unless hovered
    if (dismissTimerRef.current) {
      window.clearTimeout(dismissTimerRef.current);
    }
    dismissTimerRef.current = window.setTimeout(() => {
      if (!isHovered) {
        onClearHighlight();
      }
    }, 5000);

    return () => {
      window.removeEventListener('scroll', updateRect);
      window.removeEventListener('resize', updateRect);
      if (dismissTimerRef.current) {
        window.clearTimeout(dismissTimerRef.current);
      }
    };
  }, [highlightedElement, highlightedIssue, onClearHighlight, isHovered]);

  if (!highlightedElement || !rect || !highlightedIssue) return null;

  const mount = getShadowRootMount();

  const color =
    highlightedIssue.severity === 'error'
      ? '#ef4444'
      : highlightedIssue.severity === 'warning'
      ? '#f59e0b'
      : '#3b82f6';

  // Ensure minimum dimensions for highlight outline
  const width = Math.max(rect.width, 16);
  const height = Math.max(rect.height, 16);

  const overlayContent = (
    <div
      style={{ pointerEvents: 'none' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Pulsing Outline Box */}
      <div
        style={{
          position: 'fixed',
          top: rect.top,
          left: rect.left,
          width,
          height,
          border: `2px solid ${color}`,
          borderRadius: 6,
          backgroundColor:
            highlightedIssue.severity === 'error'
              ? 'rgba(239, 68, 68, 0.16)'
              : highlightedIssue.severity === 'warning'
              ? 'rgba(245, 158, 11, 0.16)'
              : 'rgba(59, 130, 246, 0.16)',
          boxShadow: `0 0 0 3px rgba(0, 0, 0, 0.5), 0 0 24px ${color}`,
          zIndex: 2147483642,
          transition: 'all 0.08s ease-out',
        }}
      >
        {/* Floating Label Banner above element */}
        <div
          style={{
            position: 'absolute',
            top: rect.top < 38 ? height + 6 : -34,
            left: 0,
            background: '#18191f',
            border: `1px solid ${color}`,
            color: '#ffffff',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 11.5,
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.7)',
            pointerEvents: 'auto',
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: color,
              flexShrink: 0,
            }}
          />
          <span>{highlightedIssue.title}</span>
          {highlightedIssue.badge && (
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.12)',
                color: '#cbd5e1',
                padding: '1px 5px',
                borderRadius: 4,
                fontSize: 10,
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              {highlightedIssue.badge}
            </span>
          )}
          <button
            onClick={onClearHighlight}
            title="Dismiss highlight"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: '0 2px',
              fontSize: 13,
              lineHeight: 1,
              marginLeft: 4,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            ✕
          </button>
        </div>
      </div>
    </div>
  );

  return mount ? createPortal(overlayContent, mount) : null;
};
