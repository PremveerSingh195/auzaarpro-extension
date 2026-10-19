import React, { useState, useEffect, useMemo } from 'react';
import {
  Pin,
  X,
  Search,
  RotateCcw,
  Code,
  Download,
  Plus,
  Lock,
  ChevronRight,
  Trash2,
  Check,
  Slash,
} from 'lucide-react';
import { CookieEditorIcon } from './CookieEditorIcon';
import { CookieItem, CookieFormData, SameSiteOption, ExpiresOption } from './types';
import {
  fetchCookies,
  saveCookie,
  deleteCookie,
  formatExpiryLabel,
  exportCookiesAsJson,
  exportCookiesAsNetscapeTxt,
  downloadFile,
} from './cookieEngine';

interface CookieEditorToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const CookieEditorTool: React.FC<CookieEditorToolProps> = ({
  onClose,
  isPinned = true,
  onTogglePin,
}) => {
  const [cookies, setCookies] = useState<CookieItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [pageUrl, setPageUrl] = useState<string>('');
  const [currentHostname, setCurrentHostname] = useState<string>('');

  // Form states (for creating new or editing existing cookie)
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingCookie, setEditingCookie] = useState<CookieItem | null>(null);
  const [formData, setFormData] = useState<CookieFormData>({
    name: '',
    domain: '',
    value: '',
    path: '/',
    sameSite: 'Lax',
    expiresType: 'Session',
    expirationDateStr: '',
    secure: false,
    httpOnly: false,
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Load cookies on mount
  const loadCookies = async () => {
    setIsLoading(true);
    let targetUrl = window.location?.href || 'https://example.com';
    let hostname = window.location?.hostname || 'example.com';

    // If query tabs available, get active tab URL
    if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
      try {
        const tabs = await new Promise<chrome.tabs.Tab[]>((resolve) =>
          chrome.tabs.query({ active: true, currentWindow: true }, resolve)
        );
        if (tabs[0]?.url) {
          targetUrl = tabs[0].url;
          hostname = new URL(targetUrl).hostname;
        }
      } catch {}
    }

    setPageUrl(targetUrl);
    setCurrentHostname(hostname);

    try {
      const list = await fetchCookies(targetUrl);
      setCookies(list);
    } catch (err) {
      console.error('[Cookie Editor] Load error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCookies();
  }, []);

  // Filter cookies
  const filteredCookies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return cookies;
    return cookies.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.value.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q)
    );
  }, [cookies, searchQuery]);

  // Open "New cookie" form
  const handleOpenNewForm = () => {
    setEditingCookie(null);
    setFormError(null);
    setFormData({
      name: '',
      domain: currentHostname || window.location?.hostname || '',
      value: '',
      path: '/',
      sameSite: 'Lax',
      expiresType: 'Session',
      expirationDateStr: new Date(Date.now() + 86400 * 30 * 1000).toISOString().slice(0, 16),
      secure: pageUrl.startsWith('https://'),
      httpOnly: false,
    });
    setIsFormOpen(true);
  };

  // Open "Edit cookie" form
  const handleOpenEditForm = (c: CookieItem) => {
    setEditingCookie(c);
    setFormError(null);

    let sameSiteOpt: SameSiteOption = 'Lax';
    if (c.sameSite === 'strict') sameSiteOpt = 'Strict';
    else if (c.sameSite === 'no_restriction') sameSiteOpt = 'None';
    else if (c.sameSite === 'unspecified') sameSiteOpt = 'Unspecified';

    const expiresOpt: ExpiresOption = c.session || !c.expirationDate ? 'Session' : 'On date';
    const dateStr = c.expirationDate
      ? new Date(c.expirationDate * 1000).toISOString().slice(0, 16)
      : new Date(Date.now() + 86400 * 30 * 1000).toISOString().slice(0, 16);

    setFormData({
      name: c.name,
      domain: c.domain,
      value: c.value,
      path: c.path || '/',
      sameSite: sameSiteOpt,
      expiresType: expiresOpt,
      expirationDateStr: dateStr,
      secure: c.secure,
      httpOnly: c.httpOnly,
    });
    setIsFormOpen(true);
  };

  // Close form
  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingCookie(null);
    setFormError(null);
  };

  // Submit form (Create or Update)
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('Cookie name is required');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      const res = await saveCookie(formData, pageUrl);
      if (res.success) {
        setIsFormOpen(false);
        setEditingCookie(null);
        await loadCookies();
      } else {
        setFormError(res.error || 'Failed to save cookie');
      }
    } catch (err: any) {
      setFormError(err?.message || 'Error saving cookie');
    } finally {
      setIsSaving(false);
    }
  };

  // Delete current editing cookie
  const handleDeleteEditingCookie = async () => {
    if (!editingCookie) return;
    setIsSaving(true);
    try {
      const res = await deleteCookie(editingCookie, pageUrl);
      if (res.success) {
        setIsFormOpen(false);
        setEditingCookie(null);
        await loadCookies();
      } else {
        setFormError(res.error || 'Failed to delete cookie');
      }
    } catch (err: any) {
      setFormError(err?.message || 'Error deleting cookie');
    } finally {
      setIsSaving(false);
    }
  };

  // Export handlers
  const handleExportJson = () => {
    const jsonStr = exportCookiesAsJson(cookies);
    downloadFile(jsonStr, `cookies_${currentHostname || 'export'}.json`, 'application/json');
  };

  const handleExportTxt = () => {
    const netscapeStr = exportCookiesAsNetscapeTxt(cookies);
    downloadFile(netscapeStr, `cookies_${currentHostname || 'export'}.txt`, 'text/plain');
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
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
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#16181d',
          flexShrink: 0,
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: 'rgba(251, 146, 60, 0.12)',
              border: '1px solid rgba(251, 146, 60, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fb923c',
            }}
          >
            <CookieEditorIcon size={16} color="#fb923c" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em', color: '#fff' }}>
              Cookie Editor
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin Panel' : 'Pin Panel'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: 'none',
                background: isPinned ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                color: isPinned ? '#38bdf8' : '#94a3b8',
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
            title="Close Panel"
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              border: 'none',
              background: 'transparent',
              color: '#94a3b8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* 2. Search & Refresh Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '12px 16px 8px 16px',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            flex: 1,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <Search
            size={14}
            color="#64748b"
            style={{ position: 'absolute', left: 10, pointerEvents: 'none' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by name, value, or domain..."
            style={{
              width: '100%',
              boxSizing: 'border-box',
              background: '#191b22',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 8,
              padding: '8px 12px 8px 32px',
              fontSize: 12.5,
              color: '#f8fafc',
              outline: 'none',
              transition: 'border-color 0.15s ease',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = 'rgba(251, 146, 60, 0.5)')}
            onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)')}
          />
        </div>

        <button
          onClick={loadCookies}
          title="Refresh cookies"
          disabled={isLoading}
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            border: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.04)',
            color: '#cbd5e1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: isLoading ? 'wait' : 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
          onMouseLeave={(e) => (e.currentTarget.style.color = '#cbd5e1')}
        >
          <RotateCcw
            size={14}
            style={{
              transform: isLoading ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.3s ease',
            }}
          />
        </button>
      </div>

      {/* 3. Stats & Actions Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 16px 10px 16px',
          flexShrink: 0,
        }}
      >
        {/* Count */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>
            {filteredCookies.length}
          </span>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>cookies</span>
        </div>

        {/* Buttons: JSON, TXT, + New */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={handleExportJson}
            title="Export cookies as JSON"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'rgba(255, 255, 255, 0.04)',
              color: '#cbd5e1',
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#cbd5e1')}
          >
            <Code size={13} />
            <span>JSON</span>
          </button>

          <button
            onClick={handleExportTxt}
            title="Export as Netscape cookies.txt"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              background: 'rgba(255, 255, 255, 0.04)',
              color: '#cbd5e1',
              fontSize: 11.5,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#cbd5e1')}
          >
            <Download size={13} />
            <span>TXT</span>
          </button>

          <button
            onClick={handleOpenNewForm}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '5px 12px',
              borderRadius: 9999,
              border: 'none',
              background: '#ffffff',
              color: '#0f172a',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
              transition: 'all 0.15s ease',
            }}
          >
            <Plus size={13} strokeWidth={2.5} />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* 4. Body Content (Form or Cookie List) */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 16px 16px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {/* Form Card (Create / Edit) */}
        {isFormOpen && (
          <form
            onSubmit={handleSubmitForm}
            style={{
              background: '#191b22',
              borderRadius: 12,
              border: '1px solid rgba(251, 146, 60, 0.3)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
              animation: 'auzaar-slide-in 0.15s ease-out',
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>
              {editingCookie ? 'Edit cookie' : 'New cookie'}
            </div>

            {formError && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#f87171',
                  borderRadius: 6,
                  padding: '6px 10px',
                  fontSize: 12,
                }}
              >
                {formError}
              </div>
            )}

            {/* Row 1: Name and Domain */}
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 11.5, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                  Name
                </label>
                <input
                  type="text"
                  placeholder="cookie_name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#141518',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: 8,
                    padding: '7px 10px',
                    fontSize: 12,
                    color: '#fff',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 11.5, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                  Domain
                </label>
                <input
                  type="text"
                  placeholder="example.com"
                  value={formData.domain}
                  onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#141518',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: 8,
                    padding: '7px 10px',
                    fontSize: 12,
                    color: '#fff',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Row 2: Value */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <label style={{ fontSize: 11.5, color: '#94a3b8' }}>Value</label>
                <span style={{ fontSize: 11, color: '#64748b' }}>
                  {new Blob([formData.value]).size} bytes
                </span>
              </div>
              <textarea
                placeholder="value"
                rows={3}
                value={formData.value}
                onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#141518',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 8,
                  padding: '8px 10px',
                  fontSize: 12,
                  fontFamily: "'SF Mono', Monaco, Menlo, monospace",
                  color: '#fff',
                  outline: 'none',
                  resize: 'vertical',
                }}
              />
            </div>

            {/* Row 3: Path */}
            <div>
              <label style={{ fontSize: 11.5, color: '#94a3b8', display: 'block', marginBottom: 4 }}>
                Path
              </label>
              <input
                type="text"
                placeholder="/"
                value={formData.path}
                onChange={(e) => setFormData({ ...formData, path: e.target.value })}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#141518',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 8,
                  padding: '7px 10px',
                  fontSize: 12,
                  color: '#fff',
                  outline: 'none',
                }}
              />
            </div>

            {/* Row 4: SameSite */}
            <div>
              <label style={{ fontSize: 11.5, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                SameSite
              </label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['Lax', 'Strict', 'None', 'Unspecified'] as SameSiteOption[]).map((opt) => (
                  <button
                    type="button"
                    key={opt}
                    onClick={() => setFormData({ ...formData, sameSite: opt })}
                    style={{
                      padding: '4px 12px',
                      borderRadius: 8,
                      border:
                        formData.sameSite === opt
                          ? '1px solid rgba(255, 255, 255, 0.25)'
                          : '1px solid rgba(255, 255, 255, 0.08)',
                      background:
                        formData.sameSite === opt ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                      color: formData.sameSite === opt ? '#ffffff' : '#94a3b8',
                      fontSize: 12,
                      fontWeight: formData.sameSite === opt ? 600 : 400,
                      cursor: 'pointer',
                    }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 5: Expires */}
            <div>
              <label style={{ fontSize: 11.5, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                Expires
              </label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 6 }}>
                {(['Session', 'On date'] as ExpiresOption[]).map((opt) => (
                  <button
                    type="button"
                    key={opt}
                    onClick={() => setFormData({ ...formData, expiresType: opt })}
                    style={{
                      padding: '4px 12px',
                      borderRadius: 8,
                      border:
                        formData.expiresType === opt
                          ? '1px solid rgba(255, 255, 255, 0.25)'
                          : '1px solid rgba(255, 255, 255, 0.08)',
                      background:
                        formData.expiresType === opt
                          ? 'rgba(255, 255, 255, 0.15)'
                          : 'rgba(255, 255, 255, 0.03)',
                      color: formData.expiresType === opt ? '#ffffff' : '#94a3b8',
                      fontSize: 12,
                      fontWeight: formData.expiresType === opt ? 600 : 400,
                      cursor: 'pointer',
                    }}
                  >
                    {opt}
                  </button>
                ))}
              </div>

              {formData.expiresType === 'On date' && (
                <input
                  type="datetime-local"
                  value={formData.expirationDateStr}
                  onChange={(e) => setFormData({ ...formData, expirationDateStr: e.target.value })}
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#141518',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: 8,
                    padding: '7px 10px',
                    fontSize: 12,
                    color: '#fff',
                    outline: 'none',
                  }}
                />
              )}
            </div>

            {/* Row 6: Flags */}
            <div>
              <label style={{ fontSize: 11.5, color: '#94a3b8', display: 'block', marginBottom: 6 }}>
                Flags
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                {/* Secure toggle pill */}
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, secure: !formData.secure })}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 12px',
                    borderRadius: 8,
                    border: formData.secure
                      ? '1px solid rgba(56, 189, 248, 0.4)'
                      : '1px solid rgba(255, 255, 255, 0.08)',
                    background: formData.secure
                      ? 'rgba(56, 189, 248, 0.15)'
                      : 'rgba(255, 255, 255, 0.03)',
                    color: formData.secure ? '#38bdf8' : '#94a3b8',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {formData.secure && <Check size={13} strokeWidth={2.5} />}
                  <span>Secure</span>
                </button>

                {/* HttpOnly toggle pill */}
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, httpOnly: !formData.httpOnly })}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '4px 12px',
                    borderRadius: 8,
                    border: formData.httpOnly
                      ? '1px solid rgba(56, 189, 248, 0.4)'
                      : '1px solid rgba(255, 255, 255, 0.08)',
                    background: formData.httpOnly
                      ? 'rgba(56, 189, 248, 0.15)'
                      : 'rgba(255, 255, 255, 0.03)',
                    color: formData.httpOnly ? '#38bdf8' : '#94a3b8',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {formData.httpOnly && <Check size={13} strokeWidth={2.5} />}
                  <span>HttpOnly</span>
                </button>
              </div>
            </div>

            {/* Actions: Cancel, Save/Create, and Delete if editing */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: editingCookie ? 'space-between' : 'flex-end',
                gap: 8,
                marginTop: 6,
              }}
            >
              {editingCookie && (
                <button
                  type="button"
                  onClick={handleDeleteEditingCookie}
                  disabled={isSaving}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    padding: '6px 12px',
                    borderRadius: 8,
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    background: 'rgba(239, 68, 68, 0.12)',
                    color: '#f87171',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={handleCloseForm}
                  disabled={isSaving}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 8,
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    background: 'rgba(255, 255, 255, 0.05)',
                    color: '#e2e8f0',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    padding: '6px 18px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#ffffff',
                    color: '#0f172a',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: isSaving ? 'wait' : 'pointer',
                    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                  }}
                >
                  {isSaving ? 'Saving...' : editingCookie ? 'Save' : 'Create'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* 5. Cookie List Items */}
        {filteredCookies.length === 0 ? (
          <div
            style={{
              padding: '40px 16px',
              textAlign: 'center',
              color: '#64748b',
              fontSize: 13,
            }}
          >
            No cookies found for this domain
          </div>
        ) : (
          filteredCookies.map((c) => {
            const expiryLabel = formatExpiryLabel(c);
            const isEditing = editingCookie?.name === c.name;

            return (
              <div
                key={`${c.domain}_${c.name}_${c.path}`}
                onClick={() => handleOpenEditForm(c)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: isEditing ? 'rgba(251, 146, 60, 0.1)' : '#191b22',
                  border: isEditing
                    ? '1px solid rgba(251, 146, 60, 0.4)'
                    : '1px solid rgba(255, 255, 255, 0.05)',
                  cursor: 'pointer',
                  gap: 10,
                  transition: 'background 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isEditing) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
                onMouseLeave={(e) => {
                  if (!isEditing) e.currentTarget.style.background = '#191b22';
                }}
              >
                {/* Left: Name and Value */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#ffffff',
                      lineHeight: 1.25,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {c.name}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: '#94a3b8',
                      fontFamily: "'SF Mono', Monaco, Menlo, monospace",
                      marginTop: 2,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {c.value || '(empty)'}
                  </div>
                </div>

                {/* Right Badges */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    flexShrink: 0,
                  }}
                >
                  {/* Secure Padlock */}
                  {c.secure && (
                    <span
                      title="Secure Cookie (HTTPS only)"
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        background: 'rgba(255, 255, 255, 0.05)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#94a3b8',
                      }}
                    >
                      <Lock size={11} />
                    </span>
                  )}

                  {/* HTTP Only Badge */}
                  {c.httpOnly && (
                    <span
                      title="HttpOnly Cookie"
                      style={{
                        padding: '2px 5px',
                        borderRadius: 5,
                        background: 'rgba(255, 255, 255, 0.06)',
                        color: '#cbd5e1',
                        fontSize: 9.5,
                        fontWeight: 700,
                        letterSpacing: '0.02em',
                      }}
                    >
                      HTTP
                    </span>
                  )}

                  {/* SameSite badge: L for Lax, S for Strict, slash circle for None */}
                  {c.sameSite === 'lax' && (
                    <span
                      title="SameSite: Lax"
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        background: 'rgba(255, 255, 255, 0.06)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#cbd5e1',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    >
                      L
                    </span>
                  )}

                  {c.sameSite === 'strict' && (
                    <span
                      title="SameSite: Strict"
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        background: 'rgba(56, 189, 248, 0.15)',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#38bdf8',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    >
                      S
                    </span>
                  )}

                  {(c.sameSite === 'no_restriction' || !c.sameSite) && (
                    <span
                      title="SameSite: None"
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 6,
                        background: 'rgba(255, 255, 255, 0.04)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#facc15',
                      }}
                    >
                      <Slash size={10} style={{ transform: 'rotate(90deg)' }} />
                    </span>
                  )}

                  {/* Expiration Badge */}
                  <span
                    style={{
                      padding: '2px 7px',
                      borderRadius: 6,
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#94a3b8',
                      fontSize: 11,
                      fontWeight: 500,
                    }}
                  >
                    {expiryLabel}
                  </span>

                  {/* Chevron Right */}
                  <ChevronRight size={14} color="#64748b" />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
