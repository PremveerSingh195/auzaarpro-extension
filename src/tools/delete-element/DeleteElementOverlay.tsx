import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { DeleteElementIcon } from './DeleteElementIcon';
import { generateDisplaySelector, getElementDisplayText } from './deleteElementEngine';

interface DeleteElementOverlayProps {
  isActive: boolean;
  isPaused: boolean;
  onDeleteElement: (el: HTMLElement) => void;
  onCancel: () => void;
}

export const DeleteElementOverlay: React.FC<DeleteElementOverlayProps> = ({
  isActive,
  isPaused,
  onDeleteElement,
  onCancel,
}) => {
  const [hoveredEl, setHoveredEl] = useState<HTMLElement | null>(null);
  const [hoverRect, setHoverRect] = useState<DOMRect | null>(null);

  const hoveredElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    hoveredElRef.current = hoveredEl;
  }, [hoveredEl]);

  // Helper to check if an element belongs to the Auzaar Pro extension UI
  const isExtensionElement = (el: Element | null): boolean => {
    if (!el) return true;
    if (
      el.closest(
        'auzaar-pro-root, tool-box-root, #auzaar-pro-app-root, #tool-box-app-root, #auzaar-pro-mount, #tool-box-mount'
      )
    ) {
      return true;
    }
    try {
      const root = el.getRootNode();
      if (root instanceof ShadowRoot) return true;
    } catch {}
    return false;
  };

  const isExtensionEvent = (e: MouseEvent): boolean => {
    try {
      if (typeof e.composedPath === 'function') {
        const path = e.composedPath();
        for (const item of path) {
          if (item instanceof Element) {
            const tag = item.tagName.toLowerCase();
            if (
              tag === 'auzaar-pro-root' ||
              tag === 'tool-box-root' ||
              item.id === 'auzaar-pro-mount' ||
              item.id === 'tool-box-mount' ||
              item.id === 'auzaar-pro-app-root' ||
              item.id === 'tool-box-app-root'
            ) {
              return true;
            }
          }
        }
      }
    } catch {}
    const target = e.target as Element | null;
    return isExtensionElement(target);
  };

  // Update hover rect on scroll or resize
  const updateHoverRect = useCallback(() => {
    if (hoveredElRef.current && hoveredElRef.current.isConnected) {
      try {
        setHoverRect(hoveredElRef.current.getBoundingClientRect());
      } catch {
        setHoverRect(null);
      }
    } else {
      setHoverRect(null);
    }
  }, []);

  useEffect(() => {
    if (!isActive || isPaused) return;
    window.addEventListener('scroll', updateHoverRect, { passive: true, capture: true });
    window.addEventListener('resize', updateHoverRect, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateHoverRect, true);
      window.removeEventListener('resize', updateHoverRect);
    };
  }, [isActive, isPaused, updateHoverRect]);

  // Mouse move and hover tracking
  useEffect(() => {
    if (!isActive || isPaused) {
      setHoveredEl(null);
      setHoverRect(null);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (isExtensionEvent(e)) {
        setHoveredEl(null);
        setHoverRect(null);
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        !target ||
        isExtensionElement(target) ||
        target === document.documentElement ||
        target === document.body
      ) {
        setHoveredEl(null);
        setHoverRect(null);
        return;
      }

      setHoveredEl(target);
      try {
        setHoverRect(target.getBoundingClientRect());
      } catch {
        setHoverRect(null);
      }
    };

    // Capture click on highlighted element to remove it
    const handleClick = (e: MouseEvent) => {
      if (isExtensionEvent(e)) return;

      const target = hoveredElRef.current;
      if (target && target.isConnected && !isExtensionElement(target)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        setHoveredEl(null);
        setHoverRect(null);
        onDeleteElement(target);
      }
    };

    // Prevent navigation / link activation or button clicks while tool is active
    const handleCaptureEvent = (e: MouseEvent) => {
      if (isExtensionEvent(e)) return;
      if (hoveredElRef.current) {
        e.preventDefault();
        e.stopPropagation();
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
    window.addEventListener('mousedown', handleCaptureEvent, { capture: true });
    window.addEventListener('mouseup', handleCaptureEvent, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove, true);
      window.removeEventListener('click', handleClick, true);
      window.removeEventListener('mousedown', handleCaptureEvent, true);
      window.removeEventListener('mouseup', handleCaptureEvent, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isActive, isPaused, onDeleteElement, onCancel]);

  if (!isActive || isPaused || !hoverRect || !hoveredEl) {
    return null;
  }

  const mount = getShadowRootMount();
  if (!mount) return null;

  // Calculate tooltip placement (prefer above element, fallback below if near viewport top)
  const tooltipHeight = 32;
  const tooltipMargin = 8;
  const isNearTop = hoverRect.top < tooltipHeight + tooltipMargin + 10;
  const tooltipTop = isNearTop
    ? hoverRect.bottom + tooltipMargin
    : hoverRect.top - tooltipHeight - tooltipMargin;
  const tooltipLeft = Math.max(12, Math.min(window.innerWidth - 300, hoverRect.left));

  const displaySelector = generateDisplaySelector(hoveredEl);
  const displayText = getElementDisplayText(hoveredEl);

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 2147483640,
        overflow: 'hidden',
      }}
    >
      {/* 1. Target Element Red Highlight Box */}
      <div
        style={{
          position: 'fixed',
          top: hoverRect.top,
          left: hoverRect.left,
          width: hoverRect.width,
          height: hoverRect.height,
          border: '2px solid #ef4444',
          borderRadius: 4,
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.4), 0 0 16px rgba(239, 68, 68, 0.35)',
          transition: 'all 0.05s ease-out',
          boxSizing: 'border-box',
          pointerEvents: 'none',
        }}
      >
        {/* Corner handles for crisp visual cue */}
        <span
          style={{
            position: 'absolute',
            top: -4,
            left: -4,
            width: 8,
            height: 8,
            backgroundColor: '#ef4444',
            borderRadius: 2,
            boxShadow: '0 0 4px rgba(0,0,0,0.5)',
          }}
        />
        <span
          style={{
            position: 'absolute',
            top: -4,
            right: -4,
            width: 8,
            height: 8,
            backgroundColor: '#ef4444',
            borderRadius: 2,
            boxShadow: '0 0 4px rgba(0,0,0,0.5)',
          }}
        />
        <span
          style={{
            position: 'absolute',
            bottom: -4,
            left: -4,
            width: 8,
            height: 8,
            backgroundColor: '#ef4444',
            borderRadius: 2,
            boxShadow: '0 0 4px rgba(0,0,0,0.5)',
          }}
        />
        <span
          style={{
            position: 'absolute',
            bottom: -4,
            right: -4,
            width: 8,
            height: 8,
            backgroundColor: '#ef4444',
            borderRadius: 2,
            boxShadow: '0 0 4px rgba(0,0,0,0.5)',
          }}
        />
      </div>

      {/* 2. Floating Info Badge */}
      <div
        style={{
          position: 'fixed',
          top: tooltipTop,
          left: tooltipLeft,
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          padding: '5px 10px',
          background: 'rgba(20, 21, 24, 0.94)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(239, 68, 68, 0.5)',
          borderRadius: 8,
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.6), 0 0 12px rgba(239, 68, 68, 0.25)',
          color: '#f8fafc',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          fontSize: 12,
          fontWeight: 500,
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
          animation: 'auzaarFadeIn 0.15s ease-out',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 20,
            height: 20,
            borderRadius: 5,
            background: 'rgba(239, 68, 68, 0.15)',
          }}
        >
          <DeleteElementIcon size={13} stroke="#ef4444" />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span style={{ fontWeight: 600, color: '#f1f5f9' }}>{displayText}</span>
          <span style={{ color: '#94a3b8', fontSize: 11, fontFamily: 'monospace' }}>
            {displaySelector}
          </span>
        </div>

        <span
          style={{
            height: 12,
            width: 1,
            backgroundColor: 'rgba(255, 255, 255, 0.15)',
            margin: '0 2px',
          }}
        />

        <span style={{ color: '#ef4444', fontWeight: 600, fontSize: 11 }}>
          Click to remove
        </span>

        <span style={{ color: '#64748b', fontSize: 10 }}>· Esc to cancel</span>
      </div>
    </div>,
    mount
  );
};
