import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Pin,
  X,
  Plus,
  Trash2,
  Target,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { StickyNotesIcon } from './StickyNotesIcon';
import {
  StickyNote,
  StickyColor,
  StickyFilterScope,
  STICKY_COLORS,
  COLOR_ORDER,
} from './types';
import {
  getCurrentDomain,
  getCurrentPathname,
  getStickyNotes,
  subscribeStickyNotes,
  getStickyNotesVisibility,
  setStickyNotesVisibility,
  subscribeStickyVisibility,
  createStickyNoteOnPage,
  deleteStickyNoteById,
  clearStickyNotesByScope,
  filterStickyNotes,
  formatRelativeTime,
  locateStickyNote,
} from './stickyNotesEngine';

interface StickyNotesToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const StickyNotesTool: React.FC<StickyNotesToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [notes, setNotes] = useState<StickyNote[]>(() => getStickyNotes());
  const [selectedColor, setSelectedColor] = useState<StickyColor>('yellow');
  const [scope, setScope] = useState<StickyFilterScope>('site');
  const [showOnPage, setShowOnPage] = useState<boolean>(() => getStickyNotesVisibility());

  const domain = useMemo(() => getCurrentDomain(), []);
  const pathname = useMemo(() => getCurrentPathname(), []);

  // Subscribe to reactive notes & visibility updates
  useEffect(() => {
    const unsubNotes = subscribeStickyNotes((updatedNotes) => {
      setNotes(updatedNotes);
    });

    const unsubVis = subscribeStickyVisibility((visible) => {
      setShowOnPage(visible);
    });

    return () => {
      unsubNotes();
      unsubVis();
    };
  }, []);

  // Add a new sticky note directly onto the webpage
  const handleAddNote = () => {
    // Offset each new note slightly to avoid stacking directly on top
    const existingCount = notes.filter((n) => n.domain === domain).length;
    const initialX = 120 + (existingCount % 5) * 30;
    const initialY = 120 + (existingCount % 5) * 30;

    createStickyNoteOnPage(domain, pathname, selectedColor, initialX, initialY);
    setStickyNotesVisibility(true);
  };

  // Delete note by id
  const handleDeleteNote = (id: string) => {
    deleteStickyNoteById(id);
  };

  // Clear all notes for active scope
  const handleClearAll = () => {
    clearStickyNotesByScope(domain, pathname, scope);
  };

  // Toggle on-page visibility
  const handleToggleVisibility = () => {
    setStickyNotesVisibility(!showOnPage);
  };

  // Counts
  const siteNotesCount = useMemo(
    () => notes.filter((n) => n.domain === domain).length,
    [notes, domain]
  );
  const pageNotesCount = useMemo(
    () => notes.filter((n) => n.domain === domain && n.pathname === pathname).length,
    [notes, domain, pathname]
  );

  // Filtered notes for tool panel
  const displayedNotes = useMemo(
    () => filterStickyNotes(notes, domain, pathname, scope),
    [notes, domain, pathname, scope]
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        background: '#141518',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        boxSizing: 'border-box',
        overflow: 'hidden',
      }}
    >
      {/* ================= 1. HEADER BAR ================= */}
      <div
        data-popup-header="true"
        style={{
          height: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          flexShrink: 0,
          background: '#141518',
        }}
      >
        {/* Left: Icon Badge + Tool Name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: 'rgba(250, 204, 21, 0.14)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#facc15',
            }}
          >
            <StickyNotesIcon size={16} color="#facc15" />
          </div>
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#f8fafc',
              letterSpacing: '-0.01em',
            }}
          >
            Sticky Notes
          </span>
        </div>

        {/* Right: Pin + Close */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin popup' : 'Pin popup'}
              style={{
                background: 'transparent',
                border: 'none',
                color: isPinned ? '#38bdf8' : '#94a3b8',
                borderRadius: 6,
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = isPinned ? '#38bdf8' : '#94a3b8';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <Pin size={14} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
            </button>
          )}

          <button
            onClick={onClose}
            title="Close"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              borderRadius: 6,
              width: 28,
              height: 28,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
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

      {/* ================= 2. MAIN SCROLLABLE CONTENT ================= */}
      <div
        style={{
          flex: 1,
          padding: '14px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxSizing: 'border-box',
        }}
      >
        {/* TOP CARD: 6 Color Swatches + Add Note Button */}
        <div
          style={{
            background: '#1c1d22',
            borderRadius: 12,
            padding: '12px 14px',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {/* 6 Color Swatches matching Screenshot 2 & 3 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {COLOR_ORDER.map((c) => {
              const isSelected = selectedColor === c;
              const cfg = STICKY_COLORS[c];
              return (
                <button
                  key={c}
                  onClick={() => setSelectedColor(c)}
                  title={`${c.charAt(0).toUpperCase() + c.slice(1)} note`}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: cfg.swatch,
                    border: `2px solid ${cfg.border}`,
                    cursor: 'pointer',
                    outline: 'none',
                    boxShadow: isSelected
                      ? '0 0 0 2px #141518, 0 0 0 4px #3b82f6'
                      : 'none',
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                    transform: isSelected ? 'scale(1.1)' : 'scale(1)',
                    padding: 0,
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.transform = 'scale(1.08)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.transform = 'scale(1)';
                    }
                  }}
                />
              );
            })}
          </div>

          {/* + Add note Button matching Screenshot 2 & 3 */}
          <button
            onClick={handleAddNote}
            style={{
              background: '#ffffff',
              color: '#0f172a',
              border: 'none',
              borderRadius: 20,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.35)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.25)';
            }}
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Add note</span>
          </button>
        </div>

        {/* FILTER & ACTIONS BAR (This site, This page, Clear all) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          {/* Segmented Scope Switcher */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: '#1c1d22',
              borderRadius: 16,
              padding: '2px 3px',
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            <button
              onClick={() => setScope('site')}
              style={{
                padding: '3px 10px',
                borderRadius: 13,
                border: 'none',
                background: scope === 'site' ? '#2c2d33' : 'transparent',
                color: scope === 'site' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: scope === 'site' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.15s ease',
              }}
            >
              <span>This site</span>
              <span
                style={{
                  fontSize: 10,
                  color: scope === 'site' ? '#cbd5e1' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '1px 5px',
                  borderRadius: 8,
                }}
              >
                {siteNotesCount}
              </span>
            </button>

            <button
              onClick={() => setScope('page')}
              style={{
                padding: '3px 10px',
                borderRadius: 13,
                border: 'none',
                background: scope === 'page' ? '#2c2d33' : 'transparent',
                color: scope === 'page' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: scope === 'page' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.15s ease',
              }}
            >
              <span>This page</span>
              <span
                style={{
                  fontSize: 10,
                  color: scope === 'page' ? '#cbd5e1' : '#64748b',
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '1px 5px',
                  borderRadius: 8,
                }}
              >
                {pageNotesCount}
              </span>
            </button>
          </div>

          {/* Right: Show/Hide Toggle & Clear All Button */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* On-Page Notes Visibility Toggle */}
            <button
              onClick={handleToggleVisibility}
              title={showOnPage ? 'Hide on-page sticky notes' : 'Show on-page sticky notes'}
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                color: showOnPage ? '#38bdf8' : '#64748b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#2c2d33';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#1c1d22';
              }}
            >
              {showOnPage ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>

            {/* Clear All Button matching Screenshot */}
            <button
              onClick={handleClearAll}
              disabled={displayedNotes.length === 0}
              style={{
                height: 28,
                padding: '0 10px',
                borderRadius: 14,
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                color: displayedNotes.length > 0 ? '#94a3b8' : '#475569',
                fontSize: 11,
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                cursor: displayedNotes.length > 0 ? 'pointer' : 'not-allowed',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (displayedNotes.length > 0) {
                  e.currentTarget.style.color = '#ef4444';
                  e.currentTarget.style.background = '#2c2d33';
                }
              }}
              onMouseLeave={(e) => {
                if (displayedNotes.length > 0) {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = '#1c1d22';
                }
              }}
            >
              <RotateCcw size={11} />
              <span>Clear all</span>
            </button>
          </div>
        </div>

        {/* ================= 3. NOTES LIST OR EMPTY STATE ================= */}
        <div
          style={{
            background: '#18191d',
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.05)',
            minHeight: 220,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {displayedNotes.length === 0 ? (
            /* EMPTY STATE (Matches Screenshot 2) */
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '48px 20px',
                gap: 12,
                flex: 1,
              }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#64748b',
                  opacity: 0.8,
                }}
              >
                <StickyNotesIcon size={24} color="#64748b" />
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#f8fafc',
                  letterSpacing: '-0.01em',
                }}
              >
                No notes yet
              </span>
            </div>
          ) : (
            /* LIST OF NOTES (Matches Screenshot 3) */
            <div
              style={{
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              {displayedNotes.map((note) => {
                const noteConfig = STICKY_COLORS[note.color] || STICKY_COLORS.yellow;
                const noteTitle = note.text.trim().split('\n')[0] || '';
                const relativeTime = formatRelativeTime(note.updatedAt);

                return (
                  <div
                    key={note.id}
                    style={{
                      background: '#1c1d22',
                      borderRadius: 10,
                      padding: '10px 12px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      border: '1px solid rgba(255, 255, 255, 0.04)',
                      transition: 'background 0.15s ease',
                    }}
                  >
                    {/* Left: Note Color Badge & Info */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      {/* Badge Icon */}
                      <div
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 8,
                          background: noteConfig.swatch,
                          border: `1px solid ${noteConfig.border}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          boxShadow: '0 2px 5px rgba(0,0,0,0.15)',
                        }}
                      >
                        <StickyNotesIcon size={14} color="#1e293b" />
                      </div>

                      {/* Content Preview */}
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
                            fontSize: 12,
                            fontWeight: 500,
                            color: noteTitle ? '#f1f5f9' : '#94a3b8',
                            fontStyle: noteTitle ? 'normal' : 'italic',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {noteTitle || 'Empty note'}
                        </span>
                        <span
                          style={{
                            fontSize: 10,
                            color: '#64748b',
                            marginTop: 1,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {note.pathname} · {relativeTime}
                        </span>
                      </div>
                    </div>

                    {/* Right: Actions (Locate / Target + Delete) */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 4,
                        flexShrink: 0,
                      }}
                    >
                      {/* Target / Locate Button */}
                      <button
                        onClick={() => locateStickyNote(note.id)}
                        title="Locate note on page"
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 6,
                          background: 'transparent',
                          border: 'none',
                          color: '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#38bdf8';
                          e.currentTarget.style.background = 'rgba(56, 189, 248, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#94a3b8';
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Target size={13} />
                      </button>

                      {/* Delete Button */}
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        title="Delete note"
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 6,
                          background: 'transparent',
                          border: 'none',
                          color: '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#ef4444';
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#94a3b8';
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
