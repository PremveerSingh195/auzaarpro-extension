import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Pin,
  X,
  Play,
  RotateCcw,
  Code2,
  Download,
  Search,
  ExternalLink,
  Copy,
  Check,
  Pause,
} from 'lucide-react';
import { BrokenLinkIcon } from './BrokenLinkIcon';
import { CheckedLink, FilterCategory } from './types';
import {
  extractPageLinks,
  checkSingleLink,
  calculateSummary,
  exportLinksToCsv,
  exportLinksToJson,
  downloadFile,
} from './linkCheckerEngine';

interface BrokenLinkCheckerToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const BrokenLinkCheckerTool: React.FC<BrokenLinkCheckerToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [links, setLinks] = useState<CheckedLink[]>([]);
  const [parallelRequests, setParallelRequests] = useState<number>(6);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [hoveredUrlId, setHoveredUrlId] = useState<string | null>(null);

  const abortControllerRef = useRef<boolean>(false);

  // Scan and discover links from current page
  const scanPageLinks = useCallback(() => {
    abortControllerRef.current = true;
    setIsScanning(false);
    try {
      const found = extractPageLinks(document);
      setLinks(found);
    } catch (err) {
      console.warn('[Auzaar Pro] Link scan error:', err);
    }
  }, []);

  // Initial link scan on mount
  useEffect(() => {
    scanPageLinks();
    return () => {
      abortControllerRef.current = true;
    };
  }, [scanPageLinks]);

  // Run Parallel Link Verification
  const startChecking = async () => {
    if (links.length === 0) return;
    setIsScanning(true);
    abortControllerRef.current = false;

    // Reset pending links to pending
    const queue = [...links];
    let currentIndex = 0;

    const worker = async () => {
      while (currentIndex < queue.length) {
        if (abortControllerRef.current) break;
        const index = currentIndex++;
        const target = queue[index];

        // Mark checking
        setLinks((prev) =>
          prev.map((l) => (l.id === target.id ? { ...l, status: 'checking' } : l))
        );

        try {
          const res = await checkSingleLink(target.url);
          if (abortControllerRef.current) break;

          setLinks((prev) =>
            prev.map((l) =>
              l.id === target.id
                ? {
                    ...l,
                    status: res.status,
                    statusCode: res.statusCode,
                    statusText: res.statusText,
                    timeMs: res.timeMs,
                    error: res.error,
                  }
                : l
            )
          );
        } catch (err: any) {
          if (abortControllerRef.current) break;
          setLinks((prev) =>
            prev.map((l) =>
              l.id === target.id
                ? {
                    ...l,
                    status: 'unverified',
                    error: err?.message || 'Check failed',
                  }
                : l
            )
          );
        }
      }
    };

    const workers = Array.from(
      { length: Math.min(parallelRequests, queue.length) },
      () => worker()
    );

    await Promise.all(workers);
    setIsScanning(false);
  };

  const stopChecking = () => {
    abortControllerRef.current = true;
    setIsScanning(false);
  };

  // Summary Metrics
  const summary = useMemo(() => calculateSummary(links), [links]);

  // Filtered and Searched Links
  const filteredLinks = useMemo(() => {
    return links.filter((l) => {
      // Category Filter
      if (activeFilter === 'ok' && !(l.status === 'ok' || l.status === 'redirect')) return false;
      if (
        activeFilter === 'issues' &&
        !(l.status === 'broken' || l.status === 'restricted' || l.status === 'unverified')
      )
        return false;
      if (activeFilter === 'pending' && !(l.status === 'pending' || l.status === 'checking'))
        return false;
      if (activeFilter === 'internal' && !l.isInternal) return false;
      if (activeFilter === 'external' && l.isInternal) return false;

      // Text / URL Search Filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return l.url.toLowerCase().includes(q) || l.text.toLowerCase().includes(q);
      }
      return true;
    });
  }, [links, activeFilter, searchQuery]);

  // Copy Link URL
  const handleCopyUrl = (link: CheckedLink) => {
    navigator.clipboard.writeText(link.url);
    setCopiedLinkId(link.id);
    setTimeout(() => {
      setCopiedLinkId((prev) => (prev === link.id ? null : prev));
    }, 1800);
  };

  // Export to CSV
  const handleExportCsv = () => {
    const csv = exportLinksToCsv(links);
    const domain = window.location.hostname || 'site';
    downloadFile(csv, `broken-links-${domain}.csv`, 'text/csv;charset=utf-8');
  };

  // Export to JSON
  const handleExportJson = () => {
    const json = exportLinksToJson(links);
    const domain = window.location.hostname || 'site';
    downloadFile(json, `broken-links-${domain}.json`, 'application/json;charset=utf-8');
  };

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
            <BrokenLinkIcon size={16} stroke="#fb7185" />
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc', letterSpacing: '-0.01em' }}>
            Broken Link Checker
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

      {/* ================= 2. MAIN SCROLLABLE BODY ================= */}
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
        {/* TOP ACTION BAR (Check all + Rescan, JSON, CSV download) */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Left Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Check All / Pause Button */}
            <button
              onClick={isScanning ? stopChecking : startChecking}
              disabled={links.length === 0}
              style={{
                height: 32,
                borderRadius: 20,
                background: '#ffffff',
                border: 'none',
                color: '#0f172a',
                fontSize: 12,
                fontWeight: 600,
                padding: '0 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                cursor: links.length === 0 ? 'not-allowed' : 'pointer',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (links.length > 0) e.currentTarget.style.transform = 'scale(1.02)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
              }}
            >
              {isScanning ? (
                <>
                  <Pause size={13} fill="#0f172a" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play size={13} fill="#0f172a" />
                  <span>Check all</span>
                </>
              )}
            </button>

            {/* Rescan / Reload Button */}
            <button
              onClick={scanPageLinks}
              title="Rescan links from page"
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
                cursor: 'pointer',
                transition: 'all 0.15s ease',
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
              <RotateCcw size={14} />
            </button>
          </div>

          {/* Right Export Actions (JSON & CSV) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Export JSON */}
            <button
              onClick={handleExportJson}
              disabled={links.length === 0}
              title="Export as JSON"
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
                cursor: links.length === 0 ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (links.length > 0) {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = '#2c2d33';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = '#1c1d22';
              }}
            >
              <Code2 size={14} />
            </button>

            {/* Export CSV */}
            <button
              onClick={handleExportCsv}
              disabled={links.length === 0}
              title="Export as CSV"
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
                cursor: links.length === 0 ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (links.length > 0) {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = '#2c2d33';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = '#1c1d22';
              }}
            >
              <Download size={14} />
            </button>
          </div>
        </div>

        {/* METRICS & PROGRESS CARD matching Screenshot 2 & 3 */}
        <div
          style={{
            background: '#18191d',
            border: '1px solid rgba(255, 255, 255, 0.05)',
            borderRadius: 12,
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            boxSizing: 'border-box',
          }}
        >
          {/* Big Stat Counters */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Checked Metric */}
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <span style={{ fontSize: 24, fontWeight: 700, color: '#f8fafc', lineHeight: 1 }}>
                  {summary.checked}
                </span>
                <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>
                  / {summary.total}
                </span>
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>Checked</div>
            </div>

            {/* Issues Metric */}
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline' }}>
                <span
                  style={{
                    fontSize: 24,
                    fontWeight: 700,
                    color: summary.issues === 0 ? '#22c55e' : '#ef4444',
                    lineHeight: 1,
                  }}
                >
                  {summary.issues}
                </span>
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>Issues</div>
            </div>
          </div>

          {/* Progress Bar */}
          <div
            style={{
              height: 4,
              borderRadius: 2,
              background: 'rgba(255, 255, 255, 0.08)',
              margin: '14px 0 12px 0',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                background: '#3b82f6',
                borderRadius: 2,
                width: `${summary.total > 0 ? (summary.checked / summary.total) * 100 : 0}%`,
                transition: 'width 0.2s ease-out',
              }}
            />
          </div>

          {/* Parallel Requests Slider */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>Parallel requests</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: 170 }}>
              <input
                type="range"
                min="1"
                max="15"
                value={parallelRequests}
                onChange={(e) => setParallelRequests(Number(e.target.value))}
                style={{
                  width: '100%',
                  accentColor: '#3b82f6',
                  cursor: 'pointer',
                }}
              />
              <span
                style={{
                  fontSize: 12,
                  fontFamily: "'JetBrains Mono', monospace",
                  color: '#94a3b8',
                  minWidth: 14,
                  textAlign: 'right',
                }}
              >
                {parallelRequests}
              </span>
            </div>
          </div>
        </div>

        {/* SEARCH / FILTER INPUT */}
        <div style={{ position: 'relative' }}>
          <Search
            size={13}
            color="#64748b"
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            placeholder="Filter by URL or link text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              height: 34,
              background: '#1c1d22',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 8,
              padding: '0 10px 0 32px',
              fontSize: 12,
              color: '#f8fafc',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {/* FILTER CHIPS (All, OK, Pending, Issues, Internal, External) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {/* All */}
          <button
            onClick={() => setActiveFilter('all')}
            style={{
              height: 26,
              padding: '0 10px',
              borderRadius: 13,
              background: activeFilter === 'all' ? '#2c2d33' : '#1c1d22',
              border:
                activeFilter === 'all'
                  ? '1px solid rgba(255, 255, 255, 0.12)'
                  : '1px solid rgba(255, 255, 255, 0.05)',
              color: activeFilter === 'all' ? '#ffffff' : '#94a3b8',
              fontSize: 11,
              fontWeight: activeFilter === 'all' ? 600 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>All</span>
            <span style={{ fontSize: 10, color: '#64748b' }}>{summary.total}</span>
          </button>

          {/* OK Chip */}
          {summary.okCount > 0 && (
            <button
              onClick={() => setActiveFilter('ok')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 13,
                background: activeFilter === 'ok' ? '#2c2d33' : '#1c1d22',
                border:
                  activeFilter === 'ok'
                    ? '1px solid rgba(255, 255, 255, 0.12)'
                    : '1px solid rgba(255, 255, 255, 0.05)',
                color: activeFilter === 'ok' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: activeFilter === 'ok' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span style={{ color: '#22c55e', fontSize: 13, lineHeight: 1 }}>●</span>
              <span>OK</span>
              <span style={{ fontSize: 10, color: '#64748b' }}>{summary.okCount}</span>
            </button>
          )}

          {/* Pending Chip */}
          {summary.pendingCount > 0 && (
            <button
              onClick={() => setActiveFilter('pending')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 13,
                background: activeFilter === 'pending' ? '#2c2d33' : '#1c1d22',
                border:
                  activeFilter === 'pending'
                    ? '1px solid rgba(255, 255, 255, 0.12)'
                    : '1px solid rgba(255, 255, 255, 0.05)',
                color: activeFilter === 'pending' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: activeFilter === 'pending' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span>Pending</span>
              <span style={{ fontSize: 10, color: '#64748b' }}>{summary.pendingCount}</span>
            </button>
          )}

          {/* Issues Chip */}
          {summary.issues > 0 && (
            <button
              onClick={() => setActiveFilter('issues')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 13,
                background: activeFilter === 'issues' ? 'rgba(239, 68, 68, 0.15)' : '#1c1d22',
                border:
                  activeFilter === 'issues'
                    ? '1px solid rgba(239, 68, 68, 0.35)'
                    : '1px solid rgba(255, 255, 255, 0.05)',
                color: activeFilter === 'issues' ? '#ef4444' : '#94a3b8',
                fontSize: 11,
                fontWeight: activeFilter === 'issues' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span style={{ color: '#ef4444', fontSize: 13, lineHeight: 1 }}>●</span>
              <span>Issues</span>
              <span style={{ fontSize: 10, color: '#f87171' }}>{summary.issues}</span>
            </button>
          )}

          {/* Internal Chip */}
          <button
            onClick={() => setActiveFilter('internal')}
            style={{
              height: 26,
              padding: '0 10px',
              borderRadius: 13,
              background: activeFilter === 'internal' ? '#2c2d33' : '#1c1d22',
              border:
                activeFilter === 'internal'
                  ? '1px solid rgba(255, 255, 255, 0.12)'
                  : '1px solid rgba(255, 255, 255, 0.05)',
              color: activeFilter === 'internal' ? '#ffffff' : '#94a3b8',
              fontSize: 11,
              fontWeight: activeFilter === 'internal' ? 600 : 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>Internal</span>
            <span style={{ fontSize: 10, color: '#64748b' }}>{summary.internalCount}</span>
          </button>

          {/* External Chip */}
          {summary.externalCount > 0 && (
            <button
              onClick={() => setActiveFilter('external')}
              style={{
                height: 26,
                padding: '0 10px',
                borderRadius: 13,
                background: activeFilter === 'external' ? '#2c2d33' : '#1c1d22',
                border:
                  activeFilter === 'external'
                    ? '1px solid rgba(255, 255, 255, 0.12)'
                    : '1px solid rgba(255, 255, 255, 0.05)',
                color: activeFilter === 'external' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: activeFilter === 'external' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <span>External</span>
              <span style={{ fontSize: 10, color: '#64748b' }}>{summary.externalCount}</span>
            </button>
          )}
        </div>

        {/* ================= 3. LINKS RESULTS LIST ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {filteredLinks.length === 0 ? (
            <div
              style={{
                padding: '32px 16px',
                textAlign: 'center',
                color: '#64748b',
                fontSize: 12,
              }}
            >
              {links.length === 0 ? 'No links found on this page' : 'No matching links found'}
            </div>
          ) : (
            filteredLinks.map((link) => {
              const isCopied = copiedLinkId === link.id;

              // Status badge styling
              let badgeBg = '#24252b';
              let badgeColor = '#94a3b8';
              let badgeText = '·';

              if (link.status === 'ok') {
                badgeBg = 'rgba(34, 197, 94, 0.15)';
                badgeColor = '#22c55e';
                badgeText = `${link.statusCode || 200}`;
              } else if (link.status === 'redirect') {
                badgeBg = 'rgba(59, 130, 246, 0.15)';
                badgeColor = '#60a5fa';
                badgeText = `${link.statusCode || 301}`;
              } else if (link.status === 'broken') {
                badgeBg = 'rgba(239, 68, 68, 0.15)';
                badgeColor = '#ef4444';
                badgeText = `${link.statusCode || 404}`;
              } else if (link.status === 'restricted') {
                badgeBg = 'rgba(234, 179, 8, 0.15)';
                badgeColor = '#eab308';
                badgeText = `${link.statusCode || 403}`;
              } else if (link.status === 'checking') {
                badgeBg = 'rgba(59, 130, 246, 0.15)';
                badgeColor = '#3b82f6';
                badgeText = '...';
              }

              return (
                <div
                  key={link.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 6px',
                    borderRadius: 8,
                    background: 'transparent',
                    transition: 'background 0.12s ease',
                    position: 'relative',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  {/* Left: Status Badge + Anchor Text & URL */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                    {/* Status Code Badge (e.g. 200 in green, or · in grey) */}
                    <div
                      style={{
                        width: 36,
                        height: 24,
                        borderRadius: 6,
                        background: badgeBg,
                        color: badgeColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 11,
                        fontWeight: 700,
                        fontFamily: "'JetBrains Mono', monospace",
                        flexShrink: 0,
                      }}
                    >
                      {badgeText}
                    </div>

                    {/* Middle: Text + URL */}
                    <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2, flex: 1 }}>
                      {/* Anchor Text & Scope Badge */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          title={link.text}
                          style={{
                            fontSize: 12,
                            fontWeight: 500,
                            color: '#f8fafc',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: 160,
                          }}
                        >
                          {link.text}
                        </span>

                        {/* Internal / External Pill */}
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 500,
                            padding: '1px 6px',
                            borderRadius: 4,
                            background: link.isInternal ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.06)',
                            color: link.isInternal ? '#60a5fa' : '#94a3b8',
                            flexShrink: 0,
                          }}
                        >
                          {link.isInternal ? 'Internal' : 'External'}
                        </span>
                      </div>

                      {/* URL with External Link Icon */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          position: 'relative',
                        }}
                        onMouseEnter={() => setHoveredUrlId(link.id)}
                        onMouseLeave={() => setHoveredUrlId(null)}
                      >
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.stopPropagation();
                          }}
                          style={{
                            fontSize: 11,
                            color: '#94a3b8',
                            fontFamily: "'JetBrains Mono', monospace",
                            textDecoration: 'none',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: 180,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 3,
                          }}
                        >
                          <span>{link.url}</span>
                          <ExternalLink size={10} style={{ flexShrink: 0 }} />
                        </a>

                        {/* Tooltip on hover showing full URL matching Screenshot 2 */}
                        {hoveredUrlId === link.id && (
                          <div
                            style={{
                              position: 'absolute',
                              top: 'calc(100% + 4px)',
                              left: 0,
                              zIndex: 50,
                              background: '#1c1d22',
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              color: '#f8fafc',
                              fontSize: 11,
                              fontFamily: "'JetBrains Mono', monospace",
                              padding: '4px 8px',
                              borderRadius: 6,
                              boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                              whiteSpace: 'normal',
                              wordBreak: 'break-all',
                              maxWidth: 320,
                              pointerEvents: 'none',
                            }}
                          >
                            {link.url}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Response Time & Copy Button */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, marginLeft: 8 }}>
                    {link.timeMs !== undefined && (
                      <span
                        style={{
                          fontSize: 11,
                          color: '#64748b',
                          fontFamily: "'JetBrains Mono', monospace",
                        }}
                      >
                        {link.timeMs}ms
                      </span>
                    )}

                    {/* Copy URL Button */}
                    <button
                      onClick={() => handleCopyUrl(link)}
                      title="Copy URL"
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        background: isCopied ? 'rgba(34, 197, 94, 0.15)' : '#24252a',
                        border: isCopied
                          ? '1px solid rgba(34, 197, 94, 0.4)'
                          : '1px solid rgba(255, 255, 255, 0.06)',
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
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
