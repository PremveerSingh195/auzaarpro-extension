import React, { useState, useEffect, useCallback } from 'react';
import {
  Pin,
  X,
  RotateCcw,
  ChevronRight,
  Crosshair,
  Download,
  Copy,
  Check,
} from 'lucide-react';
import { TableCaptureIcon } from './TableCaptureIcon';
import { CapturedTable, TableExportFormat } from './types';
import {
  detectTables,
  downloadTableFile,
  copyTableData,
  highlightTableElement,
  clearTableHighlight,
} from './tableCaptureEngine';

interface TableCaptureToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const TableCaptureTool: React.FC<TableCaptureToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [format, setFormat] = useState<TableExportFormat>('csv');
  const [tables, setTables] = useState<CapturedTable[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [expandedTableId, setExpandedTableId] = useState<string | null>(null);
  const [copiedTableId, setCopiedTableId] = useState<string | null>(null);

  // Scan page for tables
  const scanTables = useCallback(() => {
    setIsLoading(true);
    try {
      const found = detectTables(document);
      setTables(found);
    } catch (err) {
      console.warn('[Auzaar Pro] Table scan error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial scan on mount
  useEffect(() => {
    scanTables();
    return () => {
      clearTableHighlight();
    };
  }, [scanTables]);

  // Handle Locate/Highlight
  const handleLocateTable = (table: CapturedTable) => {
    highlightTableElement(table, document);
  };

  // Handle Download
  const handleDownload = (table: CapturedTable) => {
    downloadTableFile(table, format);
  };

  // Handle Copy
  const handleCopy = async (table: CapturedTable) => {
    const success = await copyTableData(table, format);
    if (success) {
      setCopiedTableId(table.id);
      setTimeout(() => {
        setCopiedTableId((prev) => (prev === table.id ? null : prev));
      }, 1800);
    }
  };

  // Toggle table preview accordion
  const toggleExpand = (id: string) => {
    setExpandedTableId((prev) => (prev === id ? null : id));
  };

  const formats: { id: TableExportFormat; label: string }[] = [
    { id: 'csv', label: 'CSV' },
    { id: 'tsv', label: 'TSV' },
    { id: 'json', label: 'JSON' },
    { id: 'markdown', label: 'Markdown' },
  ];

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
              background: '#1c1d22',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TableCaptureIcon size={16} color="#84cc16" />
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc', letterSpacing: '-0.01em' }}>
            Table Capture
          </span>
        </div>

        {/* Right: Pin & Close Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin' : 'Pin'}
              style={{
                background: isPinned ? 'rgba(132, 204, 22, 0.15)' : 'transparent',
                border: isPinned ? '1px solid rgba(132, 204, 22, 0.35)' : 'none',
                color: isPinned ? '#84cc16' : '#94a3b8',
                borderRadius: 6,
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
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

      {/* ================= 2. CONTROLS SUB-HEADER ================= */}
      <div
        style={{
          padding: '12px 14px 10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
        }}
      >
        {/* Format Selector Pills (CSV, TSV, JSON, Markdown) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: '#1c1d22',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 20,
            padding: 3,
            gap: 2,
          }}
        >
          {formats.map((fmt) => {
            const isSelected = format === fmt.id;
            return (
              <button
                key={fmt.id}
                onClick={() => setFormat(fmt.id)}
                style={{
                  height: 26,
                  padding: '0 12px',
                  borderRadius: 14,
                  border: isSelected ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid transparent',
                  background: isSelected ? '#2c2d33' : 'transparent',
                  color: isSelected ? '#ffffff' : '#94a3b8',
                  fontSize: 12,
                  fontWeight: isSelected ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.color = '#ffffff';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.color = '#94a3b8';
                  }
                }}
              >
                {fmt.label}
              </button>
            );
          })}
        </div>

        {/* Circular Rescan / Reload Button */}
        <button
          onClick={scanTables}
          disabled={isLoading}
          title="Rescan tables on page"
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: '#1c1d22',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            if (!isLoading) {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = '#2c2d33';
            }
          }}
          onMouseLeave={(e) => {
            if (!isLoading) {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = '#1c1d22';
            }
          }}
        >
          <RotateCcw
            size={14}
            style={{
              transition: 'transform 0.4s ease',
              transform: isLoading ? 'rotate(180deg)' : 'none',
            }}
          />
        </button>
      </div>

      {/* ================= 3. MAIN CARD CONTAINER ================= */}
      <div
        style={{
          flex: 1,
          padding: '0 14px 14px 14px',
          overflowY: 'auto',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            background: '#18191d',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            borderRadius: 14,
            padding: 14,
            minHeight: tables.length === 0 ? 220 : 'auto',
            display: 'flex',
            flexDirection: 'column',
            boxSizing: 'border-box',
          }}
        >
          {/* STATE A: TABLES FOUND (Screenshot 2) */}
          {tables.length > 0 ? (
            <>
              {/* Tables Section Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>Tables</span>
                <span
                  style={{
                    background: '#24252b',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    color: '#94a3b8',
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: 10,
                  }}
                >
                  {tables.length}
                </span>
              </div>

              {/* Table Rows List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {tables.map((table) => {
                  const isExpanded = expandedTableId === table.id;
                  const isCopied = copiedTableId === table.id;

                  return (
                    <div
                      key={table.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: 10,
                        background: isExpanded ? 'rgba(255, 255, 255, 0.03)' : 'transparent',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      {/* Row Item Header */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '6px 4px',
                        }}
                      >
                        {/* Left: Expand Accordion Button + Title & Metadata */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <button
                            onClick={() => toggleExpand(table.id)}
                            title={isExpanded ? 'Collapse preview' : 'Expand preview'}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 7,
                              background: '#24252b',
                              border: '1px solid rgba(255, 255, 255, 0.06)',
                              color: '#94a3b8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              flexShrink: 0,
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = '#ffffff';
                              e.currentTarget.style.background = '#2e3037';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = '#94a3b8';
                              e.currentTarget.style.background = '#24252b';
                            }}
                          >
                            <ChevronRight
                              size={14}
                              style={{
                                transform: isExpanded ? 'rotate(90deg)' : 'none',
                                transition: 'transform 0.15s ease',
                              }}
                            />
                          </button>

                          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                            <span
                              title={table.displayName}
                              style={{
                                fontSize: 13,
                                fontWeight: 500,
                                color: '#f1f5f9',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                maxWidth: 170,
                              }}
                            >
                              {table.displayName}
                            </span>
                            <span
                              style={{
                                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                                fontSize: 11,
                                color: '#64748b',
                              }}
                            >
                              {table.rowCount} rows × {table.colCount} cols
                            </span>
                          </div>
                        </div>

                        {/* Right: Action Buttons (Locate, Download, Copy) */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          {/* 1. Locate / Crosshair */}
                          <button
                            onClick={() => handleLocateTable(table)}
                            title="Locate and highlight table on page"
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              background: '#24252b',
                              border: '1px solid rgba(255, 255, 255, 0.06)',
                              color: '#94a3b8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = '#84cc16';
                              e.currentTarget.style.borderColor = 'rgba(132, 204, 22, 0.4)';
                              e.currentTarget.style.background = '#2e3037';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = '#94a3b8';
                              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)';
                              e.currentTarget.style.background = '#24252b';
                            }}
                          >
                            <Crosshair size={13} />
                          </button>

                          {/* 2. Download */}
                          <button
                            onClick={() => handleDownload(table)}
                            title={`Download as ${format.toUpperCase()}`}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              background: '#24252b',
                              border: '1px solid rgba(255, 255, 255, 0.06)',
                              color: '#94a3b8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = '#ffffff';
                              e.currentTarget.style.background = '#2e3037';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = '#94a3b8';
                              e.currentTarget.style.background = '#24252b';
                            }}
                          >
                            <Download size={13} />
                          </button>

                          {/* 3. Copy */}
                          <button
                            onClick={() => handleCopy(table)}
                            title={`Copy ${format.toUpperCase()} to clipboard`}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              background: isCopied ? 'rgba(34, 197, 94, 0.15)' : '#24252b',
                              border: isCopied ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 255, 255, 0.06)',
                              color: isCopied ? '#22c55e' : '#94a3b8',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              if (!isCopied) {
                                e.currentTarget.style.color = '#ffffff';
                                e.currentTarget.style.background = '#2e3037';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isCopied) {
                                e.currentTarget.style.color = '#94a3b8';
                                e.currentTarget.style.background = '#24252b';
                              }
                            }}
                          >
                            {isCopied ? <Check size={13} /> : <Copy size={13} />}
                          </button>
                        </div>
                      </div>

                      {/* Expandable Mini Spreadsheet Preview */}
                      {isExpanded && (
                        <div
                          style={{
                            margin: '6px 4px 10px 4px',
                            background: '#121316',
                            border: '1px solid rgba(255, 255, 255, 0.07)',
                            borderRadius: 8,
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              maxHeight: 220,
                              overflow: 'auto',
                            }}
                          >
                            <table
                              style={{
                                width: '100%',
                                borderCollapse: 'collapse',
                                fontSize: 11,
                                textAlign: 'left',
                              }}
                            >
                              <thead>
                                <tr style={{ background: '#1c1d22' }}>
                                  {table.headers.map((h, i) => (
                                    <th
                                      key={i}
                                      style={{
                                        padding: '6px 8px',
                                        color: '#cbd5e1',
                                        fontWeight: 600,
                                        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {table.rows.slice(0, 50).map((row, rIdx) => (
                                  <tr
                                    key={rIdx}
                                    style={{
                                      background: rIdx % 2 === 0 ? 'transparent' : 'rgba(255, 255, 255, 0.015)',
                                      borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                                    }}
                                  >
                                    {row.map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        style={{
                                          padding: '5px 8px',
                                          color: '#94a3b8',
                                          whiteSpace: 'nowrap',
                                          maxWidth: 160,
                                          overflow: 'hidden',
                                          textOverflow: 'ellipsis',
                                        }}
                                      >
                                        {cell || '—'}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          {table.rows.length > 50 && (
                            <div
                              style={{
                                padding: '4px 8px',
                                fontSize: 10,
                                color: '#64748b',
                                background: '#18191d',
                                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                                textAlign: 'center',
                              }}
                            >
                              Showing first 50 rows of {table.rowCount}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* STATE B: NO TABLES FOUND (Screenshot 3) */
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px 16px',
                textAlign: 'center',
              }}
            >
              {/* Muted Center Table Icon Badge */}
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: '#24252b',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 12,
                }}
              >
                <TableCaptureIcon size={22} color="#64748b" />
              </div>

              {/* Title */}
              <div
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: '#f8fafc',
                  marginBottom: 4,
                }}
              >
                No tables found
              </div>

              {/* Subtitle */}
              <div
                style={{
                  fontSize: 12,
                  color: '#94a3b8',
                  lineHeight: 1.4,
                }}
              >
                Rescan after dynamic content loads.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
