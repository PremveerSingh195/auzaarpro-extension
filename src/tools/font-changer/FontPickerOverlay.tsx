import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';

interface FontPickerOverlayProps {
  isActive: boolean;
  onElementPicked: (selector: string) => void;
  onCancel: () => void;
}

export const FontPickerOverlay: React.FC<FontPickerOverlayProps> = ({
  isActive,
  onElementPicked,
  onCancel,
}) => {
  const [hoveredEl, setHoveredEl] = useState<Element | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const lastThrottleRef = useRef<number>(0);
  const hoveredElRef = useRef<Element | null>(null);

  useEffect(() => {
    hoveredElRef.current = hoveredEl;
  }, [hoveredEl]);

  useEffect(() => {
    if (!isActive) {
      setHoveredEl(null);
      setRect(null);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) {
        setHoveredEl(null);
        setRect(null);
        return;
      }

      const now = performance.now();
      if (now - lastThrottleRef.current < 25) return;
      lastThrottleRef.current = now;

      try {
        setHoveredEl(target);
        setRect(target.getBoundingClientRect());
      } catch {}
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) return;

      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      const el = hoveredElRef.current || target;
      const tagName = el.tagName.toLowerCase();
      let selector = tagName;

      if (el.id) {
        selector = `#${el.id}`;
      } else if (el.classList.length > 0) {
        const valid = Array.from(el.classList).filter((c) => !c.startsWith('auzaar-'));
        if (valid.length > 0) {
          selector = `${tagName}.${valid.slice(0, 2).join('.')}`;
        }
      }

      onElementPicked(selector);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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
  }, [isActive, onElementPicked, onCancel]);

  if (!isActive || !rect || !hoveredEl) return null;

  const mount = getShadowRootMount();

  const overlayContent = (
    <div style={{ pointerEvents: 'none' }}>
      <div
        style={{
          position: 'fixed',
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          border: '2px solid #10b981',
          borderRadius: 4,
          backgroundColor: 'rgba(16, 185, 129, 0.15)',
          boxShadow: '0 0 16px rgba(16, 185, 129, 0.4)',
          zIndex: 2147483643,
          transition: 'all 0.05s ease-out',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: rect.top < 30 ? 4 : -26,
            left: 0,
            background: '#047857',
            color: '#ffffff',
            padding: '2px 8px',
            borderRadius: 4,
            fontSize: 11,
            fontFamily: "'JetBrains Mono', monospace",
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          Click to apply font here
        </div>
      </div>
    </div>
  );

  return mount ? createPortal(overlayContent, mount) : null;
};
