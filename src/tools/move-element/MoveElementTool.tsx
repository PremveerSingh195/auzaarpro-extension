import React, { useState, useEffect, useCallback } from 'react';
import {
  Pin,
  PinOff,
  X,
  RotateCcw,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react';
import { MoveElementIcon } from './MoveElementIcon';
import { MoveElementOverlay } from './MoveElementOverlay';
import { MovedElement, SelectedElementInfo } from './types';
import {
  loadSavedMovedElements,
  saveMovedElementsToStorage,
  applyElementMove,
  restoreSingleElementMove,
  restoreAllElementMoves,
} from './moveElementEngine';

interface MoveElementToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const MoveElementTool: React.FC<MoveElementToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [selectedElement, setSelectedElement] = useState<SelectedElementInfo | null>(null);
  const [movedElements, setMovedElements] = useState<MovedElement[]>([]);
  const [stepSize, setStepSize] = useState<number>(5);

  // Load saved moved elements on mount and apply them to the page
  useEffect(() => {
    loadSavedMovedElements().then((saved) => {
      if (saved && saved.length > 0) {
        setMovedElements(saved);
        saved.forEach((m) => applyElementMove(m));
      }
    });
  }, []);

  // Save changes to storage whenever movedElements list updates
  const updateMovedList = (newList: MovedElement[]) => {
    setMovedElements(newList);
    saveMovedElementsToStorage(newList);
  };

  // When user selects an element on the page
  const handleSelectElement = useCallback((info: SelectedElementInfo) => {
    setSelectedElement(info);
  }, []);

  // Real-time update during drag or keyboard nudge
  const handleUpdatePosition = useCallback((x: number, y: number) => {
    setSelectedElement((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        currentX: x,
        currentY: y,
      };
    });
  }, []);

  // Finish dragging or nudging: commit to moved list
  const handleFinishMove = useCallback(
    (x: number, y: number) => {
      if (!selectedElement) return;

      const currentX = Math.round(x);
      const currentY = Math.round(y);

      const updatedInfo: SelectedElementInfo = {
        ...selectedElement,
        currentX,
        currentY,
      };
      setSelectedElement(updatedInfo);

      if (currentX !== 0 || currentY !== 0) {
        const el = selectedElement.element;
        const existingId = el.getAttribute('data-toolbox-move-id');
        const itemId =
          existingId ||
          `move_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

        el.setAttribute('data-toolbox-move-id', itemId);
        el.setAttribute('data-toolbox-move-x', String(currentX));
        el.setAttribute('data-toolbox-move-y', String(currentY));

        const item: MovedElement = {
          id: itemId,
          selector: selectedElement.selector,
          displaySelector: selectedElement.displaySelector,
          displayText: selectedElement.displayText,
          tagName: selectedElement.tagName,
          x: currentX,
          y: currentY,
          originalTransform: selectedElement.originalTransform,
          timestamp: Date.now(),
        };

        setMovedElements((prev) => {
          const filtered = prev.filter(
            (m) => m.id !== itemId && m.selector !== item.selector
          );
          const next = [item, ...filtered];
          saveMovedElementsToStorage(next);
          return next;
        });
      }
    },
    [selectedElement]
  );

  // Apply button action: explicitly confirm and persist, and close active element card
  const handleApplyCurrent = () => {
    if (!selectedElement) return;

    const x = Math.round(selectedElement.currentX);
    const y = Math.round(selectedElement.currentY);
    const el = selectedElement.element;

    if (x !== 0 || y !== 0) {
      const existingId = el.getAttribute('data-toolbox-move-id');
      const itemId =
        existingId ||
        `move_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      el.setAttribute('data-toolbox-move-id', itemId);
      el.setAttribute('data-toolbox-move-x', String(x));
      el.setAttribute('data-toolbox-move-y', String(y));

      const item: MovedElement = {
        id: itemId,
        selector: selectedElement.selector,
        displaySelector: selectedElement.displaySelector,
        displayText: selectedElement.displayText,
        tagName: selectedElement.tagName,
        x,
        y,
        originalTransform: selectedElement.originalTransform,
        timestamp: Date.now(),
      };

      // Ensure transform is applied to DOM
      applyElementMove(item);

      // Save to list & storage
      setMovedElements((prev) => {
        const filtered = prev.filter(
          (m) => m.id !== itemId && m.selector !== item.selector
        );
        const next = [item, ...filtered];
        saveMovedElementsToStorage(next);
        return next;
      });
    } else {
      // If x===0 and y===0, check if this element was previously in movedElements and restore
      const existingId = el.getAttribute('data-toolbox-move-id');
      const itemToRestore = movedElements.find(
        (m) => (existingId && m.id === existingId) || m.selector === selectedElement.selector
      );
      if (itemToRestore) {
        restoreSingleElementMove(itemToRestore);
        const filtered = movedElements.filter((m) => m.id !== itemToRestore.id);
        updateMovedList(filtered);
      }
    }

    // Dismiss active element card so it returns to clean Moved elements list
    setSelectedElement(null);
  };

  // Reset button action: restore element to original position & styles
  const handleResetCurrent = () => {
    if (!selectedElement) return;

    const el = selectedElement.element;
    const itemToRestore = movedElements.find(
      (m) => m.selector === selectedElement.selector || (el && el.getAttribute('data-toolbox-move-id') === m.id)
    );

    if (itemToRestore) {
      restoreSingleElementMove(itemToRestore);
      updateMovedList(movedElements.filter((m) => m.id !== itemToRestore.id));
    } else if (el) {
      // Direct cleanup
      const orig = el.getAttribute('data-toolbox-orig-transform');
      if (orig) el.style.transform = orig;
      else el.style.removeProperty('transform');

      const origDisp = el.getAttribute('data-toolbox-orig-display');
      if (origDisp) el.style.display = origDisp;
      else el.style.removeProperty('display');

      el.removeAttribute('data-toolbox-move-id');
      el.removeAttribute('data-toolbox-move-x');
      el.removeAttribute('data-toolbox-move-y');
      el.removeAttribute('data-toolbox-orig-transform');
      el.removeAttribute('data-toolbox-orig-display');
    }

    setSelectedElement((prev) => (prev ? { ...prev, currentX: 0, currentY: 0 } : null));
  };

  // Cancel action: restore back to initial state before current move session and deselect
  const handleCancelCurrent = () => {
    if (!selectedElement) return;
    const el = selectedElement.element;

    if (selectedElement.initialX !== 0 || selectedElement.initialY !== 0) {
      // Revert to initial offset
      if (el) {
        const orig = el.getAttribute('data-toolbox-orig-transform') || '';
        el.style.transform = `translate(${selectedElement.initialX}px, ${selectedElement.initialY}px) ${orig}`.trim();
        el.setAttribute('data-toolbox-move-x', String(selectedElement.initialX));
        el.setAttribute('data-toolbox-move-y', String(selectedElement.initialY));
      }
    } else {
      // Reset completely
      handleResetCurrent();
    }
    setSelectedElement(null);
  };

  // D-pad nudge helper for active element or specific moved element
  const handleNudge = (dx: number, dy: number, targetMoved?: MovedElement) => {
    if (targetMoved) {
      // Nudge from list item
      const newX = targetMoved.x + dx;
      const newY = targetMoved.y + dy;

      const updatedItem: MovedElement = {
        ...targetMoved,
        x: newX,
        y: newY,
      };

      applyElementMove(updatedItem);

      const nextList = movedElements.map((m) => (m.id === targetMoved.id ? updatedItem : m));
      updateMovedList(nextList);

      if (
        selectedElement &&
        (selectedElement.element.getAttribute('data-toolbox-move-id') === targetMoved.id ||
          selectedElement.selector === targetMoved.selector)
      ) {
        setSelectedElement((prev) => (prev ? { ...prev, currentX: newX, currentY: newY } : null));
      }
    } else if (selectedElement) {
      // Nudge actively selected element
      const newX = selectedElement.currentX + dx;
      const newY = selectedElement.currentY + dy;

      const el = selectedElement.element;
      if (el) {
        if (!el.hasAttribute('data-toolbox-orig-transform')) {
          el.setAttribute('data-toolbox-orig-transform', el.style.transform || '');
        }
        const orig = el.getAttribute('data-toolbox-orig-transform') || '';
        el.style.transform = `translate(${newX}px, ${newY}px) ${orig}`.trim();
        el.setAttribute('data-toolbox-move-x', String(newX));
        el.setAttribute('data-toolbox-move-y', String(newY));
      }

      handleUpdatePosition(newX, newY);
      handleFinishMove(newX, newY);
    }
  };

  // Restore single item from the list
  const handleRestoreItem = (item: MovedElement) => {
    restoreSingleElementMove(item);
    const filtered = movedElements.filter((m) => m.id !== item.id);
    updateMovedList(filtered);

    if (selectedElement && selectedElement.selector === item.selector) {
      setSelectedElement(null);
    }
  };

  // Restore all moved elements
  const handleRestoreAll = () => {
    restoreAllElementMoves(movedElements);
    updateMovedList([]);
    setSelectedElement(null);
  };

  // Focus / select an element from the list
  const handleSelectFromList = (item: MovedElement) => {
    try {
      const el =
        document.querySelector(`[data-toolbox-move-id="${item.id}"]`) ||
        document.querySelector(item.selector);

      if (el instanceof HTMLElement) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setSelectedElement({
          element: el,
          selector: item.selector,
          displaySelector: item.displaySelector,
          displayText: item.displayText,
          tagName: item.tagName,
          currentX: item.x,
          currentY: item.y,
          initialX: item.x,
          initialY: item.y,
          boundingRect: el.getBoundingClientRect(),
          originalTransform: item.originalTransform,
          isApplied: true,
        });
      }
    } catch {}
  };

  return (
    <>
      {/* Visual Overlay: Hover Highlight Box & Drag Tracking */}
      <MoveElementOverlay
        isActive={true}
        isPaused={isPaused}
        selectedElement={selectedElement}
        stepSize={stepSize}
        onSelectElement={handleSelectElement}
        onUpdateElementPosition={handleUpdatePosition}
        onFinishElementMove={handleFinishMove}
        onDeselect={() => setSelectedElement(null)}
      />

      {/* Floating Panel Container matching Screenshots 2 & 3 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          width: '100%',
          overflow: 'hidden',
          background: '#141518',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          color: '#f8fafc',
        }}
      >
        {/* ================= 1. HEADER (Title Bar) ================= */}
        <div
          data-panel-drag-handle="true"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 14px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            cursor: 'grab',
            userSelect: 'none',
            flexShrink: 0,
          }}
        >
          {/* Left: Icon + Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <MoveElementIcon size={18} stroke="#f59e0b" />
            <span style={{ fontSize: 14, fontWeight: 600, color: '#ffffff', letterSpacing: '-0.01em' }}>
              Move Element
            </span>
          </div>

          {/* Right: Pin + Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin panel' : 'Pin panel'}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: 'none',
                  background: isPinned ? 'rgba(245, 158, 11, 0.15)' : 'transparent',
                  color: isPinned ? '#f59e0b' : '#94a3b8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                onMouseLeave={(e) => (e.currentTarget.style.color = isPinned ? '#f59e0b' : '#94a3b8')}
              >
                {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
              </button>
            )}

            <button
              onClick={onClose}
              title="Close Move Element"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: 'none',
                background: 'transparent',
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ================= SCROLLABLE CONTENT BODY ================= */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* ================= 2. TOP STATUS CARD (Matching Screenshot 2 & 3) ================= */}
          <div
            style={{
              background: '#1c1d25',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 14,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexShrink: 0,
            }}
          >
            {/* Status Indicator Icon + Text */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: isPaused ? '#1e2029' : '#1c2230',
                  border: isPaused ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(59, 130, 246, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: isPaused ? '#64748b' : '#3b82f6',
                    boxShadow: isPaused ? 'none' : '0 0 10px #3b82f6',
                    transition: 'all 0.2s ease',
                    display: 'inline-block',
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: '#ffffff' }}>
                  {isPaused ? 'Paused' : 'Moving'}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    color: '#94a3b8',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isPaused ? 'Moving paused · click to resume' : 'Drag any element on the page to reposition it.'}
                </span>
              </div>
            </div>

            {/* Pause / Resume Button with χ² badge */}
            <button
              onClick={() => setIsPaused((prev) => !prev)}
              title={isPaused ? 'Resume moving' : 'Pause moving'}
              style={{
                background: '#23242c',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 9999,
                padding: '5px 12px',
                color: '#f1f5f9',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                flexShrink: 0,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#2c2e38';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#23242c';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              }}
            >
              <span style={{ fontStyle: 'italic', opacity: 0.8, fontSize: 11 }}>χ²</span>
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>

          {/* ================= 3. ACTIVE SELECTED ELEMENT CARD (If element is selected) ================= */}
          {selectedElement && (
            <div
              style={{
                background: '#1a1b24',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: 14,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                boxShadow: '0 4px 18px rgba(0, 0, 0, 0.3)',
              }}
            >
              {/* Selected Card Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f59e0b' }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#f59e0b' }}>
                    Active Element
                  </span>
                </div>

                {/* Step Size Selector (1px, 5px, 10px, 25px) */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11, color: '#94a3b8' }}>Step:</span>
                  {[1, 5, 10, 25].map((step) => (
                    <button
                      key={step}
                      onClick={() => setStepSize(step)}
                      style={{
                        background: stepSize === step ? '#f59e0b' : '#23242c',
                        color: stepSize === step ? '#000000' : '#cbd5e1',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        borderRadius: 4,
                        padding: '1px 5px',
                        fontSize: 10,
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.12s ease',
                      }}
                    >
                      {step}px
                    </button>
                  ))}
                </div>
              </div>

              {/* Element Info Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#ffffff',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {selectedElement.displayText}
                  </span>
                  <span style={{ fontSize: 11.5, color: '#94a3b8', fontFamily: 'monospace' }}>
                    {selectedElement.tagName}
                  </span>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginTop: 4,
                      fontSize: 12,
                      fontFamily: "'JetBrains Mono', monospace",
                    }}
                  >
                    <span style={{ color: '#94a3b8' }}>x</span>
                    <span style={{ color: '#f8fafc', fontWeight: 600 }}>{Math.round(selectedElement.currentX)}</span>
                    <span style={{ color: '#94a3b8', marginLeft: 4 }}>y</span>
                    <span style={{ color: '#f8fafc', fontWeight: 600 }}>{Math.round(selectedElement.currentY)}</span>
                  </div>
                </div>

                {/* D-Pad Controls for Selected Element */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 24px)',
                    gridTemplateRows: 'repeat(3, 24px)',
                    gap: 3,
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <div />
                  <button
                    onClick={() => handleNudge(0, -stepSize)}
                    title={`Nudge Up ${stepSize}px`}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: '#23242c',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#cbd5e1',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                    }}
                  >
                    <ChevronUp size={14} />
                  </button>
                  <div />

                  <button
                    onClick={() => handleNudge(-stepSize, 0)}
                    title={`Nudge Left ${stepSize}px`}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: '#23242c',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#cbd5e1',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                    }}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <div />
                  <button
                    onClick={() => handleNudge(stepSize, 0)}
                    title={`Nudge Right ${stepSize}px`}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: '#23242c',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#cbd5e1',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                    }}
                  >
                    <ChevronRight size={14} />
                  </button>

                  <div />
                  <button
                    onClick={() => handleNudge(0, stepSize)}
                    title={`Nudge Down ${stepSize}px`}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 6,
                      background: '#23242c',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#cbd5e1',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 0,
                    }}
                  >
                    <ChevronDown size={14} />
                  </button>
                  <div />
                </div>
              </div>

              {/* Requirement 8: Apply, Reset, Cancel action buttons */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  paddingTop: 8,
                  borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleApplyCurrent();
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  title="Apply and keep position for this site"
                  style={{
                    flex: 1,
                    background: '#f59e0b',
                    border: 'none',
                    borderRadius: 8,
                    padding: '7px 10px',
                    color: '#000000',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#fbbf24')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#f59e0b')}
                >
                  <Check size={13} strokeWidth={2.5} />
                  <span>Apply</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleResetCurrent();
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  title="Restore original position and styles"
                  style={{
                    background: '#23242c',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 8,
                    padding: '7px 12px',
                    color: '#cbd5e1',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 5,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#2c2e38')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#23242c')}
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleCancelCurrent();
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  title="Cancel changes and exit element"
                  style={{
                    background: '#23242c',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 8,
                    padding: '7px 12px',
                    color: '#94a3b8',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                >
                  <span>Cancel</span>
                </button>
              </div>
            </div>
          )}

          {/* ================= 4. EMPTY STATE (Matching Screenshot 2) ================= */}
          {movedElements.length === 0 && !selectedElement && (
            <div
              style={{
                background: '#1c1d25',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 14,
                padding: '40px 20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 14,
                minHeight: 180,
              }}
            >
              <MoveElementIcon size={32} stroke="#64748b" strokeWidth={1.8} />
              <span
                style={{
                  fontSize: 14.5,
                  fontWeight: 600,
                  color: '#ffffff',
                  letterSpacing: '-0.01em',
                }}
              >
                Nothing moved yet
              </span>
            </div>
          )}

          {/* ================= 5. MOVED ELEMENTS LIST (Matching Screenshot 3) ================= */}
          {movedElements.length > 0 && (
            <div
              style={{
                background: '#1c1d25',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 14,
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              {/* Section Header: Title + Count + Restore all */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#ffffff' }}>
                    Moved elements
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>
                    {movedElements.length} moved
                  </div>
                </div>

                {/* Restore all Button */}
                <button
                  onClick={handleRestoreAll}
                  title="Restore all elements to original positions"
                  style={{
                    background: '#23242c',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 9999,
                    padding: '5px 12px',
                    color: '#f1f5f9',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#2c2e38';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#23242c';
                    e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Restore all</span>
                </button>
              </div>

              {/* Items List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {movedElements.map((item) => {
                  const isSelected = selectedElement?.selector === item.selector;

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectFromList(item)}
                      style={{
                        background: isSelected ? '#222530' : '#191a22',
                        border: isSelected
                          ? '1px solid rgba(245, 158, 11, 0.45)'
                          : '1px solid rgba(255, 255, 255, 0.06)',
                        borderRadius: 12,
                        padding: '12px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = '#1e2029';
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = '#191a22';
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)';
                        }
                      }}
                    >
                      {/* Left: Icon */}
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: '#23242c',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <MoveElementIcon size={16} stroke="#cbd5e1" />
                      </div>

                      {/* Middle: Details (Title, Tag, Coordinates) */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: '#ffffff',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.displayText}
                        </span>

                        <span
                          style={{
                            fontSize: 11.5,
                            color: '#94a3b8',
                            fontFamily: 'monospace',
                            marginTop: 1,
                          }}
                        >
                          {item.tagName}
                        </span>

                        {/* Coordinates matching Screenshot 3: x -405   y -59 */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            marginTop: 4,
                            fontSize: 12,
                            fontFamily: "'JetBrains Mono', -apple-system, monospace",
                          }}
                        >
                          <span style={{ color: '#94a3b8' }}>x</span>
                          <span style={{ color: '#ffffff', fontWeight: 500 }}>{item.x}</span>
                          <span style={{ color: '#94a3b8', marginLeft: 4 }}>y</span>
                          <span style={{ color: '#ffffff', fontWeight: 500 }}>{item.y}</span>
                        </div>
                      </div>

                      {/* Right: D-Pad Nudge Buttons + Individual Restore */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          flexShrink: 0,
                        }}
                        onClick={(e) => e.stopPropagation()} // Prevent selecting row when clicking nudge
                      >
                        {/* 4-way D-Pad */}
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3, 20px)',
                            gridTemplateRows: 'repeat(3, 20px)',
                            gap: 2,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <div />
                          <button
                            onClick={() => handleNudge(0, -stepSize, item)}
                            title={`Nudge Up ${stepSize}px`}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              background: '#23242c',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              color: '#cbd5e1',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 0,
                            }}
                          >
                            <ChevronUp size={12} />
                          </button>
                          <div />

                          <button
                            onClick={() => handleNudge(-stepSize, 0, item)}
                            title={`Nudge Left ${stepSize}px`}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              background: '#23242c',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              color: '#cbd5e1',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 0,
                            }}
                          >
                            <ChevronLeft size={12} />
                          </button>
                          <div />
                          <button
                            onClick={() => handleNudge(stepSize, 0, item)}
                            title={`Nudge Right ${stepSize}px`}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              background: '#23242c',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              color: '#cbd5e1',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 0,
                            }}
                          >
                            <ChevronRight size={12} />
                          </button>

                          <div />
                          <button
                            onClick={() => handleNudge(0, stepSize, item)}
                            title={`Nudge Down ${stepSize}px`}
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              background: '#23242c',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              color: '#cbd5e1',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 0,
                            }}
                          >
                            <ChevronDown size={12} />
                          </button>
                          <div />
                        </div>

                        {/* Individual Restore Button */}
                        <button
                          onClick={() => handleRestoreItem(item)}
                          title="Restore this element"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            background: '#23242c',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            color: '#94a3b8',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.color = '#ffffff';
                            e.currentTarget.style.background = '#323542';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.color = '#94a3b8';
                            e.currentTarget.style.background = '#23242c';
                          }}
                        >
                          <RotateCcw size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};
