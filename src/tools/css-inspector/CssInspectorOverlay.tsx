import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';

interface CssInspectorOverlayProps {
  isActive: boolean;
  isPicking: boolean;
  selectedElement: Element | null;
  onSelectElement: (el: Element) => void;
  onCancelPick?: () => void;
}

export const CssInspectorOverlay: React.FC<CssInspectorOverlayProps> = ({
  isActive,
  isPicking,
  selectedElement,
  onSelectElement,
  onCancelPick,
}) => {
  const [hoveredEl, setHoveredEl] = useState<Element | null>(null);
  const [hoverRect, setHoverRect] = useState<DOMRect | null>(null);
  const [selectedRect, setSelectedRect] = useState<DOMRect | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const lastThrottleRef = useRef<number>(0);
  const hoveredElRef = useRef<Element | null>(null);

  useEffect(() => {
    hoveredElRef.current = hoveredEl;
  }, [hoveredEl]);

  // Update selected element rect on scroll/resize
  useEffect(() => {
    if (!selectedElement) {
      setSelectedRect(null);
      return;
    }

    const updateRect = () => {
      try {
        setSelectedRect(selectedElement.getBoundingClientRect());
      } catch {
        setSelectedRect(null);
      }
    };

    updateRect();
    window.addEventListener('scroll', updateRect, { passive: true });
    window.addEventListener('resize', updateRect, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateRect);
      window.removeEventListener('resize', updateRect);
    };
  }, [selectedElement]);

  // Handle keyboard traversal: ArrowUp (parent) / ArrowDown (child)
  useEffect(() => {
    if (!isActive || !selectedElement) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input, textarea, or contentEditable
      const activeEl = document.activeElement;
      if (
        activeEl?.tagName === 'INPUT' ||
        activeEl?.tagName === 'TEXTAREA' ||
        activeEl?.tagName === 'SELECT' ||
        activeEl?.getAttribute('contenteditable') === 'true'
      ) {
        return;
      }

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        const parent = selectedElement.parentElement;
        if (parent && parent !== document.documentElement && !parent.closest('tool-box-root, auzaar-pro-root')) {
          onSelectElement(parent);
        }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const firstChild = selectedElement.firstElementChild;
        if (firstChild && !firstChild.closest('tool-box-root, auzaar-pro-root')) {
          onSelectElement(firstChild);
        }
      } else if (e.key === 'Escape') {
        onCancelPick?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, selectedElement, onSelectElement, onCancelPick]);

  // Handle hover and click inspection
  useEffect(() => {
    if (!isActive || !isPicking) {
      setHoveredEl(null);
      setHoverRect(null);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as Element | null;

      // Ignore Auzaar Pro's internal UI elements
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) {
        setHoveredEl(null);
        setHoverRect(null);
        return;
      }

      const now = performance.now();
      if (now - lastThrottleRef.current < 25) return;
      lastThrottleRef.current = now;

      setMousePos({ x: e.clientX, y: e.clientY });

      try {
        setHoveredEl(target);
        setHoverRect(target.getBoundingClientRect());
      } catch (err) {
        console.warn('[Auzaar Pro] Hover error:', err);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;

      // Ignore clicks inside Auzaar Pro toolbar / mount
      if (target?.closest('tool-box-root, auzaar-pro-root')) {
        return;
      }

      const current = hoveredElRef.current;
      if (current) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onSelectElement(current);
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true, capture: true });
    window.addEventListener('click', handleClick, { capture: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove, { capture: true });
      window.removeEventListener('click', handleClick, { capture: true });
    };
  }, [isActive, isPicking, onSelectElement]);

  if (!isActive) return null;

  const mount = getShadowRootMount();

  const getElementLabel = (el: Element) => {
    const tag = el.tagName.toLowerCase();
    const cls = el.classList.length > 0 ? '.' + el.classList[0] : '';
    const id = el.id ? '#' + el.id : '';
    const rect = el.getBoundingClientRect();
    return `${tag}${id || cls} · ${Math.round(rect.width)} × ${Math.round(rect.height)}`;
  };

  const overlayContent = (
    <div style={{ pointerEvents: 'none' }}>
      {/* Selected Element Persistent Highlight Box */}
      {selectedRect && selectedElement && (
        <div
          style={{
            position: 'fixed',
            left: selectedRect.left,
            top: selectedRect.top,
            width: selectedRect.width,
            height: selectedRect.height,
            border: '2px solid #38bdf8',
            backgroundColor: 'rgba(56, 189, 248, 0.1)',
            borderRadius: 4,
            boxShadow: '0 0 16px rgba(56, 189, 248, 0.4), inset 0 0 10px rgba(56, 189, 248, 0.1)',
            pointerEvents: 'none',
            zIndex: 2147483640,
            transition: 'all 0.08s ease-out',
          }}
        >
          {/* Label Tag on Top Left */}
          <div
            style={{
              position: 'absolute',
              top: selectedRect.top < 30 ? 4 : -26,
              left: 0,
              background: '#0284c7',
              color: '#ffffff',
              padding: '2px 8px',
              borderRadius: 4,
              fontSize: 11,
              fontFamily: "'Inter', monospace, sans-serif",
              fontWeight: 600,
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 6px rgba(0,0,0,0.5)',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span style={{ color: '#bae6fd' }}>{selectedElement.tagName.toLowerCase()}</span>
            <span style={{ opacity: 0.8 }}>
              {Math.round(selectedRect.width)} × {Math.round(selectedRect.height)}
            </span>
          </div>
        </div>
      )}

      {/* Hover Inspecting Glow Box */}
      {isPicking && hoverRect && hoveredEl && hoveredEl !== selectedElement && (
        <div
          style={{
            position: 'fixed',
            left: hoverRect.left,
            top: hoverRect.top,
            width: hoverRect.width,
            height: hoverRect.height,
            border: '2px solid #a78bfa',
            backgroundColor: 'rgba(167, 139, 250, 0.14)',
            borderRadius: 4,
            boxShadow: '0 0 20px rgba(167, 139, 250, 0.5), inset 0 0 12px rgba(167, 139, 250, 0.12)',
            pointerEvents: 'none',
            zIndex: 2147483641,
            transition: 'all 0.05s ease-out',
          }}
        />
      )}

      {/* Floating Cursor Pill during picking */}
      {isPicking && hoveredEl && hoverRect && mousePos && hoveredEl !== selectedElement && (
        <div
          style={{
            position: 'fixed',
            left: Math.min(window.innerWidth - 240, Math.max(16, mousePos.x + 14)),
            top: Math.max(70, Math.min(window.innerHeight - 50, mousePos.y - 36)),
            background: 'linear-gradient(135deg, #7c3aed, #6d28d9)',
            color: '#ffffff',
            padding: '5px 12px',
            borderRadius: 9999,
            fontSize: 12,
            fontFamily: "'Inter', sans-serif",
            fontWeight: 600,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6), 0 0 12px rgba(167, 139, 250, 0.4)',
            pointerEvents: 'none',
            zIndex: 2147483642,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span>{getElementLabel(hoveredEl)}</span>
        </div>
      )}
    </div>
  );

  return mount ? createPortal(overlayContent, mount) : null;
};
