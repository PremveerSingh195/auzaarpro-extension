import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { SavePdfIcon } from './SavePdfIcon';

interface PdfElementPickerOverlayProps {
  isActive: boolean;
  onPickElement: (html: string, selector: string) => void;
  onCancel: () => void;
}

export const PdfElementPickerOverlay: React.FC<PdfElementPickerOverlayProps> = ({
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

    const isExtensionRoot = (el: HTMLElement) => {
      return !!el.closest('auzaar-pro-root, tool-box-root');
    };

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        !target ||
        isExtensionRoot(target) ||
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
      if (target && target.isConnected && !isExtensionRoot(target)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const tag = target.tagName.toLowerCase();
        const id = target.id ? `#${target.id}` : '';
        const className = target.classList?.length ? `.${Array.from(target.classList).slice(0, 2).join('.')}` : '';
        const selector = `${tag}${id}${className}`;

        onPickElement(target.outerHTML, selector);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('click', handleClick, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('click', handleClick, { capture: true });
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [isActive, onPickElement, onCancel]);

  if (!isActive) return null;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        pointerEvents: 'none',
      }}
    >
      {/* Top Banner Notice */}
      <div
        style={{
          position: 'fixed',
          top: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#141518',
          border: '1px solid rgba(249, 115, 22, 0.4)',
          borderRadius: 30,
          padding: '8px 18px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.7)',
          color: '#ffffff',
          fontSize: 13,
          fontWeight: 500,
          pointerEvents: 'auto',
        }}
      >
        <SavePdfIcon size={16} stroke="#f97316" />
        <span>Click an element to save as PDF</span>
        <span
          style={{
            fontSize: 11,
            color: '#94a3b8',
            background: 'rgba(255, 255, 255, 0.08)',
            padding: '2px 8px',
            borderRadius: 12,
          }}
        >
          Esc to cancel
        </span>
      </div>

      {/* Element Highlight Box */}
      {hoverRect && (
        <div
          style={{
            position: 'fixed',
            top: hoverRect.top,
            left: hoverRect.left,
            width: hoverRect.width,
            height: hoverRect.height,
            border: '2px solid #f97316',
            background: 'rgba(249, 115, 22, 0.08)',
            borderRadius: 4,
            pointerEvents: 'none',
            boxSizing: 'border-box',
            transition: 'all 0.06s ease-out',
          }}
        >
          {hoveredEl && (
            <div
              style={{
                position: 'absolute',
                top: -24,
                left: 0,
                background: '#f97316',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: 4,
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
              }}
            >
              {hoveredEl.tagName.toLowerCase()}
              {hoveredEl.id ? `#${hoveredEl.id}` : ''}
              {hoveredEl.classList?.length ? `.${hoveredEl.classList[0]}` : ''}
            </div>
          )}
        </div>
      )}
    </div>,
    getShadowRootMount()
  );
};
