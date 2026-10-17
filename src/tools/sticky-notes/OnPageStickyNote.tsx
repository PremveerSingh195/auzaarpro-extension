import React, { useState, useRef, useEffect } from 'react';
import { X } from 'lucide-react';
import { StickyNote, StickyColor, STICKY_COLORS, COLOR_ORDER } from './types';

interface OnPageStickyNoteProps {
  note: StickyNote;
  onUpdateText: (id: string, text: string) => void;
  onUpdateColor: (id: string, color: StickyColor) => void;
  onUpdatePosition: (id: string, x: number, y: number) => void;
  onUpdateSize: (id: string, width: number, height: number) => void;
  onDelete: (id: string) => void;
}

export const OnPageStickyNote: React.FC<OnPageStickyNoteProps> = ({
  note,
  onUpdateText,
  onUpdateColor,
  onUpdatePosition,
  onUpdateSize,
  onDelete,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);

  const dragStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number }>({
    startX: 0,
    startY: 0,
    origX: note.x,
    origY: note.y,
  });

  const resizeStartRef = useRef<{ startX: number; startY: number; origW: number; origH: number }>({
    startX: 0,
    startY: 0,
    origW: note.width,
    origH: note.height,
  });

  const colorConfig = STICKY_COLORS[note.color] || STICKY_COLORS.yellow;

  // Handle Dragging
  const handleDragMouseDown = (e: React.MouseEvent) => {
    // Only drag from header bar, not color dots or close button
    if ((e.target as HTMLElement).closest('button, input, textarea')) return;

    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: note.x,
      origY: note.y,
    };
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - dragStartRef.current.startX;
      const deltaY = e.clientY - dragStartRef.current.startY;
      const newX = Math.max(10, dragStartRef.current.origX + deltaX);
      const newY = Math.max(10, dragStartRef.current.origY + deltaY);
      onUpdatePosition(note.id, newX, newY);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, note.id, onUpdatePosition]);

  // Handle Resizing
  const handleResizeMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    resizeStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: note.width,
      origH: note.height,
    };
  };

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - resizeStartRef.current.startX;
      const deltaY = e.clientY - resizeStartRef.current.startY;
      const newW = Math.max(180, resizeStartRef.current.origW + deltaX);
      const newH = Math.max(130, resizeStartRef.current.origH + deltaY);
      onUpdateSize(note.id, newW, newH);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, note.id, onUpdateSize]);

  return (
    <div
      id={`sticky-note-box-${note.id}`}
      style={{
        position: 'fixed',
        left: note.x,
        top: note.y,
        width: note.width,
        height: note.height,
        background: colorConfig.bg,
        border: `1px solid ${colorConfig.border}`,
        borderRadius: 14,
        boxShadow: isDragging
          ? '0 18px 40px rgba(0, 0, 0, 0.22), 0 0 0 1px rgba(0,0,0,0.06)'
          : '0 10px 25px rgba(0, 0, 0, 0.14), 0 0 0 1px rgba(0,0,0,0.05)',
        zIndex: isDragging ? 2147483640 : 2147483630,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxSizing: 'border-box',
        transition: isDragging ? 'none' : 'box-shadow 0.15s ease',
        userSelect: isDragging ? 'none' : 'auto',
      }}
    >
      {/* ================= NOTE HEADER (Draggable + Color Swatches + Close) ================= */}
      <div
        onMouseDown={handleDragMouseDown}
        style={{
          height: 32,
          padding: '0 10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: isDragging ? 'grabbing' : 'grab',
          flexShrink: 0,
          borderBottom: '1px solid rgba(0, 0, 0, 0.05)',
        }}
      >
        {/* 6 Color selection dots on left matching Screenshot 3 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {COLOR_ORDER.map((c) => {
            const isSelected = note.color === c;
            const cfg = STICKY_COLORS[c];
            return (
              <button
                key={c}
                type="button"
                onClick={() => onUpdateColor(note.id, c)}
                title={cfg.name}
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: cfg.swatch,
                  border: isSelected ? `2px solid ${cfg.border}` : '1px solid rgba(0, 0, 0, 0.2)',
                  cursor: 'pointer',
                  padding: 0,
                  boxSizing: 'border-box',
                  transform: isSelected ? 'scale(1.2)' : 'scale(1)',
                  transition: 'all 0.12s ease',
                }}
              />
            );
          })}
        </div>

        {/* Close Button on top right */}
        <button
          type="button"
          onClick={() => onDelete(note.id)}
          title="Delete note"
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: 'rgba(0, 0, 0, 0.06)',
            border: 'none',
            color: '#64748b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            padding: 0,
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#ef4444';
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#64748b';
            e.currentTarget.style.background = 'rgba(0, 0, 0, 0.06)';
          }}
        >
          <X size={11} strokeWidth={2.5} />
        </button>
      </div>

      {/* ================= NOTE TEXTAREA ================= */}
      <div style={{ flex: 1, padding: '8px 12px', position: 'relative', overflow: 'hidden' }}>
        <textarea
          value={note.text}
          onChange={(e) => onUpdateText(note.id, e.target.value)}
          placeholder="Type your note..."
          style={{
            width: '100%',
            height: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            resize: 'none',
            color: colorConfig.text,
            fontFamily: "'JetBrains Mono', 'Fira Code', 'Inter', monospace",
            fontSize: 13,
            lineHeight: 1.5,
            padding: 0,
            boxSizing: 'border-box',
          }}
        />
      </div>

      {/* ================= RESIZE HANDLE (Bottom right corner) ================= */}
      <div
        onMouseDown={handleResizeMouseDown}
        title="Resize note"
        style={{
          position: 'absolute',
          right: 3,
          bottom: 3,
          width: 14,
          height: 14,
          cursor: 'nwse-resize',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.6,
        }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
          <path d="M8 2L2 8M9 5L5 9M9 8L8 9" stroke={colorConfig.border} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
};
