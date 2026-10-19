import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Pin,
  X,
  RotateCcw,
  Download,
  ExternalLink,
  Check,
  Link as LinkIcon,
  Image as ImageIcon,
  Table as TableIcon,
  ArrowDownToLine,
} from 'lucide-react';
import { WebScrapeIcon } from './WebScrapeIcon';
import {
  DetectedPattern,
  ScrapedColumn,
  ScrapedRow,
  ScrapedDataset,
  ScrapeDepth,
  ScrapeToolView,
} from './types';
import {
  extractDataFromElements,
  autoScrollScrape,
  formatScrapeTimestamp,
} from './scrapeEngine';
import { ScrapeHighlightOverlay } from './ScrapeHighlightOverlay';
import { ScrapeTableModal } from './ScrapeTableModal';
import { getShadowRootMount } from '../screenshot/portalHelper';

interface WebScrapeToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const WebScrapeTool: React.FC<WebScrapeToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [view, setView] = useState<ScrapeToolView>('detecting');
  const [selectedPattern, setSelectedPattern] = useState<DetectedPattern | null>(null);
  const [columns, setColumns] = useState<ScrapedColumn[]>([]);
  const [rows, setRows] = useState<ScrapedRow[]>([]);
  const [scrapeDepth, setScrapeDepth] = useState<ScrapeDepth>('this-page');
  const [scrollCount, setScrollCount] = useState<number>(0);
  const [isTableModalOpen, setIsTableModalOpen] = useState<boolean>(false);
  const [lastDataset, setLastDataset] = useState<ScrapedDataset | null>(null);
  const stopScrollRef = useRef<boolean>(false);

  // Floating widget draggable positioning
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const isDraggingRef = useRef(false);
  const dragStartOffsetRef = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement | null>(null);

  // Load last scraped dataset from chrome storage on mount
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.get(['auzaar_last_scraped_dataset'], (res) => {
        if (res?.auzaar_last_scraped_dataset) {
          setLastDataset(res.auzaar_last_scraped_dataset as ScrapedDataset);
        }
      });
    }
  }, []);

  // Keyboard shortcut listener (Esc to cancel or close)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isTableModalOpen) {
          setIsTableModalOpen(false);
        } else if (view === 'selected') {
          setSelectedPattern(null);
          setView('detecting');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [view, isTableModalOpen, onClose]);

  // Dragging handlers for floating widget
  const handleMouseDownHeader = (e: React.MouseEvent) => {
    // Only drag on left click and not on action buttons
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;

    isDraggingRef.current = true;
    const rect = cardRef.current?.getBoundingClientRect();
    if (rect) {
      dragStartOffsetRef.current = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const newX = Math.max(10, Math.min(window.innerWidth - 350, moveEvent.clientX - dragStartOffsetRef.current.x));
      const newY = Math.max(10, Math.min(window.innerHeight - 400, moveEvent.clientY - dragStartOffsetRef.current.y));
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      isDraggingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // When a repeating pattern is clicked on the page
  const handlePatternSelect = (pattern: DetectedPattern) => {
    setSelectedPattern(pattern);
    setColumns(pattern.columns);
    setRows(pattern.sampleData);
    setView('selected');
  };

  // Toggle column selection in fields list
  const handleToggleColumn = (columnId: string) => {
    setColumns((prev) =>
      prev.map((col) =>
        col.id === columnId ? { ...col, selected: col.selected === false ? true : false } : col
      )
    );
  };

  // Number of active checked fields
  const activeColumnsCount = useMemo(() => {
    return columns.filter((c) => c.selected !== false).length;
  }, [columns]);

  // Execute scrape
  const handleScrape = async () => {
    if (!selectedPattern) return;

    const hostname = window.location.hostname || 'site';
    const pageTitle = document.title || 'Web Scraped Data';
    const timestamp = Date.now();

    if (scrapeDepth === 'auto-scroll') {
      stopScrollRef.current = false;
      setView('scrolling');
      setScrollCount(selectedPattern.elements.length);

      try {
        const result = await autoScrollScrape(
          selectedPattern,
          columns,
          (count) => setScrollCount(count),
          () => stopScrollRef.current
        );

        setColumns(result.columns);
        setRows(result.rows);

        const dataset: ScrapedDataset = {
          url: window.location.href,
          hostname,
          pageTitle,
          patternType: selectedPattern.type,
          typeName: selectedPattern.typeName,
          columns: result.columns,
          rows: result.rows,
          timestamp,
          formattedDate: formatScrapeTimestamp(timestamp),
        };

        setLastDataset(dataset);
        if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
          chrome.storage.local.set({ auzaar_last_scraped_dataset: dataset }).catch(() => {});
        }

        setView('selected');
        setIsTableModalOpen(true);
      } catch (err) {
        console.error('Auto scroll error:', err);
        executeImmediateScrape(hostname, pageTitle, timestamp);
      }
    } else {
      executeImmediateScrape(hostname, pageTitle, timestamp);
    }
  };

  const executeImmediateScrape = (hostname: string, pageTitle: string, timestamp: number) => {
    if (!selectedPattern) return;
    const extracted = extractDataFromElements(selectedPattern.elements, selectedPattern.type, columns);
    setColumns(extracted.columns);
    setRows(extracted.rows);

    const dataset: ScrapedDataset = {
      url: window.location.href,
      hostname,
      pageTitle,
      patternType: selectedPattern.type,
      typeName: selectedPattern.typeName,
      columns: extracted.columns,
      rows: extracted.rows,
      timestamp,
      formattedDate: formatScrapeTimestamp(timestamp),
    };

    setLastDataset(dataset);
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.set({ auzaar_last_scraped_dataset: dataset }).catch(() => {});
    }

    setIsTableModalOpen(true);
  };

  // Open the bottom card dataset
  const handleOpenBottomCardDataset = () => {
    if (lastDataset && lastDataset.rows.length > 0) {
      setColumns(lastDataset.columns);
      setRows(lastDataset.rows);
      setIsTableModalOpen(true);
      return;
    }

    if (rows.length > 0) {
      setIsTableModalOpen(true);
      return;
    }

    // If no scrape yet, perform quick auto-detection on current page
    const elements = Array.from(document.querySelectorAll('article, [class*="story"], [class*="card"], li')).slice(0, 10);
    if (elements.length > 0) {
      const extracted = extractDataFromElements(elements, 'feed');
      setColumns(extracted.columns);
      setRows(extracted.rows);
      setIsTableModalOpen(true);
    }
  };

  const mount = getShadowRootMount();
  const currentHostname = window.location.hostname || 'www.thehindu.com';

  const bottomRowCount = lastDataset?.rows.length || (rows.length > 0 ? rows.length : 4);
  const bottomHostname = lastDataset?.hostname || currentHostname;

  return createPortal(
    <>
      {/* 1. Page Highlight Overlay during Hover Detection */}
      <ScrapeHighlightOverlay
        isActive={view === 'detecting' && !isTableModalOpen}
        onPatternSelect={handlePatternSelect}
        onCancel={() => onClose()}
      />

      {/* 2. Floating Widget Window (Matches Screenshot 1 & Screenshot 2) */}
      <div
        ref={cardRef}
        style={{
          position: 'fixed',
          top: position ? position.y : 24,
          right: position ? undefined : 76,
          left: position ? position.x : undefined,
          width: 330,
          background: '#191a1f',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 18,
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.75), 0 0 1px rgba(255, 255, 255, 0.15)',
          color: '#f8fafc',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          zIndex: 2147483646,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          userSelect: 'none',
        }}
      >
        {/* HEADER (Draggable) */}
        <div
          data-popup-header="true"
          title="Click and drag to reposition"
          onMouseDown={handleMouseDownHeader}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '13px 16px',
            background: '#191a1f',
            cursor: 'grab',
            userSelect: 'none',
          }}
        >
          {/* Left: Green download icon + Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#4ade80', // Lime green icon from screenshot
              }}
            >
              <WebScrapeIcon size={18} color="#4ade80" strokeWidth={2.4} />
            </div>
            <span style={{ fontSize: 14.5, fontWeight: 600, color: '#ffffff', letterSpacing: '-0.01em' }}>
              Web Scrape
            </span>
          </div>

          {/* Right: Pin & Close buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin' : 'Pin'}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 7,
                  background: isPinned ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                  border: 'none',
                  color: isPinned ? '#38bdf8' : '#94a3b8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                }}
              >
                <Pin size={14} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
              </button>
            )}

            <button
              onClick={onClose}
              title="Close (Esc)"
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
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* BODY */}
        <div style={{ padding: '0 14px 14px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* STATE 1: HOVER DETECTION (Matches Screenshot 1) */}
          {view === 'detecting' && (
            <>
              {/* Status card with pulsing blue dot and Cancel button */}
              <div
                style={{
                  background: '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  borderRadius: 14,
                  padding: '12px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: '#3b82f6',
                      boxShadow: '0 0 10px #3b82f6',
                      animation: 'auzaar-dot-pulse 1.8s infinite',
                      display: 'inline-block',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ fontSize: 13, color: '#f1f5f9', fontWeight: 500 }}>
                    Hover a list · click to select
                  </span>
                </div>

                <button
                  onClick={onClose}
                  style={{
                    background: '#2c2e36',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 9999,
                    color: '#e2e8f0',
                    fontSize: 12,
                    fontWeight: 500,
                    padding: '4px 14px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#373a44';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#2c2e36';
                  }}
                >
                  Cancel
                </button>
              </div>
            </>
          )}

          {/* STATE 2: PATTERN SELECTED (Matches Screenshot 2) */}
          {view === 'selected' && selectedPattern && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Subheader: Item count, repeating pill, refresh button */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '2px 4px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600, color: '#ffffff' }}>
                    {selectedPattern.count} items
                  </span>
                  <span
                    style={{
                      background: '#27282f',
                      color: '#94a3b8',
                      fontSize: 10.5,
                      fontWeight: 500,
                      padding: '2px 8px',
                      borderRadius: 9999,
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                    }}
                  >
                    repeating
                  </span>
                </div>

                <button
                  onClick={() => {
                    setSelectedPattern(null);
                    setView('detecting');
                  }}
                  title="Reselect pattern"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: '#27282f',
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
                    e.currentTarget.style.background = '#32343d';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.background = '#27282f';
                  }}
                >
                  <RotateCcw size={13} />
                </button>
              </div>

              {/* Fields List with checkboxes, Aa/Link/Image icons, and preview text */}
              <div
                style={{
                  maxHeight: 215,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  paddingRight: 4,
                }}
              >
                {columns.map((col) => {
                  const isChecked = col.selected !== false;
                  const isLink = col.type === 'url' || col.name.toLowerCase().includes('url');
                  const isImg = col.type === 'image' || col.name.toLowerCase() === 'image';

                  return (
                    <div
                      key={col.id}
                      onClick={() => handleToggleColumn(col.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        cursor: 'pointer',
                        padding: '3px 2px',
                        borderRadius: 6,
                      }}
                    >
                      {/* Custom Checkbox */}
                      <div
                        style={{
                          width: 17,
                          height: 17,
                          borderRadius: 4,
                          background: isChecked ? '#2563eb' : '#27282f',
                          border: isChecked ? '1px solid #3b82f6' : '1px solid rgba(255, 255, 255, 0.2)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          transition: 'all 0.12s ease',
                        }}
                      >
                        {isChecked && <Check size={11} color="#ffffff" strokeWidth={3} />}
                      </div>

                      {/* Type Icon Badge */}
                      <div
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 6,
                          background: '#27282f',
                          border: '1px solid rgba(255, 255, 255, 0.05)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          color: '#94a3b8',
                          fontSize: 10.5,
                          fontWeight: 600,
                        }}
                      >
                        {isImg ? (
                          <ImageIcon size={12} />
                        ) : isLink ? (
                          <LinkIcon size={12} />
                        ) : (
                          <span>Aa</span>
                        )}
                      </div>

                      {/* Column Name & Preview Subtext */}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: 12.5,
                            fontWeight: 500,
                            color: isChecked ? '#f8fafc' : '#94a3b8',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {col.name}
                        </div>
                        {col.preview && (
                          <div
                            style={{
                              fontSize: 11,
                              color: '#64748b',
                              fontFamily: 'monospace',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              marginTop: 1,
                            }}
                          >
                            {col.preview}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Segmented Control (This page | Auto-scroll | Next pages) */}
              <div
                style={{
                  background: '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 10,
                  padding: 3,
                  display: 'flex',
                  gap: 3,
                }}
              >
                <button
                  onClick={() => setScrapeDepth('this-page')}
                  style={{
                    flex: 1,
                    height: 28,
                    background: scrapeDepth === 'this-page' ? '#2f313a' : 'transparent',
                    border: 'none',
                    borderRadius: 7,
                    color: scrapeDepth === 'this-page' ? '#ffffff' : '#94a3b8',
                    fontSize: 11.5,
                    fontWeight: scrapeDepth === 'this-page' ? 600 : 500,
                    cursor: 'pointer',
                    boxShadow: scrapeDepth === 'this-page' ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
                    transition: 'all 0.12s ease',
                  }}
                >
                  This page
                </button>

                <button
                  onClick={() => setScrapeDepth('auto-scroll')}
                  style={{
                    flex: 1,
                    height: 28,
                    background: scrapeDepth === 'auto-scroll' ? '#2f313a' : 'transparent',
                    border: 'none',
                    borderRadius: 7,
                    color: scrapeDepth === 'auto-scroll' ? '#ffffff' : '#94a3b8',
                    fontSize: 11.5,
                    fontWeight: scrapeDepth === 'auto-scroll' ? 600 : 500,
                    cursor: 'pointer',
                    boxShadow: scrapeDepth === 'auto-scroll' ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
                    transition: 'all 0.12s ease',
                  }}
                >
                  Auto-scroll
                </button>

                <button
                  onClick={() => setScrapeDepth('next-pages')}
                  style={{
                    flex: 1,
                    height: 28,
                    background: scrapeDepth === 'next-pages' ? '#2f313a' : 'transparent',
                    border: 'none',
                    borderRadius: 7,
                    color: scrapeDepth === 'next-pages' ? '#ffffff' : '#94a3b8',
                    fontSize: 11.5,
                    fontWeight: scrapeDepth === 'next-pages' ? 600 : 500,
                    cursor: 'pointer',
                    boxShadow: scrapeDepth === 'next-pages' ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
                    transition: 'all 0.12s ease',
                  }}
                >
                  Next pages
                </button>
              </div>

              {/* Main White CTA Button: Scrape N fields */}
              <button
                onClick={handleScrape}
                style={{
                  width: '100%',
                  height: 42,
                  background: '#ffffff',
                  color: '#09090b',
                  border: 'none',
                  borderRadius: 9999,
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: '0 4px 15px rgba(255, 255, 255, 0.15)',
                  transition: 'transform 0.1s ease, background 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f1f5f9';
                  e.currentTarget.style.transform = 'scale(1.01)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#ffffff';
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                <Download size={16} strokeWidth={2.4} />
                <span>Scrape {activeColumnsCount} fields</span>
              </button>
            </div>
          )}

          {/* STATE 3: AUTO-SCROLLING */}
          {view === 'scrolling' && (
            <div
              style={{
                background: '#23242a',
                borderRadius: 14,
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ArrowDownToLine size={18} color="#38bdf8" className="auzaar-spin" />
                <span style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>
                  Auto-scrolling page...
                </span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                Collected <span style={{ color: '#38bdf8', fontWeight: 600 }}>{scrollCount}</span> items so far
              </div>
              <button
                onClick={() => {
                  stopScrollRef.current = true;
                }}
                style={{
                  width: '100%',
                  height: 32,
                  background: '#ef4444',
                  border: 'none',
                  borderRadius: 8,
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Stop &amp; View Results
              </button>
            </div>
          )}

          {/* BOTTOM CARD: RECENT / ACTIVE SCRAPES (Matches Screenshot 1 & 2) */}
          <div
            onClick={handleOpenBottomCardDataset}
            title="Open scraped data table"
            style={{
              background: '#23242a',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: 14,
              padding: '11px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#2a2b34';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#23242a';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.05)';
            }}
          >
            {/* Left: Table icon in rounded square + Rows info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'rgba(56, 189, 248, 0.14)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#38bdf8',
                  flexShrink: 0,
                }}
              >
                <TableIcon size={16} />
              </div>

              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>
                  {bottomRowCount} rows
                </div>
                <div style={{ fontSize: 11, color: '#71717a', marginTop: 1, fontFamily: 'monospace' }}>
                  {bottomHostname}
                </div>
              </div>
            </div>

            {/* Right: External Link Open Icon */}
            <ExternalLink size={14} color="#71717a" />
          </div>
        </div>
      </div>

      {/* 3. Full Data Table Viewer Modal (Matches Screenshot 3) */}
      <ScrapeTableModal
        isOpen={isTableModalOpen}
        onClose={() => setIsTableModalOpen(false)}
        pageTitle={lastDataset?.pageTitle || document.title}
        hostname={lastDataset?.hostname || currentHostname}
        columns={columns}
        rows={rows}
        timestamp={lastDataset?.timestamp || Date.now()}
      />
    </>,
    mount
  );
};
