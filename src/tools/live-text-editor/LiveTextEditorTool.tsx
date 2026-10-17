import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Pin,
  PinOff,
  Copy,
  Check,
  Download,
  Code,
  RotateCcw,
  Info,
  Pause,
  Play,
  Undo2,
} from 'lucide-react';
import { LiveTextEditorIcon } from './LiveTextEditorIcon';
import { EditorMode, TrackedEdit } from './types';
import {
  enableLiveEditor,
  disableLiveEditor,
  revertEdit,
  revertAllEdits,
  getCleanPageHtml,
  downloadPageHtml,
} from './liveEditorEngine';

interface LiveTextEditorToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const LiveTextEditorTool: React.FC<LiveTextEditorToolProps> = ({
  onClose,
  isPinned,
  onTogglePin,
}) => {
  const [mode, setMode] = useState<EditorMode>('editing');
  const [edits, setEdits] = useState<TrackedEdit[]>([]);
  const [copied, setCopied] = useState<boolean>(false);
  const [showCodeModal, setShowCodeModal] = useState<boolean>(false);

  // Handle new edit detected from engine
  const handleNewEdit = useCallback((newEdit: TrackedEdit) => {
    setEdits((prev) => {
      // If the same element was edited again, update it
      const existingIndex = prev.findIndex((e) => e.element === newEdit.element);
      if (existingIndex !== -1) {
        const copy = [...prev];
        copy[existingIndex] = {
          ...copy[existingIndex],
          newText: newEdit.newText,
          timestamp: newEdit.timestamp,
        };
        return copy;
      }
      return [newEdit, ...prev];
    });
  }, []);

  // Activate editor on mount
  useEffect(() => {
    if (mode === 'editing') {
      enableLiveEditor(handleNewEdit);
    } else {
      disableLiveEditor();
    }

    return () => {
      disableLiveEditor();
    };
  }, [mode, handleNewEdit]);

  const handleToggleMode = () => {
    setMode((prev) => (prev === 'editing' ? 'paused' : 'editing'));
  };

  const handleCopyHtml = async () => {
    try {
      const html = getCleanPageHtml();
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    downloadPageHtml();
  };

  const handleRevertSingle = (edit: TrackedEdit, e: React.MouseEvent) => {
    e.stopPropagation();
    revertEdit(edit);
    setEdits((prev) => prev.filter((item) => item.id !== edit.id));
  };

  const handleResetAll = () => {
    revertAllEdits(edits);
    setEdits([]);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#141518',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* 1. Header */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          flexShrink: 0,
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <LiveTextEditorIcon size={18} color="#f43f5e" strokeWidth={2.2} />
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#f1f5f9',
              letterSpacing: '-0.01em',
            }}
          >
            Live Text Editor
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin tool' : 'Pin tool'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: isPinned ? 'rgba(244, 63, 94, 0.15)' : 'transparent',
                border: 'none',
                color: isPinned ? '#f43f5e' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
            </button>
          )}

          <button
            onClick={onClose}
            title="Close"
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* 2. Scrollable Content */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* Card 1: Mode & Status */}
        <div
          style={{
            background: '#191a1e',
            borderRadius: 14,
            padding: '14px 16px',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* Left badge & instructions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: mode === 'editing' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              <div
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: mode === 'editing' ? '#3b82f6' : '#64748b',
                  boxShadow: mode === 'editing' ? '0 0 8px #3b82f6' : 'none',
                  transition: 'all 0.2s ease',
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>
                {mode === 'editing' ? 'Editing' : 'Paused'}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: '#94a3b8' }}>
                <span>Click any text on the page ·</span>
                <span
                  style={{
                    padding: '2px 5px',
                    borderRadius: 4,
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    fontFamily: 'monospace',
                    fontSize: 11,
                    color: '#e2e8f0',
                    lineHeight: 1,
                  }}
                >
                  Esc
                </span>
                <span>to commit</span>
              </div>
            </div>
          </div>

          {/* Right Pause/Resume button */}
          <button
            onClick={handleToggleMode}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 14px',
              borderRadius: 20,
              background: mode === 'editing' ? '#2a2b30' : 'rgba(59, 130, 246, 0.2)',
              border: mode === 'editing' ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid #3b82f6',
              color: mode === 'editing' ? '#f1f5f9' : '#60a5fa',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.85';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1';
            }}
          >
            {mode === 'editing' ? <Pause size={12} /> : <Play size={12} fill="#60a5fa" />}
            <span>{mode === 'editing' ? 'Pause' : 'Resume'}</span>
          </button>
        </div>

        {/* Toolbar Row: Copy HTML, Download, Code, Reset all */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          {/* Left action buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Copy HTML */}
            <button
              onClick={handleCopyHtml}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 14px',
                borderRadius: 20,
                background: copied ? '#10b981' : '#2a2b30',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#f8fafc',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {copied ? <Check size={12} strokeWidth={2.5} /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy HTML'}</span>
            </button>

            {/* Download HTML */}
            <button
              onClick={handleDownload}
              title="Download edited HTML"
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#cbd5e1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#cbd5e1';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
              }}
            >
              <Download size={13} />
            </button>

            {/* View Raw HTML */}
            <button
              onClick={() => setShowCodeModal((prev) => !prev)}
              title="View source HTML"
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: showCodeModal ? 'rgba(244, 63, 94, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                border: showCodeModal ? '1px solid #f43f5e' : '1px solid rgba(255, 255, 255, 0.1)',
                color: showCodeModal ? '#f43f5e' : '#cbd5e1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!showCodeModal) {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                }
              }}
              onMouseLeave={(e) => {
                if (!showCodeModal) {
                  e.currentTarget.style.color = '#cbd5e1';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                }
              }}
            >
              <Code size={13} />
            </button>
          </div>

          {/* Reset all button */}
          <button
            onClick={handleResetAll}
            disabled={edits.length === 0}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              background: 'transparent',
              border: 'none',
              color: edits.length > 0 ? '#94a3b8' : '#475569',
              fontSize: 12,
              fontWeight: 500,
              cursor: edits.length > 0 ? 'pointer' : 'default',
              padding: '6px 8px',
              borderRadius: 6,
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (edits.length > 0) e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              if (edits.length > 0) e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <RotateCcw size={12} />
            <span>Reset all</span>
          </button>
        </div>

        {/* Optional Raw HTML Code Viewer */}
        {showCodeModal && (
          <div
            style={{
              background: '#0e1013',
              borderRadius: 12,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              maxHeight: 180,
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#f43f5e' }}>Clean Page HTML</span>
              <button
                onClick={() => setShowCodeModal(false)}
                style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer' }}
              >
                <X size={12} />
              </button>
            </div>
            <pre
              style={{
                margin: 0,
                fontSize: 11,
                fontFamily: 'monospace',
                color: '#cbd5e1',
                overflowY: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
              }}
            >
              {getCleanPageHtml()}
            </pre>
          </div>
        )}

        {/* Card 2: Track Changes / Edits List */}
        <div
          style={{
            background: '#191a1e',
            borderRadius: 14,
            border: '1px solid rgba(255, 255, 255, 0.07)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            minHeight: 180,
          }}
        >
          {edits.length === 0 ? (
            /* Empty state matching Screenshot 2 */
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '36px 0',
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: 'rgba(255, 255, 255, 0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Info size={18} color="#64748b" />
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#f1f5f9',
                }}
              >
                No edits yet
              </span>
            </div>
          ) : (
            /* Edits List */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#94a3b8' }}>
                  Tracked Edits ({edits.length})
                </span>
              </div>

              {edits.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: '#141518',
                    borderRadius: 10,
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#f43f5e',
                        background: 'rgba(244, 63, 94, 0.12)',
                        padding: '2px 6px',
                        borderRadius: 4,
                      }}
                    >
                      {item.selector}
                    </span>

                    <button
                      onClick={(e) => handleRevertSingle(item, e)}
                      title="Undo this edit"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        background: 'transparent',
                        border: 'none',
                        color: '#94a3b8',
                        fontSize: 11,
                        cursor: 'pointer',
                        padding: '2px 6px',
                        borderRadius: 4,
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                    >
                      <Undo2 size={11} />
                      <span>Revert</span>
                    </button>
                  </div>

                  <div style={{ fontSize: 12, color: '#f1f5f9', lineHeight: 1.4, wordBreak: 'break-word' }}>
                    {item.newText.replace(/<[^>]*>?/gm, '').slice(0, 120)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
