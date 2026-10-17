import React, { useState, useMemo } from 'react';
import {
  Table as TableIcon,
  Search,
  Copy,
  Check,
  ChevronDown,
  X,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileCode,
} from 'lucide-react';
import { ScrapedColumn, ScrapedRow } from './types';
import { exportToCsv, exportToJson, exportToTsv, copyToClipboard } from './scrapeEngine';

interface ScrapeTableModalProps {
  isOpen: boolean;
  onClose: () => void;
  pageTitle: string;
  hostname: string;
  columns: ScrapedColumn[];
  rows: ScrapedRow[];
  timestamp: number;
}

export const ScrapeTableModal: React.FC<ScrapeTableModalProps> = ({
  isOpen,
  onClose,
  pageTitle,
  hostname,
  columns,
  rows,
  timestamp,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [exportDropdownOpen, setExportDropdownOpen] = useState<boolean>(false);
  const [hoveredUrl, setHoveredUrl] = useState<string | null>(null);

  // Filter columns to only active/selected ones
  const activeColumns = useMemo(() => {
    return columns.filter((col) => col.selected !== false);
  }, [columns]);

  // Filter rows by search query
  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      activeColumns.some((col) => (row[col.id] || '').toLowerCase().includes(q))
    );
  }, [rows, activeColumns, searchQuery]);

  // Copy CSV handler
  const handleCopyCsv = async () => {
    const success = await copyToClipboard(activeColumns, filteredRows);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Copy JSON handler
  const handleCopyJson = async () => {
    const success = await copyToClipboard(activeColumns, filteredRows, true);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
    setExportDropdownOpen(false);
  };

  // Format date string for footer (matches "Scraped 14/10/2026 at 11:14")
  const formattedScrapeDate = useMemo(() => {
    const d = new Date(timestamp || Date.now());
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `Scraped ${day}/${month}/${year} at ${hours}:${minutes}`;
  }, [timestamp]);

  if (!isOpen) return null;

  // Shorten URLs for display in table cell (e.g. thehindu.com/news/national/...)
  const formatUrlForCell = (url: string) => {
    if (!url) return '—';
    try {
      const parsed = new URL(url);
      const path = parsed.pathname;
      const shortPath = path.length > 25 ? path.slice(0, 25) + '...' : path;
      return `${parsed.hostname.replace(/^www\./, '')}${shortPath}`;
    } catch {
      return url.length > 30 ? url.slice(0, 30) + '...' : url;
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        style={{
          width: 'min(96vw, 1320px)',
          height: 'min(86vh, 760px)',
          background: '#191a1f',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: 18,
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.85), 0 0 1px rgba(255, 255, 255, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* HEADER */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: '#141518',
            flexShrink: 0,
            gap: 16,
          }}
        >
          {/* Left: Table Icon, Title, Hostname, and Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
            {/* Table icon in rounded square */}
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

            {/* Title & Domain */}
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: '#f8fafc',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '380px',
                }}
                title={pageTitle}
              >
                {pageTitle || 'Extracted Data'}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: '#71717a',
                  marginTop: 1,
                  fontFamily: 'monospace',
                }}
              >
                {hostname || window.location.hostname}
              </div>
            </div>

            {/* Badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, marginLeft: 6 }}>
              <span
                style={{
                  background: 'rgba(59, 130, 246, 0.15)',
                  color: '#60a5fa',
                  fontSize: 11,
                  fontWeight: 500,
                  padding: '2px 8px',
                  borderRadius: 9999,
                }}
              >
                repeating
              </span>
              <span
                style={{
                  background: '#23242a',
                  color: '#cbd5e1',
                  fontSize: 11,
                  fontWeight: 500,
                  padding: '2px 8px',
                  borderRadius: 9999,
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                }}
              >
                {rows.length} rows
              </span>
              <span
                style={{
                  background: '#23242a',
                  color: '#cbd5e1',
                  fontSize: 11,
                  fontWeight: 500,
                  padding: '2px 8px',
                  borderRadius: 9999,
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                }}
              >
                {activeColumns.length} fields
              </span>
            </div>
          </div>

          {/* Right: Search, Copy CSV, Export Dropdown, Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {/* Search Input */}
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                width: 190,
              }}
            >
              <Search
                size={13}
                color="#71717a"
                style={{ position: 'absolute', left: 10, pointerEvents: 'none' }}
              />
              <input
                type="text"
                placeholder="Search rows..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  height: 32,
                  background: '#202126',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 8,
                  padding: '0 28px 0 30px',
                  color: '#f8fafc',
                  fontSize: 12,
                  outline: 'none',
                  transition: 'border 0.15s ease',
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: 8,
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Copy CSV Button */}
            <button
              onClick={handleCopyCsv}
              style={{
                height: 32,
                padding: '0 12px',
                background: '#232429',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 8,
                color: copied ? '#10b981' : '#f1f5f9',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#2c2e35';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = '#232429';
              }}
            >
              {copied ? <Check size={13} color="#10b981" /> : <Copy size={13} />}
              <span>{copied ? 'Copied CSV!' : 'Copy CSV'}</span>
            </button>

            {/* Export Dropdown Button */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setExportDropdownOpen((prev) => !prev)}
                style={{
                  height: 32,
                  padding: '0 12px',
                  background: '#ffffff',
                  color: '#09090b',
                  border: 'none',
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#f1f5f9';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#ffffff';
                }}
              >
                <span>Export</span>
                <ChevronDown size={13} />
              </button>

              {/* Dropdown Menu */}
              {exportDropdownOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    right: 0,
                    width: 175,
                    background: '#1e2025',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: 10,
                    boxShadow: '0 12px 30px rgba(0, 0, 0, 0.65)',
                    padding: '5px',
                    zIndex: 50,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  <button
                    onClick={() => {
                      exportToCsv(activeColumns, filteredRows);
                      setExportDropdownOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 10px',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 6,
                      color: '#f8fafc',
                      fontSize: 12,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2c34')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <Download size={13} color="#94a3b8" />
                    <span>Download CSV</span>
                  </button>

                  <button
                    onClick={() => {
                      exportToJson(activeColumns, filteredRows);
                      setExportDropdownOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 10px',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 6,
                      color: '#f8fafc',
                      fontSize: 12,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2c34')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <FileCode size={13} color="#94a3b8" />
                    <span>Download JSON</span>
                  </button>

                  <button
                    onClick={() => {
                      exportToTsv(activeColumns, filteredRows);
                      setExportDropdownOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 10px',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 6,
                      color: '#f8fafc',
                      fontSize: 12,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2c34')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <FileSpreadsheet size={13} color="#94a3b8" />
                    <span>Excel / TSV</span>
                  </button>

                  <div style={{ height: 1, background: 'rgba(255, 255, 255, 0.08)', margin: '2px 0' }} />

                  <button
                    onClick={handleCopyJson}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 10px',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: 6,
                      color: '#f8fafc',
                      fontSize: 12,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2c34')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                  >
                    <Copy size={13} color="#94a3b8" />
                    <span>Copy JSON</span>
                  </button>
                </div>
              )}
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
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
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* TABLE CONTAINER */}
        <div
          style={{
            flex: 1,
            overflowX: 'auto',
            overflowY: 'auto',
            background: '#17181c',
            position: 'relative',
          }}
        >
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 12,
              textAlign: 'left',
            }}
          >
            {/* STICKY HEADER */}
            <thead>
              <tr
                style={{
                  position: 'sticky',
                  top: 0,
                  background: '#15161a',
                  zIndex: 3,
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <th
                  style={{
                    padding: '10px 14px',
                    color: '#64748b',
                    fontWeight: 600,
                    width: 44,
                    textAlign: 'center',
                    fontSize: 11,
                    borderRight: '1px solid rgba(255, 255, 255, 0.04)',
                  }}
                >
                  #
                </th>
                {activeColumns.map((col) => (
                  <th
                    key={col.id}
                    style={{
                      padding: '10px 16px',
                      color: '#94a3b8',
                      fontWeight: 600,
                      fontSize: 11.5,
                      letterSpacing: '0.02em',
                      whiteSpace: 'nowrap',
                      minWidth: col.type === 'image' ? 90 : 160,
                      maxWidth: 320,
                      borderRight: '1px solid rgba(255, 255, 255, 0.04)',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <span>{col.name}</span>
                      {col.type === 'image' && (
                        <span
                          style={{
                            background: 'rgba(56, 189, 248, 0.2)',
                            color: '#38bdf8',
                            fontSize: 9.5,
                            fontWeight: 700,
                            padding: '1px 5px',
                            borderRadius: 4,
                            textTransform: 'lowercase',
                          }}
                        >
                          img
                        </span>
                      )}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>

            {/* TABLE BODY */}
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeColumns.length + 1}
                    style={{
                      padding: '60px 20px',
                      textAlign: 'center',
                      color: '#64748b',
                      fontSize: 13,
                    }}
                  >
                    No matching rows found
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      transition: 'background 0.1s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    {/* Row Index # */}
                    <td
                      style={{
                        padding: '10px 14px',
                        color: '#64748b',
                        textAlign: 'center',
                        fontSize: 11,
                        borderRight: '1px solid rgba(255, 255, 255, 0.04)',
                        userSelect: 'none',
                      }}
                    >
                      {rowIdx + 1}
                    </td>

                    {/* Cell Content */}
                    {activeColumns.map((col) => {
                      const val = row[col.id] || '';
                      const isUrl = col.type === 'url' || col.name.toLowerCase().includes('url');
                      const isImg = col.type === 'image' || col.name.toLowerCase() === 'image';

                      return (
                        <td
                          key={col.id}
                          style={{
                            padding: '9px 16px',
                            color: '#e2e8f0',
                            fontSize: 12,
                            lineHeight: 1.45,
                            borderRight: '1px solid rgba(255, 255, 255, 0.04)',
                            verticalAlign: 'middle',
                            maxWidth: 320,
                          }}
                        >
                          {/* Image Cell */}
                          {isImg && (
                            <div>
                              {val ? (
                                <img
                                  src={val}
                                  alt="Scraped visual"
                                  onError={(e) => {
                                    // Fallback to dash on error
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                  style={{
                                    width: 38,
                                    height: 38,
                                    borderRadius: 5,
                                    objectFit: 'cover',
                                    display: 'block',
                                    background: '#232429',
                                    border: '1px solid rgba(255, 255, 255, 0.1)',
                                  }}
                                />
                              ) : (
                                <span style={{ color: '#52525b' }}>—</span>
                              )}
                            </div>
                          )}

                          {/* URL Cell */}
                          {!isImg && isUrl && (
                            <div>
                              {val ? (
                                <a
                                  href={val}
                                  target="_blank"
                                  rel="noreferrer"
                                  onMouseEnter={() => setHoveredUrl(val)}
                                  onMouseLeave={() => setHoveredUrl(null)}
                                  style={{
                                    color: '#38bdf8',
                                    textDecoration: 'none',
                                    display: 'inline-block',
                                    maxWidth: '280px',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {formatUrlForCell(val)}
                                </a>
                              ) : (
                                <span style={{ color: '#52525b' }}>—</span>
                              )}
                            </div>
                          )}

                          {/* Text Cell */}
                          {!isImg && !isUrl && (
                            <div
                              style={{
                                whiteSpace: 'normal',
                                wordBreak: 'break-word',
                                display: '-webkit-box',
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                              }}
                            >
                              {val ? val : <span style={{ color: '#52525b' }}>—</span>}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* URL HOVER TOOLTIP (matches Screenshot 3 bottom right) */}
        {hoveredUrl && (
          <div
            style={{
              position: 'absolute',
              bottom: 42,
              right: 18,
              background: '#090a0d',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              borderRadius: 7,
              padding: '6px 12px',
              color: '#f8fafc',
              fontSize: 11,
              fontFamily: 'monospace',
              maxWidth: 480,
              wordBreak: 'break-all',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.85)',
              zIndex: 30,
              pointerEvents: 'none',
              animation: 'auzaar-slide-in 0.12s ease',
            }}
          >
            {hoveredUrl}
          </div>
        )}

        {/* FOOTER */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 18px',
            background: '#141518',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#71717a',
            fontSize: 11.5,
            flexShrink: 0,
          }}
        >
          <div>
            <span>
              {filteredRows.length} of {rows.length} rows
            </span>
            <span style={{ margin: '0 8px', opacity: 0.5 }}>|</span>
            <span>{formattedScrapeDate}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 11, color: '#52525b' }}>
              Press Esc or click backdrop to close
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
