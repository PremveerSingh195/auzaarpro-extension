import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { extractBoxModel, getElementSelector } from './layoutEngine';
import { BoxModelValues } from './types';

interface LayoutOverlayProps {
  isActive: boolean;
  isPaused: boolean;
  isLocked: boolean;
  targetElement: Element | null;
  onHoverElement: (el: Element) => void;
  onClickElement: (el: Element) => void;
}

export const LayoutOverlay: React.FC<LayoutOverlayProps> = ({
  isActive,
  isPaused,
  isLocked,
  targetElement,
  onHoverElement,
  onClickElement,
}) => {
  const [hoveredEl, setHoveredEl] = useState<Element | null>(null);
  const [boxModel, setBoxModel] = useState<BoxModelValues | null>(null);
  const lastThrottleRef = useRef<number>(0);
  const hoveredElRef = useRef<Element | null>(null);

  const activeElement = isLocked ? targetElement : hoveredEl || targetElement;

  useEffect(() => {
    hoveredElRef.current = hoveredEl;
  }, [hoveredEl]);

  // Recalculate box model on active element change, scroll, or resize
  useEffect(() => {
    if (!activeElement) {
      setBoxModel(null);
      return;
    }

    const updateBox = () => {
      try {
        setBoxModel(extractBoxModel(activeElement));
      } catch {
        setBoxModel(null);
      }
    };

    updateBox();
    window.addEventListener('scroll', updateBox, { passive: true });
    window.addEventListener('resize', updateBox, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateBox);
      window.removeEventListener('resize', updateBox);
    };
  }, [activeElement]);

  // Mouse move and click listeners for element hovering & locking
  useEffect(() => {
    if (!isActive || isPaused) {
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (isLocked) return;

      const target = e.target as Element | null;
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) {
        return;
      }

      const now = performance.now();
      if (now - lastThrottleRef.current < 25) return;
      lastThrottleRef.current = now;

      setHoveredEl(target);
      onHoverElement(target);
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      const elToLock = hoveredElRef.current || target;
      onClickElement(elToLock);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true, capture: true });
    window.addEventListener('click', handleClick, { capture: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove, { capture: true });
      window.removeEventListener('click', handleClick, { capture: true });
    };
  }, [isActive, isPaused, isLocked, onHoverElement, onClickElement]);

  if (!isActive || !activeElement || !boxModel) return null;

  const mount = getShadowRootMount();
  const { margin, border, padding, rect } = boxModel;

  // Margin outer rect
  const marginRect = {
    top: rect.top - margin.top,
    left: rect.left - margin.left,
    width: rect.width + margin.left + margin.right,
    height: rect.height + margin.top + margin.bottom,
  };

  // Padding rect
  const paddingRect = {
    top: rect.top + border.top,
    left: rect.left + border.left,
    width: Math.max(0, rect.width - border.left - border.right),
    height: Math.max(0, rect.height - border.top - border.bottom),
  };

  // Content rect
  const contentRect = {
    top: paddingRect.top + padding.top,
    left: paddingRect.left + padding.left,
    width: Math.max(0, paddingRect.width - padding.left - padding.right),
    height: Math.max(0, paddingRect.height - padding.top - padding.bottom),
  };

  const overlayContent = (
    <div style={{ pointerEvents: 'none' }}>
      {/* 1. Margin Layer (Amber/Orange) */}
      {(margin.top > 0 || margin.right > 0 || margin.bottom > 0 || margin.left > 0) && (
        <div
          style={{
            position: 'fixed',
            top: marginRect.top,
            left: marginRect.left,
            width: marginRect.width,
            height: marginRect.height,
            backgroundColor: 'rgba(245, 158, 11, 0.22)',
            border: '1px dashed rgba(245, 158, 11, 0.7)',
            pointerEvents: 'none',
            zIndex: 2147483640,
          }}
        />
      )}

      {/* 2. Border Box Layer (Yellow) */}
      <div
        style={{
          position: 'fixed',
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          backgroundColor: 'rgba(234, 179, 8, 0.2)',
          border: '1.5px solid #eab308',
          boxShadow: isLocked
            ? '0 0 16px rgba(56, 189, 248, 0.6), inset 0 0 10px rgba(56, 189, 248, 0.2)'
            : '0 0 12px rgba(234, 179, 8, 0.4)',
          pointerEvents: 'none',
          zIndex: 2147483641,
        }}
      >
        {/* Top-left selector tag pill */}
        <div
          style={{
            position: 'absolute',
            top: rect.top < 32 ? 4 : -28,
            left: 0,
            background: isLocked ? '#0284c7' : '#1e293b',
            border: isLocked ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.15)',
            color: '#ffffff',
            padding: '3px 8px',
            borderRadius: 5,
            fontSize: 11,
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 600,
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
          }}
        >
          <span style={{ color: '#38bdf8' }}>{getElementSelector(activeElement)}</span>
          <span style={{ opacity: 0.85, fontSize: 10 }}>
            {rect.width} × {rect.height}
          </span>
          {isLocked && (
            <span
              style={{
                fontSize: 9,
                background: 'rgba(255,255,255,0.25)',
                padding: '1px 4px',
                borderRadius: 3,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Locked
            </span>
          )}
        </div>
      </div>

      {/* 3. Padding Layer (Green) */}
      {(padding.top > 0 || padding.right > 0 || padding.bottom > 0 || padding.left > 0) && (
        <div
          style={{
            position: 'fixed',
            top: paddingRect.top,
            left: paddingRect.left,
            width: paddingRect.width,
            height: paddingRect.height,
            backgroundColor: 'rgba(34, 197, 94, 0.25)',
            border: '1px dashed rgba(34, 197, 94, 0.6)',
            pointerEvents: 'none',
            zIndex: 2147483642,
          }}
        />
      )}

      {/* 4. Content Core Box (Sky Blue) */}
      <div
        style={{
          position: 'fixed',
          top: contentRect.top,
          left: contentRect.left,
          width: contentRect.width,
          height: contentRect.height,
          backgroundColor: 'rgba(56, 189, 248, 0.3)',
          border: '1px solid rgba(56, 189, 248, 0.7)',
          pointerEvents: 'none',
          zIndex: 2147483643,
        }}
      />
    </div>
  );

  return mount ? createPortal(overlayContent, mount) : null;
};
