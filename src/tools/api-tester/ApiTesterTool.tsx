import React, { useState, useEffect, useRef } from 'react';
import {
  Pin,
  X,
  Send,
  Clock,
  Link as LinkIcon,
  FolderCode,
  Code2,
  ChevronDown,
  Plus,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { ApiTesterIcon } from './ApiTesterIcon';
import {
  HttpMethod,
  KeyValueParam,
  BodyType,
  ApiRequest,
  ApiResponse,
  ApiHistoryItem,
  DEFAULT_API_REQUEST,
} from './types';
import {
  getMethodColor,
  getStatusBadgeColor,
  formatBytes,
  buildFullUrl,
  parseUrlParams,
  validateJson,
  formatJson,
  executeApiRequest,
  loadApiHistory,
  saveApiHistory,
  clearApiHistory,
} from './apiTesterEngine';

interface ApiTesterToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const ApiTesterTool: React.FC<ApiTesterToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  // Request Configuration
  const [method, setMethod] = useState<HttpMethod>('GET');
  const [url, setUrl] = useState<string>('https://kitsu.io/api/edge/anime?page[limit]=5');
  const [params, setParams] = useState<KeyValueParam[]>([]);
  const [headers, setHeaders] = useState<KeyValueParam[]>([
    { id: 'h-1', key: 'Accept', value: 'application/vnd.api+json', enabled: true },
  ]);
  const [bodyType, setBodyType] = useState<BodyType>('none');
  const [bodyContent, setBodyContent] = useState<string>('{\n  \n}');

  // Active Request Tab (params, headers, body)
  const [activeReqTab, setActiveReqTab] = useState<'params' | 'headers' | 'body'>('params');

  // Method dropdown open state
  const [isMethodDropdownOpen, setIsMethodDropdownOpen] = useState<boolean>(false);

  // History popover open state
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [history, setHistory] = useState<ApiHistoryItem[]>([]);

  // Response State
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<ApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeResTab, setActiveResTab] = useState<'body' | 'headers' | 'raw'>('body');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  const methodDropdownRef = useRef<HTMLDivElement | null>(null);
  const historyPopoverRef = useRef<HTMLDivElement | null>(null);

  // Initialize history and parse initial URL params
  useEffect(() => {
    setHistory(loadApiHistory());
    const parsed = parseUrlParams(url);
    if (parsed.params.length > 0) {
      setParams(parsed.params);
    }
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (methodDropdownRef.current && !methodDropdownRef.current.contains(e.target as Node)) {
        setIsMethodDropdownOpen(false);
      }
      if (historyPopoverRef.current && !historyPopoverRef.current.contains(e.target as Node)) {
        setIsHistoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Update query params when URL is edited directly
  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl);
    const parsed = parseUrlParams(newUrl);
    setParams(parsed.params);
  };

  // Add Parameter Row
  const handleAddParam = () => {
    const newParam: KeyValueParam = {
      id: `param-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      key: '',
      value: '',
      enabled: true,
    };
    const updated = [...params, newParam];
    setParams(updated);
    setUrl(buildFullUrl(url.split('?')[0], updated));
  };

  // Update Parameter Row
  const handleUpdateParam = (id: string, field: 'key' | 'value' | 'enabled', val: any) => {
    const updated = params.map((p) => (p.id === id ? { ...p, [field]: val } : p));
    setParams(updated);
    setUrl(buildFullUrl(url.split('?')[0], updated));
  };

  // Remove Parameter Row
  const handleRemoveParam = (id: string) => {
    const updated = params.filter((p) => p.id !== id);
    setParams(updated);
    setUrl(buildFullUrl(url.split('?')[0], updated));
  };

  // Add Header Row
  const handleAddHeader = () => {
    const newHeader: KeyValueParam = {
      id: `hdr-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      key: '',
      value: '',
      enabled: true,
    };
    setHeaders([...headers, newHeader]);
  };

  // Update Header Row
  const handleUpdateHeader = (id: string, field: 'key' | 'value' | 'enabled', val: any) => {
    setHeaders(headers.map((h) => (h.id === id ? { ...h, [field]: val } : h)));
  };

  // Remove Header Row
  const handleRemoveHeader = (id: string) => {
    setHeaders(headers.filter((h) => h.id !== id));
  };

  // Format Body JSON
  const handleFormatJson = () => {
    setBodyContent(formatJson(bodyContent));
  };

  // Execute Request
  const handleSendRequest = async () => {
    if (!url.trim()) return;
    setIsLoading(true);
    setError(null);
    setResponse(null);

    const req: ApiRequest = {
      method,
      url,
      params,
      headers,
      bodyType,
      bodyContent,
    };

    try {
      const res = await executeApiRequest(req);
      setResponse(res);

      // Save to history
      const historyItem: ApiHistoryItem = {
        id: `hist-${Date.now()}`,
        timestamp: Date.now(),
        method,
        url,
        status: res.status,
        timeMs: res.timeMs,
        params,
        headers,
        bodyType,
        bodyContent,
      };
      saveApiHistory(historyItem);
      setHistory(loadApiHistory());
    } catch (err: any) {
      setError(err?.message || 'Network request failed');
    } finally {
      setIsLoading(false);
    }
  };

  // Load Request from History
  const handleLoadFromHistory = (item: ApiHistoryItem) => {
    setMethod(item.method);
    setUrl(item.url);
    setParams(item.params || []);
    setHeaders(item.headers || []);
    setBodyType(item.bodyType || 'none');
    setBodyContent(item.bodyContent || '');
    setIsHistoryOpen(false);
  };

  // Copy Response Body
  const handleCopyResponse = () => {
    if (!response) return;
    const textToCopy = activeResTab === 'headers'
      ? response.headers.map(([k, v]) => `${k}: ${v}`).join('\n')
      : response.data;

    navigator.clipboard.writeText(textToCopy);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const methods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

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
        {/* Left: Icon Badge + Title */}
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
            <ApiTesterIcon size={16} stroke="#fb7185" />
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc', letterSpacing: '-0.01em' }}>
            API Tester
          </span>
        </div>

        {/* Right: Pin & Close Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin' : 'Pin'}
              style={{
                background: isPinned ? 'rgba(251, 113, 133, 0.15)' : 'transparent',
                border: isPinned ? '1px solid rgba(251, 113, 133, 0.35)' : 'none',
                color: isPinned ? '#fb7185' : '#94a3b8',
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
        {/* REQUEST BAR ROW (Method + URL + Send + History) matching Screenshot 2 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
          {/* Method Dropdown Selector */}
          <div ref={methodDropdownRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setIsMethodDropdownOpen((prev) => !prev)}
              style={{
                height: 36,
                padding: '0 10px',
                borderRadius: 8,
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: getMethodColor(method) }}>
                {method}
              </span>
              <ChevronDown size={13} color={getMethodColor(method)} />
            </button>

            {/* Dropdown Menu */}
            {isMethodDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 4px)',
                  left: 0,
                  zIndex: 100,
                  background: '#1c1d22',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 8,
                  padding: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                  minWidth: 100,
                }}
              >
                {methods.map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      setMethod(m);
                      setIsMethodDropdownOpen(false);
                    }}
                    style={{
                      height: 28,
                      padding: '0 8px',
                      borderRadius: 6,
                      background: method === m ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      fontSize: 12,
                      fontWeight: 700,
                      color: getMethodColor(m),
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                    }}
                    onMouseLeave={(e) => {
                      if (method !== m) e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* URL Input */}
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              value={url}
              onChange={(e) => handleUrlChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSendRequest();
                }
              }}
              placeholder="https://api.example.com/v1"
              style={{
                width: '100%',
                height: 36,
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 8,
                padding: '0 12px',
                color: '#f8fafc',
                fontSize: 12,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = '#3b82f6';
                e.currentTarget.style.boxShadow = '0 0 0 2px rgba(59, 130, 246, 0.25)';
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            />
          </div>

          {/* Send Request Button (White circular pill button matching Screenshot 2) */}
          <button
            onClick={handleSendRequest}
            disabled={isLoading || !url.trim()}
            title="Send Request (Enter)"
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: '#ffffff',
              border: 'none',
              color: '#0f172a',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: isLoading || !url.trim() ? 'not-allowed' : 'pointer',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (!isLoading && url.trim()) {
                e.currentTarget.style.transform = 'scale(1.05)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            {isLoading ? (
              <RotateCcw size={15} style={{ animation: 'spin 0.8s linear infinite' }} />
            ) : (
              <Send size={15} />
            )}
          </button>

          {/* History Button (Clock Icon button matching Screenshot 2) */}
          <div ref={historyPopoverRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setIsHistoryOpen((prev) => !prev)}
              title="Request History"
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: isHistoryOpen ? '#2c2d33' : '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: isHistoryOpen ? '#ffffff' : '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = '#2c2d33';
              }}
              onMouseLeave={(e) => {
                if (!isHistoryOpen) {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = '#1c1d22';
                }
              }}
            >
              <Clock size={15} />
            </button>

            {/* History Popover Panel */}
            {isHistoryOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  zIndex: 100,
                  background: '#1c1d22',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 10,
                  padding: 8,
                  width: 300,
                  maxHeight: 320,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  boxShadow: '0 12px 32px rgba(0,0,0,0.7)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 6px 8px 6px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8' }}>Recent Requests</span>
                  {history.length > 0 && (
                    <button
                      onClick={() => {
                        clearApiHistory();
                        setHistory([]);
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#ef4444',
                        fontSize: 10,
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    >
                      Clear
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <div style={{ padding: '16px 8px', textAlign: 'center', fontSize: 11, color: '#64748b' }}>
                    No recent requests
                  </div>
                ) : (
                  history.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => handleLoadFromHistory(item)}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 6,
                        background: 'transparent',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        textAlign: 'left',
                        gap: 8,
                        transition: 'background 0.1s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: getMethodColor(item.method) }}>
                          {item.method}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            color: '#cbd5e1',
                            fontFamily: 'monospace',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.url}
                        </span>
                      </div>
                      {item.status && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            color: getStatusBadgeColor(item.status).text,
                          }}
                        >
                          {item.status}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* REQUEST TABS (Params, Headers, Body) matching Screenshot 2 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: '#1c1d22',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 20,
            padding: 3,
            gap: 2,
            alignSelf: 'flex-start',
          }}
        >
          {/* Params Tab */}
          <button
            onClick={() => setActiveReqTab('params')}
            style={{
              height: 26,
              padding: '0 12px',
              borderRadius: 14,
              border: activeReqTab === 'params' ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid transparent',
              background: activeReqTab === 'params' ? '#2c2d33' : 'transparent',
              color: activeReqTab === 'params' ? '#ffffff' : '#94a3b8',
              fontSize: 12,
              fontWeight: activeReqTab === 'params' ? 600 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.12s ease',
            }}
          >
            <LinkIcon size={12} />
            <span>Params</span>
            {params.length > 0 && (
              <span style={{ fontSize: 10, color: '#64748b' }}>({params.length})</span>
            )}
          </button>

          {/* Headers Tab */}
          <button
            onClick={() => setActiveReqTab('headers')}
            style={{
              height: 26,
              padding: '0 12px',
              borderRadius: 14,
              border: activeReqTab === 'headers' ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid transparent',
              background: activeReqTab === 'headers' ? '#2c2d33' : 'transparent',
              color: activeReqTab === 'headers' ? '#ffffff' : '#94a3b8',
              fontSize: 12,
              fontWeight: activeReqTab === 'headers' ? 600 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.12s ease',
            }}
          >
            <FolderCode size={12} />
            <span>Headers</span>
            {headers.length > 0 && (
              <span style={{ fontSize: 10, color: '#64748b' }}>({headers.length})</span>
            )}
          </button>

          {/* Body Tab */}
          <button
            onClick={() => setActiveReqTab('body')}
            style={{
              height: 26,
              padding: '0 12px',
              borderRadius: 14,
              border: activeReqTab === 'body' ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid transparent',
              background: activeReqTab === 'body' ? '#2c2d33' : 'transparent',
              color: activeReqTab === 'body' ? '#ffffff' : '#94a3b8',
              fontSize: 12,
              fontWeight: activeReqTab === 'body' ? 600 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.12s ease',
            }}
          >
            <Code2 size={12} />
            <span>Body</span>
          </button>
        </div>

        {/* TAB 1: PARAMS CONTENT */}
        {activeReqTab === 'params' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {params.map((param) => (
              <div key={param.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="text"
                  placeholder="Key"
                  value={param.key}
                  onChange={(e) => handleUpdateParam(param.id, 'key', e.target.value)}
                  style={{
                    flex: 1,
                    height: 32,
                    background: '#1c1d22',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 6,
                    padding: '0 10px',
                    color: '#f8fafc',
                    fontSize: 12,
                    outline: 'none',
                  }}
                />
                <input
                  type="text"
                  placeholder="Value"
                  value={param.value}
                  onChange={(e) => handleUpdateParam(param.id, 'value', e.target.value)}
                  style={{
                    flex: 1,
                    height: 32,
                    background: '#1c1d22',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 6,
                    padding: '0 10px',
                    color: '#f8fafc',
                    fontSize: 12,
                    outline: 'none',
                  }}
                />
                <button
                  onClick={() => handleRemoveParam(param.id)}
                  title="Remove parameter"
                  style={{
                    width: 28,
                    height: 28,
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    borderRadius: 4,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                >
                  <X size={14} />
                </button>
              </div>
            ))}

            <button
              onClick={handleAddParam}
              style={{
                alignSelf: 'flex-start',
                height: 30,
                padding: '0 12px',
                borderRadius: 6,
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94a3b8',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                cursor: 'pointer',
                marginTop: 2,
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = '#2c2d33';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = '#1c1d22';
              }}
            >
              <Plus size={13} />
              <span>Add parameter</span>
            </button>
          </div>
        )}

        {/* TAB 2: HEADERS CONTENT */}
        {activeReqTab === 'headers' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {headers.map((header) => (
              <div key={header.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="text"
                  placeholder="Key"
                  value={header.key}
                  onChange={(e) => handleUpdateHeader(header.id, 'key', e.target.value)}
                  style={{
                    flex: 1,
                    height: 32,
                    background: '#1c1d22',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 6,
                    padding: '0 10px',
                    color: '#f8fafc',
                    fontSize: 12,
                    outline: 'none',
                  }}
                />
                <input
                  type="text"
                  placeholder="Value"
                  value={header.value}
                  onChange={(e) => handleUpdateHeader(header.id, 'value', e.target.value)}
                  style={{
                    flex: 1,
                    height: 32,
                    background: '#1c1d22',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 6,
                    padding: '0 10px',
                    color: '#f8fafc',
                    fontSize: 12,
                    outline: 'none',
                  }}
                />
                <button
                  onClick={() => handleRemoveHeader(header.id)}
                  title="Remove header"
                  style={{
                    width: 28,
                    height: 28,
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    borderRadius: 4,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                >
                  <X size={14} />
                </button>
              </div>
            ))}

            <button
              onClick={handleAddHeader}
              style={{
                alignSelf: 'flex-start',
                height: 30,
                padding: '0 12px',
                borderRadius: 6,
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94a3b8',
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                cursor: 'pointer',
                marginTop: 2,
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = '#2c2d33';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = '#1c1d22';
              }}
            >
              <Plus size={13} />
              <span>Add header</span>
            </button>
          </div>
        )}

        {/* TAB 3: BODY CONTENT */}
        {activeReqTab === 'body' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              {/* Body Type Pills */}
              <div style={{ display: 'flex', gap: 4 }}>
                {(['none', 'json', 'raw', 'urlencoded'] as BodyType[]).map((bt) => (
                  <button
                    key={bt}
                    onClick={() => setBodyType(bt)}
                    style={{
                      height: 24,
                      padding: '0 8px',
                      borderRadius: 4,
                      border: 'none',
                      background: bodyType === bt ? '#2c2d33' : 'transparent',
                      color: bodyType === bt ? '#ffffff' : '#94a3b8',
                      fontSize: 11,
                      fontWeight: bodyType === bt ? 600 : 400,
                      cursor: 'pointer',
                      textTransform: bt === 'json' ? 'uppercase' : 'capitalize',
                    }}
                  >
                    {bt}
                  </button>
                ))}
              </div>

              {bodyType === 'json' && (
                <button
                  onClick={handleFormatJson}
                  title="Format JSON"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#3b82f6',
                    fontSize: 11,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  <Sparkles size={11} />
                  <span>Format</span>
                </button>
              )}
            </div>

            {bodyType !== 'none' && (
              <textarea
                value={bodyContent}
                onChange={(e) => setBodyContent(e.target.value)}
                placeholder={bodyType === 'json' ? '{\n  "key": "value"\n}' : 'Request body content...'}
                rows={5}
                style={{
                  width: '100%',
                  background: '#121316',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 6,
                  padding: 8,
                  color: '#f8fafc',
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  fontSize: 11,
                  lineHeight: 1.45,
                  resize: 'vertical',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            )}
          </div>
        )}

        {/* ERROR MESSAGE (if request failed) */}
        {error && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: 8,
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#fca5a5',
              fontSize: 12,
              lineHeight: 1.4,
            }}
          >
            <strong>Request Error:</strong> {error}
          </div>
        )}

        {/* ================= 3. RESPONSE DETAILS CARD (Screenshot 3) ================= */}
        {response && (
          <div
            style={{
              background: '#18191d',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 12,
              padding: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              boxSizing: 'border-box',
            }}
          >
            {/* Top Status & Metrics Row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* Status Code Badge (e.g. 404 in yellow) */}
                <span
                  style={{
                    background: getStatusBadgeColor(response.status).bg,
                    border: `1px solid ${getStatusBadgeColor(response.status).border}`,
                    color: getStatusBadgeColor(response.status).text,
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 6,
                  }}
                >
                  {response.status}
                </span>

                {/* Response Metrics (Time & Size matching Screenshot 3: ⏱ 423ms · 53 B) */}
                <span
                  style={{
                    fontSize: 11,
                    color: '#94a3b8',
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  }}
                >
                  ⏱ {response.timeMs}ms &nbsp;·&nbsp; {formatBytes(response.sizeBytes)}
                </span>
              </div>

              {/* Copy Response Button */}
              <button
                onClick={handleCopyResponse}
                title="Copy response to clipboard"
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: '50%',
                  background: isCopied ? 'rgba(34, 197, 94, 0.15)' : '#24252a',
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
                    e.currentTarget.style.background = '#24252a';
                  }
                }}
              >
                {isCopied ? <Check size={13} /> : <Copy size={13} />}
              </button>
            </div>

            {/* Response Section Tabs (Body, Headers [count], Raw) matching Screenshot 3 */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 20,
                padding: 3,
                gap: 2,
                alignSelf: 'flex-start',
              }}
            >
              {/* Body Tab */}
              <button
                onClick={() => setActiveResTab('body')}
                style={{
                  height: 24,
                  padding: '0 12px',
                  borderRadius: 12,
                  border: activeResTab === 'body' ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid transparent',
                  background: activeResTab === 'body' ? '#2c2d33' : 'transparent',
                  color: activeResTab === 'body' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: activeResTab === 'body' ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                Body
              </button>

              {/* Headers Tab */}
              <button
                onClick={() => setActiveResTab('headers')}
                style={{
                  height: 24,
                  padding: '0 10px',
                  borderRadius: 12,
                  border: activeResTab === 'headers' ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid transparent',
                  background: activeResTab === 'headers' ? '#2c2d33' : 'transparent',
                  color: activeResTab === 'headers' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: activeResTab === 'headers' ? 600 : 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  transition: 'all 0.12s ease',
                }}
              >
                <span>Headers</span>
                <span
                  style={{
                    background: '#24252b',
                    color: '#94a3b8',
                    fontSize: 10,
                    fontWeight: 600,
                    padding: '1px 5px',
                    borderRadius: 8,
                  }}
                >
                  {response.headers.length}
                </span>
              </button>

              {/* Raw Tab */}
              <button
                onClick={() => setActiveResTab('raw')}
                style={{
                  height: 24,
                  padding: '0 12px',
                  borderRadius: 12,
                  border: activeResTab === 'raw' ? '1px solid rgba(255, 255, 255, 0.12)' : '1px solid transparent',
                  background: activeResTab === 'raw' ? '#2c2d33' : 'transparent',
                  color: activeResTab === 'raw' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: activeResTab === 'raw' ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                Raw
              </button>
            </div>

            {/* Response Viewer Area */}
            <div
              style={{
                background: '#121316',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 8,
                padding: '10px 12px',
                maxHeight: 240,
                overflow: 'auto',
                boxSizing: 'border-box',
              }}
            >
              {activeResTab === 'body' && (
                <pre
                  style={{
                    margin: 0,
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    fontSize: 11.5,
                    lineHeight: 1.5,
                    color: '#e2e8f0',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {response.isJson ? formatJson(response.data) : response.data || '(empty response body)'}
                </pre>
              )}

              {activeResTab === 'headers' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {response.headers.map(([key, val], idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        fontSize: 11,
                        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                        lineHeight: 1.4,
                      }}
                    >
                      <span style={{ color: '#94a3b8', fontWeight: 600, minWidth: 120 }}>{key}:</span>
                      <span style={{ color: '#cbd5e1', wordBreak: 'break-all' }}>{val}</span>
                    </div>
                  ))}
                </div>
              )}

              {activeResTab === 'raw' && (
                <pre
                  style={{
                    margin: 0,
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    fontSize: 11,
                    lineHeight: 1.4,
                    color: '#cbd5e1',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                  }}
                >
                  {response.data || '(empty)'}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
