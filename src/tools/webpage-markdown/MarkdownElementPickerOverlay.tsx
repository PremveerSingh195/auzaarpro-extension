import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { WebpageMarkdownIcon } from './WebpageMarkdownIcon';

interface MarkdownElementPickerOverlayProps {
  isActive: boolean;
  onPickElement: (html: string, selector: string, tag: string) => void;
  onCancel: () => void;
}

export const MarkdownElementPickerOverlay: React.FC<MarkdownElementPickerOverlayProps> = ({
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
      return !!el.closest('auzaar-pro-root, tool-box-root, #auzaar-pro-app-root');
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
        const className = target.classList?.length
          ? `.${Array.from(target.classList).slice(0, 2).join('.')}`
          : '';
        const selector = `${tag}${id}${className}`;

        onPickElement(target.outerHTML, selector, tag);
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
      {/* Top instruction banner */}
      <div
        style={{
          position: 'fixed',
          top: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(15, 23, 42, 0.94)',
          border: '1px solid rgba(56, 189, 248, 0.4)',
          color: '#f8fafc',
          padding: '8px 18px',
          borderRadius: 24,
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6), 0 0 15px rgba(56, 189, 248, 0.25)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 13,
          fontWeight: 500,
          fontFamily: "'Inter', sans-serif",
          pointerEvents: 'auto',
          zIndex: 2147483647,
        }}
      >
        <WebpageMarkdownIcon size={16} stroke="#38bdf8" />
        <span>Click an element to convert to Markdown · Press <kbd style={{ background: 'rgba(255,255,255,0.15)', padding: '2px 6px', borderRadius: 4, fontSize: 11 }}>Esc</kbd> to cancel</span>
      </div>

      {/* Element bounding box highlight */}
      {hoverRect && (
        <div
          style={{
            position: 'fixed',
            left: hoverRect.left,
            top: hoverRect.top,
            width: hoverRect.width,
            height: hoverRect.height,
            border: '2px solid #38bdf8',
            background: 'rgba(56, 189, 248, 0.08)',
            boxShadow: '0 0 0 1px rgba(0, 0, 0, 0.3), inset 0 0 12px rgba(56, 189, 248, 0.15)',
            pointerEvents: 'none',
            borderRadius: 4,
            transition: 'all 0.05s ease-out',
            zIndex: 2147483646,
          }}
        >
          {/* Tag badge */}
          {hoveredEl && (
            <div
              style={{
                position: 'absolute',
                top: -24,
                left: 0,
                background: '#38bdf8',
                color: '#0f172a',
                fontSize: 10,
                fontWeight: 700,
                fontFamily: "'JetBrains Mono', monospace",
                padding: '2px 6px',
                borderRadius: '4px 4px 0 0',
                whiteSpace: 'nowrap',
              }}
            >
              &lt;{hoveredEl.tagName.toLowerCase()}&gt;
            </div>
          )}
        </div>
      )}
    </div>,
    getShadowRootMount() || document.body
  );
};
