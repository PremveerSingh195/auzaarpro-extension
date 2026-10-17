import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { PageOutlinerIcon } from './PageOutlinerIcon';
import { getElementSelector, isExtensionElement } from './pageOutlinerEngine';

interface PageOutlinerOverlayProps {
  isActive: boolean;
  onPickElement: (selector: string, el: HTMLElement) => void;
  onCancel: () => void;
}

export const PageOutlinerOverlay: React.FC<PageOutlinerOverlayProps> = ({
  isActive,
  onPickElement,
  onCancel,
}) => {
  const [hoveredEl, setHoveredEl] = useState<HTMLElement | null>(null);
  const [hoverRect, setHoverRect] = useState<DOMRect | null>(null);

  const hoveredElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    hoveredElRef.current = hoveredEl;
  }, [hoveredEl]);

  useEffect(() => {
    if (!isActive) {
      setHoveredEl(null);
      setHoverRect(null);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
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

    const handleClick = (e: MouseEvent) => {
      const target = hoveredElRef.current;
      if (target && target.isConnected && !isExtensionElement(target)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const selector = getElementSelector(target);
        onPickElement(selector, target);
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
      window.removeEventListener('mousemove', handleMouseMove, true);
      window.removeEventListener('click', handleClick, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isActive, onPickElement, onCancel]);

  if (!isActive || !hoverRect || !hoveredEl) {
    return null;
  }

  const mount = getShadowRootMount();
  if (!mount) return null;

  const tooltipTop = Math.max(8, hoverRect.top - 36);
  const tooltipLeft = Math.max(8, Math.min(window.innerWidth - 240, hoverRect.left));

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 2147483642,
      }}
    >
      {/* Element outline */}
      <div
        style={{
          position: 'fixed',
          top: hoverRect.top,
          left: hoverRect.left,
          width: hoverRect.width,
          height: hoverRect.height,
          border: '2px solid #10b981',
          borderRadius: 3,
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          boxShadow: '0 0 12px rgba(16, 185, 129, 0.4)',
          boxSizing: 'border-box',
          pointerEvents: 'none',
        }}
      />

      {/* Floating tooltip */}
      <div
        style={{
          position: 'fixed',
          top: tooltipTop,
          left: tooltipLeft,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 10px',
          background: 'rgba(20, 21, 24, 0.95)',
          border: '1px solid #10b981',
          borderRadius: 6,
          color: '#f8fafc',
          fontSize: 12,
          fontWeight: 500,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          boxShadow: '0 4px 14px rgba(0,0,0,0.5)',
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}
      >
        <PageOutlinerIcon size={13} stroke="#10b981" />
        <span style={{ fontWeight: 600, color: '#34d399' }}>
          {getElementSelector(hoveredEl)}
        </span>
        <span style={{ color: '#94a3b8', fontSize: 11 }}>· Click to pick · Esc</span>
      </div>
    </div>,
    mount
  );
};
