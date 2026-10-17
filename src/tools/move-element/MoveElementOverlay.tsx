import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import {
  generateElementSelector,
  generateDisplaySelector,
  getElementDisplayText,
  stripToolboxTranslate,
} from './moveElementEngine';
import { SelectedElementInfo } from './types';
import { MoveElementIcon } from './MoveElementIcon';

interface MoveElementOverlayProps {
  isActive: boolean;
  isPaused: boolean;
  selectedElement: SelectedElementInfo | null;
  stepSize?: number;
  onSelectElement: (info: SelectedElementInfo) => void;
  onUpdateElementPosition: (x: number, y: number) => void;
  onFinishElementMove: (x: number, y: number) => void;
  onDeselect: () => void;
}

export const MoveElementOverlay: React.FC<MoveElementOverlayProps> = ({
  isActive,
  isPaused,
  selectedElement,
  stepSize = 1,
  onSelectElement,
  onUpdateElementPosition,
  onFinishElementMove,
  onDeselect,
}) => {
  const [hoveredEl, setHoveredEl] = useState<HTMLElement | null>(null);
  const [hoverRect, setHoverRect] = useState<DOMRect | null>(null);
  const [selectedRect, setSelectedRect] = useState<DOMRect | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{
    startX: number;
    startY: number;
    initialX: number;
    initialY: number;
    currentX: number;
    currentY: number;
    hasMoved: boolean;
  }>({
    startX: 0,
    startY: 0,
    initialX: 0,
    initialY: 0,
    currentX: 0,
    currentY: 0,
    hasMoved: false,
  });

  const hoveredElRef = useRef<HTMLElement | null>(null);
  const selectedElementRef = useRef<SelectedElementInfo | null>(null);

  useEffect(() => {
    hoveredElRef.current = hoveredEl;
  }, [hoveredEl]);

  useEffect(() => {
    selectedElementRef.current = selectedElement;
  }, [selectedElement]);

  // Update selected element rect continuously during transforms/scroll/resize
  const updateSelectedRect = useCallback(() => {
    if (selectedElementRef.current?.element) {
      try {
        setSelectedRect(selectedElementRef.current.element.getBoundingClientRect());
      } catch {
        setSelectedRect(null);
      }
    } else {
      setSelectedRect(null);
    }
  }, []);

  useEffect(() => {
    updateSelectedRect();
    window.addEventListener('scroll', updateSelectedRect, { passive: true });
    window.addEventListener('resize', updateSelectedRect, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateSelectedRect);
      window.removeEventListener('resize', updateSelectedRect);
    };
  }, [selectedElement, updateSelectedRect]);

  // Helper to check if element or event is inside extension UI
  const isExtensionElement = (el: Element | null): boolean => {
    if (!el) return true;
    if (el.closest('tool-box-root, auzaar-pro-root, #tool-box-app-root, #auzaar-pro-app-root, #tool-box-mount, #auzaar-pro-mount')) return true;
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
              tag === 'tool-box-root' ||
              tag === 'auzaar-pro-root' ||
              item.id === 'tool-box-mount' ||
              item.id === 'auzaar-pro-mount' ||
              item.id === 'tool-box-app-root' ||
              item.id === 'auzaar-pro-app-root'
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

  // Hover detection
  useEffect(() => {
    if (!isActive || isPaused) {
      setHoveredEl(null);
      setHoverRect(null);
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (isDraggingRef.current) return;
      if (isExtensionEvent(e)) {
        setHoveredEl(null);
        setHoverRect(null);
        return;
      }

      const target = e.target as HTMLElement | null;
      if (!target || isExtensionElement(target) || target === document.documentElement || target === document.body) {
        setHoveredEl(null);
        setHoverRect(null);
        return;
      }

      // If hovering over currently selected element, don't show separate hover outline
      if (selectedElementRef.current && target === selectedElementRef.current.element) {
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

    window.addEventListener('mousemove', handleMouseMove, { passive: true, capture: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove, { capture: true });
    };
  }, [isActive, isPaused]);

  // Selection & Drag handling
  useEffect(() => {
    if (!isActive || isPaused) return;

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return; // Only primary button
      if (isExtensionEvent(e)) return;

      const target = e.target as HTMLElement | null;
      if (!target || isExtensionElement(target)) return;

      const currentSelected = selectedElementRef.current;
      let elToSelect: HTMLElement | null = null;

      // Check if target is inside an already moved element
      const movedParent = target.closest('[data-toolbox-move-id]') as HTMLElement | null;
      if (movedParent) {
        elToSelect = movedParent;
      } else if (currentSelected && (target === currentSelected.element || currentSelected.element.contains(target))) {
        elToSelect = currentSelected.element;
      } else {
        elToSelect = hoveredElRef.current || target;
      }

      if (!elToSelect || elToSelect === document.documentElement || elToSelect === document.body) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      // Read current offsets from data attributes or 0
      const currentXAttr = elToSelect.getAttribute('data-toolbox-move-x');
      const currentYAttr = elToSelect.getAttribute('data-toolbox-move-y');
      const initialX = currentXAttr ? parseInt(currentXAttr, 10) : 0;
      const initialY = currentYAttr ? parseInt(currentYAttr, 10) : 0;

      // Extract details if not already selected
      if (!currentSelected || currentSelected.element !== elToSelect) {
        const selector = generateElementSelector(elToSelect);
        const displaySelector = generateDisplaySelector(elToSelect);
        const displayText = getElementDisplayText(elToSelect);
        const origTransform = elToSelect.getAttribute('data-toolbox-orig-transform') || elToSelect.style.transform || '';

        const info: SelectedElementInfo = {
          element: elToSelect,
          selector,
          displaySelector,
          displayText,
          tagName: elToSelect.tagName.toLowerCase(),
          currentX: initialX,
          currentY: initialY,
          initialX,
          initialY,
          boundingRect: elToSelect.getBoundingClientRect(),
          originalTransform: origTransform,
          isApplied: !!currentXAttr,
        };

        onSelectElement(info);
      }

      // Initialize drag session
      dragStartRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        initialX,
        initialY,
        currentX: initialX,
        currentY: initialY,
        hasMoved: false,
      };

      isDraggingRef.current = true;
      setIsDragging(true);

      const handleGlobalMouseMove = (moveEvent: MouseEvent) => {
        if (!isDraggingRef.current) return;

        moveEvent.preventDefault();
        moveEvent.stopPropagation();

        const dx = moveEvent.clientX - dragStartRef.current.startX;
        const dy = moveEvent.clientY - dragStartRef.current.startY;

        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
          dragStartRef.current.hasMoved = true;
        }

        const newX = Math.round(dragStartRef.current.initialX + dx);
        const newY = Math.round(dragStartRef.current.initialY + dy);

        dragStartRef.current.currentX = newX;
        dragStartRef.current.currentY = newY;

        // Apply immediately to DOM for smooth dragging
        if (elToSelect) {
          if (!elToSelect.hasAttribute('data-toolbox-orig-transform')) {
            elToSelect.setAttribute('data-toolbox-orig-transform', elToSelect.style.transform || '');
          }
          if (!elToSelect.hasAttribute('data-toolbox-orig-display')) {
            elToSelect.setAttribute('data-toolbox-orig-display', elToSelect.style.display || '');
          }

          try {
            const comp = window.getComputedStyle(elToSelect);
            if (comp.display === 'inline') {
              elToSelect.style.display = 'inline-block';
            }
          } catch {}

          const orig = elToSelect.getAttribute('data-toolbox-orig-transform') || '';
          const cleanBase = stripToolboxTranslate(orig);
          const tr = `translate(${newX}px, ${newY}px)`;
          elToSelect.style.transform = cleanBase ? `${tr} ${cleanBase}` : tr;

          elToSelect.setAttribute('data-toolbox-move-x', String(newX));
          elToSelect.setAttribute('data-toolbox-move-y', String(newY));

          try {
            setSelectedRect(elToSelect.getBoundingClientRect());
          } catch {}
        }

        onUpdateElementPosition(newX, newY);
      };

      const handleGlobalMouseUp = (upEvent: MouseEvent) => {
        window.removeEventListener('mousemove', handleGlobalMouseMove, { capture: true });
        window.removeEventListener('mouseup', handleGlobalMouseUp, { capture: true });

        if (!isDraggingRef.current) return;
        isDraggingRef.current = false;
        setIsDragging(false);

        upEvent.preventDefault();
        upEvent.stopPropagation();

        const finalX = dragStartRef.current.currentX;
        const finalY = dragStartRef.current.currentY;

        onFinishElementMove(finalX, finalY);
        updateSelectedRect();
      };

      window.addEventListener('mousemove', handleGlobalMouseMove, { capture: true });
      window.addEventListener('mouseup', handleGlobalMouseUp, { capture: true });
    };

    const handlePreventClick = (e: MouseEvent) => {
      if (isExtensionEvent(e)) return;
      const target = e.target as HTMLElement | null;
      if (!target || isExtensionElement(target)) return;

      // Prevent link clicks or button triggers while tool is active on page
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    window.addEventListener('mousedown', handleMouseDown, { capture: true });
    window.addEventListener('click', handlePreventClick, { capture: true });

    return () => {
      window.removeEventListener('mousedown', handleMouseDown, { capture: true });
      window.removeEventListener('click', handlePreventClick, { capture: true });
    };
  }, [isActive, isPaused, onSelectElement, onUpdateElementPosition, onFinishElementMove, updateSelectedRect]);

  // Keyboard controls: Arrow keys to nudge, Escape to deselect
  useEffect(() => {
    if (!isActive || isPaused || !selectedElement) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input/textarea inside the extension
      const target = e.target as HTMLElement | null;
      if (target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onDeselect();
        return;
      }

      let dx = 0;
      let dy = 0;

      let currentStep = stepSize;
      if (e.shiftKey) currentStep = Math.max(10, stepSize * 5);
      else if (e.altKey) currentStep = Math.max(5, stepSize * 2);

      if (e.key === 'ArrowUp') {
        dy = -currentStep;
      } else if (e.key === 'ArrowDown') {
        dy = currentStep;
      } else if (e.key === 'ArrowLeft') {
        dx = -currentStep;
      } else if (e.key === 'ArrowRight') {
        dx = currentStep;
      } else {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      const el = selectedElement.element;
      if (!el) return;

      const newX = Math.round(selectedElement.currentX + dx);
      const newY = Math.round(selectedElement.currentY + dy);

      // Apply to DOM
      if (!el.hasAttribute('data-toolbox-orig-transform')) {
        el.setAttribute('data-toolbox-orig-transform', el.style.transform || '');
      }
      if (!el.hasAttribute('data-toolbox-orig-display')) {
        el.setAttribute('data-toolbox-orig-display', el.style.display || '');
      }

      try {
        const comp = window.getComputedStyle(el);
        if (comp.display === 'inline') {
          el.style.display = 'inline-block';
        }
      } catch {}

      const orig = el.getAttribute('data-toolbox-orig-transform') || '';
      const cleanBase = stripToolboxTranslate(orig);
      const tr = `translate(${newX}px, ${newY}px)`;
      el.style.transform = cleanBase ? `${tr} ${cleanBase}` : tr;

      el.setAttribute('data-toolbox-move-x', String(newX));
      el.setAttribute('data-toolbox-move-y', String(newY));

      onUpdateElementPosition(newX, newY);
      onFinishElementMove(newX, newY);
      updateSelectedRect();
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [isActive, isPaused, selectedElement, stepSize, onDeselect, onUpdateElementPosition, onFinishElementMove, updateSelectedRect]);

  if (!isActive) return null;

  const mount = getShadowRootMount();

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 2147483643,
      }}
    >
      {/* 1. Hover Highlight Box */}
      {hoverRect && !isPaused && !isDragging && (
        <div
          style={{
            position: 'fixed',
            left: hoverRect.left,
            top: hoverRect.top,
            width: hoverRect.width,
            height: hoverRect.height,
            border: '2px dashed #f59e0b',
            background: 'rgba(245, 158, 11, 0.08)',
            borderRadius: 4,
            boxShadow: '0 0 14px rgba(245, 158, 11, 0.35)',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            transition: 'all 0.05s ease-out',
          }}
        >
          {/* Floating Pill Badge */}
          <div
            style={{
              position: 'absolute',
              top: hoverRect.top < 28 ? 'auto' : -26,
              bottom: hoverRect.top < 28 ? -26 : 'auto',
              left: 0,
              background: '#191a22',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              borderRadius: 6,
              padding: '2px 8px',
              color: '#f8fafc',
              fontSize: 11,
              fontWeight: 600,
              fontFamily: "'JetBrains Mono', monospace",
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
            }}
          >
            <MoveElementIcon size={12} stroke="#f59e0b" />
            <span style={{ color: '#f59e0b', textTransform: 'uppercase', fontSize: 10 }}>
              {hoveredEl?.tagName.toLowerCase()}
            </span>
            <span>
              {Math.round(hoverRect.width)} × {Math.round(hoverRect.height)}
            </span>
          </div>
        </div>
      )}

      {/* 2. Selected Element Box & Drag Coordinates Overlay */}
      {selectedRect && (
        <div
          style={{
            position: 'fixed',
            left: selectedRect.left,
            top: selectedRect.top,
            width: selectedRect.width,
            height: selectedRect.height,
            border: isDragging ? '2px solid #fbbf24' : '2px solid #f59e0b',
            background: isDragging ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.05)',
            borderRadius: 4,
            boxShadow: isDragging
              ? '0 0 20px rgba(245, 158, 11, 0.6), inset 0 0 10px rgba(245, 158, 11, 0.2)'
              : '0 0 16px rgba(245, 158, 11, 0.45)',
            boxSizing: 'border-box',
            pointerEvents: 'none',
          }}
        >
          {/* Corner anchor pips */}
          <span style={{ position: 'absolute', top: -4, left: -4, width: 8, height: 8, background: '#f59e0b', borderRadius: '50%' }} />
          <span style={{ position: 'absolute', top: -4, right: -4, width: 8, height: 8, background: '#f59e0b', borderRadius: '50%' }} />
          <span style={{ position: 'absolute', bottom: -4, left: -4, width: 8, height: 8, background: '#f59e0b', borderRadius: '50%' }} />
          <span style={{ position: 'absolute', bottom: -4, right: -4, width: 8, height: 8, background: '#f59e0b', borderRadius: '50%' }} />

          {/* Floating Pill Badge showing active Coordinates */}
          <div
            style={{
              position: 'absolute',
              top: selectedRect.top < 30 ? 'auto' : -28,
              bottom: selectedRect.top < 30 ? -28 : 'auto',
              left: 0,
              background: '#14151d',
              border: '1px solid rgba(245, 158, 11, 0.6)',
              borderRadius: 6,
              padding: '3px 9px',
              color: '#ffffff',
              fontSize: 11,
              fontWeight: 600,
              fontFamily: "'JetBrains Mono', -apple-system, monospace",
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.7)',
            }}
          >
            <MoveElementIcon size={13} stroke="#f59e0b" />
            <span style={{ color: '#94a3b8', fontSize: 10 }}>X</span>
            <span style={{ color: selectedElement?.currentX ? '#fbbf24' : '#e2e8f0' }}>
              {selectedElement ? Math.round(selectedElement.currentX) : 0}px
            </span>
            <span style={{ color: '#94a3b8', fontSize: 10 }}>Y</span>
            <span style={{ color: selectedElement?.currentY ? '#fbbf24' : '#e2e8f0' }}>
              {selectedElement ? Math.round(selectedElement.currentY) : 0}px
            </span>
            {isDragging && (
              <span
                style={{
                  background: '#f59e0b',
                  color: '#000000',
                  padding: '1px 5px',
                  borderRadius: 3,
                  fontSize: 9,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                }}
              >
                Dragging
              </span>
            )}
          </div>
        </div>
      )}
    </div>,
    mount
  );
};
