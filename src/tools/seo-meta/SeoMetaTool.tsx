import React, { useState, useEffect, useMemo } from 'react';
import {
  Pin,
  X,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  Copy,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Globe,
  Share2,
  Image as ImageIcon,
  Link2,
  Cpu,
  FileText,
  Search,
} from 'lucide-react';
import { SeoMetaIcon } from './SeoMetaIcon';
import {
  SeoAuditResult,
  SeoTab,
  SeoAuditFilter,
  SeoCheckItem,
  HeadingItem,
  ImageAuditItem,
  LinkAuditItem,
} from './types';
import { extractSeoPageData, runSeoAudit } from './seoEngine';

interface SeoMetaToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const SeoMetaTool: React.FC<SeoMetaToolProps> = ({
  onClose,
  isPinned = true,
  onTogglePin,
}) => {
  const [activeTab, setActiveTab] = useState<SeoTab>('audit');
  const [auditFilter, setAuditFilter] = useState<SeoAuditFilter>('all');
  const [auditResult, setAuditResult] = useState<SeoAuditResult | null>(null);
  const [expandedCheckId, setExpandedCheckId] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [imageFilter, setImageFilter] = useState<'all' | 'missing' | 'with-alt'>('all');
  const [linkFilter, setLinkFilter] = useState<'all' | 'internal' | 'external' | 'empty'>('all');

  // Run audit on mount and on refresh
  const handleRunAudit = () => {
    try {
      const pageData = extractSeoPageData();
      const result = runSeoAudit(pageData);
      setAuditResult(result);
    } catch (err) {
      console.error('[SEO Meta] Error running audit:', err);
    }
  };

  useEffect(() => {
    handleRunAudit();
  }, []);

  // Keyboard shortcut listener (Esc to close)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Copy helper with feedback
  const handleCopy = (text: string, fieldId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldId);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const filteredChecks = useMemo(() => {
    if (!auditResult) return [];
    if (auditFilter === 'all') return auditResult.checks;
    return auditResult.checks.filter((c) => c.status === auditFilter);
  }, [auditResult, auditFilter]);

  // Group checks by category for the audit view
  const contentChecks = useMemo(
    () => filteredChecks.filter((c) => c.category === 'content'),
    [filteredChecks]
  );
  const socialChecks = useMemo(
    () => filteredChecks.filter((c) => c.category === 'social'),
    [filteredChecks]
  );
  const techChecks = useMemo(
    () => filteredChecks.filter((c) => c.category === 'tech'),
    [filteredChecks]
  );

  if (!auditResult) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
          background: '#141518',
          color: '#94a3b8',
        }}
      >
        Analyzing page SEO...
      </div>
    );
  }

  const { overallScore, passedCount, warningsCount, failedCount, infoCount, pageData, checks } =
    auditResult;

  // Determine score color
  const scoreColor =
    overallScore >= 80 ? '#22c55e' : overallScore >= 50 ? '#f59e0b' : '#ef4444';

  // Render check status icon
  const renderCheckIcon = (status: string) => {
    switch (status) {
      case 'pass':
        return <CheckCircle2 size={16} color="#22c55e" />;
      case 'warning':
        return <AlertTriangle size={16} color="#f59e0b" />;
      case 'fail':
        return <XCircle size={16} color="#ef4444" />;
      case 'info':
      default:
        return <Info size={16} color="#38bdf8" />;
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        background: '#191a1f',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* 1. TOP HEADER (Matches Image 2) */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#141518',
          flexShrink: 0,
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        {/* Title and Cyan Magnifier Icon */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#06b6d4', // Cyan icon from screenshot
            }}
          >
            <SeoMetaIcon size={18} color="#06b6d4" strokeWidth={2.4} />
          </div>
          <span style={{ fontSize: 14.5, fontWeight: 600, color: '#f8fafc' }}>
            SEO Meta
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

      {/* 2. BODY CONTENT */}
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
        {/* TOP SCORE CARD (Matches Image 2) */}
        <div
          style={{
            background: '#23242a',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 14,
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* Top row: Gauge + Page Title + Refresh */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {/* Circular Gauge Ring */}
            <div
              style={{
                position: 'relative',
                width: 58,
                height: 58,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="58" height="58" viewBox="0 0 58 58" style={{ transform: 'rotate(-90deg)' }}>
                <circle
                  cx="29"
                  cy="29"
                  r="24"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="5"
                />
                <circle
                  cx="29"
                  cy="29"
                  r="24"
                  fill="none"
                  stroke={scoreColor}
                  strokeWidth="5"
                  strokeDasharray={`${(overallScore / 100) * 150.8} 150.8`}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dasharray 0.5s ease' }}
                />
              </svg>
              <span
                style={{
                  position: 'absolute',
                  fontSize: 18,
                  fontWeight: 700,
                  color: '#ffffff',
                }}
              >
                {overallScore}
              </span>
            </div>

            {/* Page Title & Domain */}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#ffffff',
                  lineHeight: 1.35,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
                title={pageData.title}
              >
                {pageData.title || 'Untitled Document'}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: '#71717a',
                  fontFamily: 'monospace',
                  marginTop: 3,
                }}
              >
                {pageData.domain}
              </div>
            </div>

            {/* Refresh button */}
            <button
              onClick={handleRunAudit}
              title="Re-run SEO audit"
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: '#2b2c34',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = '#353742';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = '#2b2c34';
              }}
            >
              <RotateCcw size={14} />
            </button>
          </div>

          {/* 16 Mini Segmented Bars (Matches Image 2 exactly) */}
          <div style={{ display: 'flex', gap: 4, alignItems: 'center', width: '100%' }}>
            {checks.map((chk, idx) => {
              const barColor =
                chk.status === 'pass'
                  ? '#22c55e'
                  : chk.status === 'warning'
                  ? '#f59e0b'
                  : chk.status === 'fail'
                  ? '#ef4444'
                  : '#38bdf8';

              return (
                <div
                  key={idx}
                  title={`${chk.title}: ${chk.details}`}
                  style={{
                    flex: 1,
                    height: 12,
                    borderRadius: 3,
                    background: barColor,
                    transition: 'all 0.2s ease',
                  }}
                />
              );
            })}
          </div>

          {/* Stats Summary: Passed, Warnings, Failed */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 12 }}>
            <div>
              <span style={{ color: '#22c55e', fontWeight: 700 }}>{passedCount}</span>{' '}
              <span style={{ color: '#94a3b8' }}>passed</span>
            </div>
            <div>
              <span style={{ color: '#f59e0b', fontWeight: 700 }}>{warningsCount}</span>{' '}
              <span style={{ color: '#94a3b8' }}>warnings</span>
            </div>
            <div>
              <span style={{ color: '#ef4444', fontWeight: 700 }}>{failedCount}</span>{' '}
              <span style={{ color: '#94a3b8' }}>failed</span>
            </div>
          </div>
        </div>

        {/* 6 SEGMENTED TABS: Audit | Content | Social | Images | Links | Tech */}
        <div
          style={{
            background: '#23242a',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 10,
            padding: 3,
            display: 'flex',
            gap: 2,
          }}
        >
          {(['audit', 'content', 'social', 'images', 'links', 'tech'] as SeoTab[]).map((tab) => {
            const isActive = activeTab === tab;
            const label = tab.charAt(0).toUpperCase() + tab.slice(1);
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  flex: 1,
                  height: 28,
                  background: isActive ? '#2f313a' : 'transparent',
                  border: 'none',
                  borderRadius: 7,
                  color: isActive ? '#ffffff' : '#94a3b8',
                  fontSize: 11.5,
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
                  transition: 'all 0.12s ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* ================= TAB 1: AUDIT VIEW (Matches Image 2) ================= */}
        {activeTab === 'audit' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Filter Pills: All 16 | Failed 0 | Warnings 5 | Passed 11 | Info 0 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
              <button
                onClick={() => setAuditFilter('all')}
                style={{
                  height: 26,
                  padding: '0 10px',
                  borderRadius: 9999,
                  background: auditFilter === 'all' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  color: auditFilter === 'all' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                All {checks.length}
              </button>

              <button
                onClick={() => setAuditFilter('fail')}
                style={{
                  height: 26,
                  padding: '0 10px',
                  borderRadius: 9999,
                  background: auditFilter === 'fail' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  color: auditFilter === 'fail' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444' }} />
                <span>Failed {failedCount}</span>
              </button>

              <button
                onClick={() => setAuditFilter('warning')}
                style={{
                  height: 26,
                  padding: '0 10px',
                  borderRadius: 9999,
                  background: auditFilter === 'warning' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  color: auditFilter === 'warning' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#f59e0b' }} />
                <span>Warnings {warningsCount}</span>
              </button>

              <button
                onClick={() => setAuditFilter('pass')}
                style={{
                  height: 26,
                  padding: '0 10px',
                  borderRadius: 9999,
                  background: auditFilter === 'pass' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  color: auditFilter === 'pass' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#22c55e' }} />
                <span>Passed {passedCount}</span>
              </button>

              <button
                onClick={() => setAuditFilter('info')}
                style={{
                  height: 26,
                  padding: '0 10px',
                  borderRadius: 9999,
                  background: auditFilter === 'info' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.07)',
                  color: auditFilter === 'info' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#38bdf8' }} />
                <span>Info {infoCount}</span>
              </button>
            </div>

            {/* Check Category 1: CONTENT (Matches Image 2 exactly) */}
            {contentChecks.length > 0 && (
              <div
                style={{
                  background: '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 14,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                    color: '#94a3b8',
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  <span>Content</span>
                  <span style={{ fontSize: 11 }}>{contentChecks.length}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {contentChecks.map((chk, idx) => {
                    const isExpanded = expandedCheckId === chk.id;
                    return (
                      <div
                        key={chk.id}
                        onClick={() => setExpandedCheckId(isExpanded ? null : chk.id)}
                        style={{
                          padding: '11px 14px',
                          borderBottom:
                            idx < contentChecks.length - 1 ? '1px solid rgba(255, 255, 255, 0.04)' : 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                          transition: 'background 0.1s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = '#282a32')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          {renderCheckIcon(chk.status)}
                          <span style={{ fontSize: 13, fontWeight: 500, color: '#f8fafc' }}>
                            {chk.title}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 11.5,
                            color: '#94a3b8',
                            marginLeft: 26,
                            lineHeight: 1.4,
                          }}
                        >
                          {chk.details}
                        </div>

                        {/* Expanded recommendation */}
                        {isExpanded && chk.recommendation && (
                          <div
                            style={{
                              marginLeft: 26,
                              marginTop: 6,
                              padding: '6px 10px',
                              background: 'rgba(255, 255, 255, 0.04)',
                              borderRadius: 6,
                              fontSize: 11,
                              color: '#cbd5e1',
                              lineHeight: 1.4,
                            }}
                          >
                            💡 {chk.recommendation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Check Category 2: SOCIAL */}
            {socialChecks.length > 0 && (
              <div
                style={{
                  background: '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 14,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                    color: '#94a3b8',
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  <span>Social &amp; Sharing</span>
                  <span style={{ fontSize: 11 }}>{socialChecks.length}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {socialChecks.map((chk, idx) => (
                    <div
                      key={chk.id}
                      style={{
                        padding: '11px 14px',
                        borderBottom:
                          idx < socialChecks.length - 1 ? '1px solid rgba(255, 255, 255, 0.04)' : 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {renderCheckIcon(chk.status)}
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#f8fafc' }}>
                          {chk.title}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginLeft: 26 }}>
                        {chk.details}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Check Category 3: TECHNICAL */}
            {techChecks.length > 0 && (
              <div
                style={{
                  background: '#23242a',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 14,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 14px',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                    color: '#94a3b8',
                    fontSize: 12,
                    fontWeight: 500,
                  }}
                >
                  <span>Technical &amp; Indexing</span>
                  <span style={{ fontSize: 11 }}>{techChecks.length}</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {techChecks.map((chk, idx) => (
                    <div
                      key={chk.id}
                      style={{
                        padding: '11px 14px',
                        borderBottom:
                          idx < techChecks.length - 1 ? '1px solid rgba(255, 255, 255, 0.04)' : 'none',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {renderCheckIcon(chk.status)}
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#f8fafc' }}>
                          {chk.title}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8', marginLeft: 26 }}>
                        {chk.details}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: CONTENT VIEW ================= */}
        {activeTab === 'content' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Title Tag */}
            <div
              style={{
                background: '#23242a',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>Title</span>
                <span style={{ fontSize: 11, color: pageData.titleLength > 60 ? '#f59e0b' : '#22c55e' }}>
                  {pageData.titleLength} chars
                </span>
              </div>
              <div style={{ fontSize: 12.5, color: '#ffffff', lineHeight: 1.45 }}>
                {pageData.title || <span style={{ color: '#64748b' }}>No title found</span>}
              </div>
            </div>

            {/* Description Tag */}
            <div
              style={{
                background: '#23242a',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>Description</span>
                <span
                  style={{
                    fontSize: 11,
                    color:
                      pageData.descriptionLength > 160 || pageData.descriptionLength < 70
                        ? '#f59e0b'
                        : '#22c55e',
                  }}
                >
                  {pageData.descriptionLength} chars
                </span>
              </div>
              <div style={{ fontSize: 12.5, color: '#ffffff', lineHeight: 1.45 }}>
                {pageData.description || (
                  <span style={{ color: '#64748b' }}>No description found</span>
                )}
              </div>
            </div>

            {/* Headings Structure */}
            <div
              style={{
                background: '#23242a',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>Headings</span>

              {/* H1..H6 pill counts */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as const).map((tag) => (
                  <span
                    key={tag}
                    style={{
                      background: '#2b2c34',
                      padding: '3px 8px',
                      borderRadius: 6,
                      fontSize: 11,
                      color: pageData.headingCounts[tag] > 0 ? '#38bdf8' : '#64748b',
                      fontWeight: 500,
                    }}
                  >
                    {tag.toUpperCase()} {pageData.headingCounts[tag]}
                  </span>
                ))}
              </div>

              {/* Headings list */}
              <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {pageData.headings.slice(0, 30).map((h, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'baseline',
                      gap: 8,
                      fontSize: 12,
                      paddingLeft: (h.level - 1) * 8,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        color: h.level === 1 ? '#38bdf8' : '#94a3b8',
                        background: '#2b2c34',
                        padding: '1px 5px',
                        borderRadius: 4,
                      }}
                    >
                      {h.tag}
                    </span>
                    <span style={{ color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {h.text}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Word Count & Reading Time */}
            <div
              style={{
                background: '#23242a',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>
                  {pageData.totalWords.toLocaleString()} words
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                  ~{pageData.readingTimeMinutes} min reading time
                </div>
              </div>

              {/* Top keywords */}
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', maxWidth: 180, justifyContent: 'flex-end' }}>
                {pageData.topKeywords.map((k) => (
                  <span
                    key={k.word}
                    style={{
                      background: '#2b2c34',
                      color: '#cbd5e1',
                      padding: '2px 6px',
                      borderRadius: 4,
                      fontSize: 10.5,
                    }}
                  >
                    {k.word} ({k.count})
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: SOCIAL PREVIEWS ================= */}
        {activeTab === 'social' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Google Search Snippet Preview */}
            <div
              style={{
                background: '#23242a',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', marginBottom: 4 }}>
                Google Search Result
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {pageData.url}
              </div>
              <div style={{ fontSize: 14, fontWeight: 500, color: '#8ab4f8', lineHeight: 1.3 }}>
                {pageData.title}
              </div>
              <div style={{ fontSize: 12, color: '#bdc1c6', lineHeight: 1.4, marginTop: 2 }}>
                {pageData.description || 'No description preview available.'}
              </div>
            </div>

            {/* Open Graph Card Preview */}
            <div
              style={{
                background: '#23242a',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ padding: '10px 14px 6px 14px', fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase' }}>
                Social Card Preview (Facebook / X)
              </div>
              {pageData.openGraph['og:image'] ? (
                <img
                  src={pageData.openGraph['og:image']}
                  alt="Social preview"
                  style={{ width: '100%', height: 140, objectFit: 'cover', background: '#1c1d22' }}
                  onError={(e) => ((e.target as HTMLElement).style.display = 'none')}
                />
              ) : (
                <div style={{ height: 90, background: '#1c1d22', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b', fontSize: 12 }}>
                  No og:image specified
                </div>
              )}
              <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 10.5, color: '#94a3b8', textTransform: 'uppercase' }}>
                  {pageData.openGraph['og:site_name'] || pageData.domain}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#ffffff', lineHeight: 1.3 }}>
                  {pageData.openGraph['og:title'] || pageData.title}
                </span>
                <span style={{ fontSize: 11.5, color: '#94a3b8', lineHeight: 1.4 }}>
                  {pageData.openGraph['og:description'] || pageData.description}
                </span>
              </div>
            </div>

            {/* Open Graph Tags Table */}
            <div
              style={{
                background: '#23242a',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>Open Graph Tags</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11.5 }}>
                {Object.entries(pageData.openGraph).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ color: '#38bdf8', fontFamily: 'monospace' }}>{k}</span>
                    <span style={{ color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>
                      {v}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: IMAGES ================= */}
        {activeTab === 'images' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Filter buttons */}
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => setImageFilter('all')}
                style={{
                  flex: 1,
                  height: 28,
                  borderRadius: 7,
                  background: imageFilter === 'all' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255,255,255,0.06)',
                  color: imageFilter === 'all' ? '#ffffff' : '#94a3b8',
                  fontSize: 11.5,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                All ({pageData.imageStats.total})
              </button>
              <button
                onClick={() => setImageFilter('missing')}
                style={{
                  flex: 1,
                  height: 28,
                  borderRadius: 7,
                  background: imageFilter === 'missing' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255,255,255,0.06)',
                  color: imageFilter === 'missing' ? '#ef4444' : '#94a3b8',
                  fontSize: 11.5,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Missing Alt ({pageData.imageStats.missingAlt})
              </button>
              <button
                onClick={() => setImageFilter('with-alt')}
                style={{
                  flex: 1,
                  height: 28,
                  borderRadius: 7,
                  background: imageFilter === 'with-alt' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255,255,255,0.06)',
                  color: imageFilter === 'with-alt' ? '#22c55e' : '#94a3b8',
                  fontSize: 11.5,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                With Alt ({pageData.imageStats.withAlt})
              </button>
            </div>

            {/* Images List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380, overflowY: 'auto' }}>
              {pageData.images
                .filter((img) =>
                  imageFilter === 'missing' ? img.isMissingAlt : imageFilter === 'with-alt' ? !img.isMissingAlt : true
                )
                .map((img, i) => (
                  <div
                    key={i}
                    style={{
                      background: '#23242a',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 10,
                      padding: '8px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <img
                      src={img.src}
                      alt={img.alt}
                      style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover', background: '#191a1f' }}
                      onError={(e) => ((e.target as HTMLElement).style.display = 'none')}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: 11.5,
                          fontWeight: 500,
                          color: img.isMissingAlt ? '#ef4444' : '#f8fafc',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {img.isMissingAlt ? 'Missing alt text' : img.alt}
                      </div>
                      <div
                        style={{
                          fontSize: 10.5,
                          color: '#64748b',
                          fontFamily: 'monospace',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          marginTop: 2,
                        }}
                      >
                        {img.src}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ================= TAB 5: LINKS ================= */}
        {activeTab === 'links' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Filter buttons */}
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => setLinkFilter('all')}
                style={{
                  flex: 1,
                  height: 28,
                  borderRadius: 7,
                  background: linkFilter === 'all' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255,255,255,0.06)',
                  color: linkFilter === 'all' ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                All ({pageData.linkStats.total})
              </button>
              <button
                onClick={() => setLinkFilter('internal')}
                style={{
                  flex: 1,
                  height: 28,
                  borderRadius: 7,
                  background: linkFilter === 'internal' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255,255,255,0.06)',
                  color: linkFilter === 'internal' ? '#38bdf8' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Internal ({pageData.linkStats.internal})
              </button>
              <button
                onClick={() => setLinkFilter('external')}
                style={{
                  flex: 1,
                  height: 28,
                  borderRadius: 7,
                  background: linkFilter === 'external' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255,255,255,0.06)',
                  color: linkFilter === 'external' ? '#f59e0b' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                External ({pageData.linkStats.external})
              </button>
              <button
                onClick={() => setLinkFilter('empty')}
                style={{
                  flex: 1,
                  height: 28,
                  borderRadius: 7,
                  background: linkFilter === 'empty' ? '#2f313a' : '#23242a',
                  border: '1px solid rgba(255,255,255,0.06)',
                  color: linkFilter === 'empty' ? '#ef4444' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Empty ({pageData.linkStats.emptyText})
              </button>
            </div>

            {/* Links List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 380, overflowY: 'auto' }}>
              {pageData.links
                .filter((l) =>
                  linkFilter === 'internal'
                    ? l.isInternal
                    : linkFilter === 'external'
                    ? l.isExternal
                    : linkFilter === 'empty'
                    ? l.isEmpty
                    : true
                )
                .slice(0, 80)
                .map((l, i) => (
                  <div
                    key={i}
                    style={{
                      background: '#23242a',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 8,
                      padding: '8px 10px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 500,
                          color: l.isEmpty ? '#ef4444' : '#f8fafc',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {l.isEmpty ? '[No anchor text]' : l.text}
                      </span>
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 600,
                          padding: '1px 5px',
                          borderRadius: 4,
                          background: l.isInternal ? 'rgba(56, 189, 248, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                          color: l.isInternal ? '#38bdf8' : '#f59e0b',
                        }}
                      >
                        {l.isInternal ? 'INTERNAL' : 'EXTERNAL'}
                      </span>
                    </div>
                    <span style={{ fontSize: 10.5, color: '#64748b', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {l.href}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* ================= TAB 6: TECH & INDEXING ================= */}
        {activeTab === 'tech' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Tech details card */}
            <div
              style={{
                background: '#23242a',
                border: '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                fontSize: 12,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Canonical URL</span>
                <span style={{ color: pageData.canonical ? '#22c55e' : '#f59e0b', fontFamily: 'monospace', maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {pageData.canonical || 'None'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Robots Meta</span>
                <span style={{ color: '#ffffff', fontFamily: 'monospace' }}>{pageData.robots}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Mobile Viewport</span>
                <span style={{ color: pageData.viewport ? '#22c55e' : '#ef4444' }}>
                  {pageData.viewport ? 'Configured' : 'Missing'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Protocol</span>
                <span style={{ color: pageData.protocol === 'https:' ? '#22c55e' : '#f59e0b', fontWeight: 600 }}>
                  {pageData.protocol.replace(':', '').toUpperCase()}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>HTML Lang</span>
                <span style={{ color: '#ffffff' }}>{pageData.lang || 'Not set'}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Charset</span>
                <span style={{ color: '#ffffff' }}>{pageData.charset}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94a3b8' }}>Structured Data</span>
                <span style={{ color: pageData.structuredData.length > 0 ? '#38bdf8' : '#94a3b8' }}>
                  {pageData.structuredData.length > 0
                    ? pageData.structuredData.map((s) => s.type).join(', ')
                    : 'None detected'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
