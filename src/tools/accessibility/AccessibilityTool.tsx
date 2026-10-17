import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Pin,
  PinOff,
  RotateCcw,
  Copy,
  Check,
  Code,
  Search,
  AlertCircle,
  AlertTriangle,
  Info,
  Target,
  Download,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  FileText,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { AccessibilityIcon } from './AccessibilityIcon';
import { runAccessibilityAudit } from './a11yAuditEngine';
import { AccessibilityOverlay } from './AccessibilityOverlay';
import {
  generateMarkdownReport,
  generateJsonReport,
  generateHtmlReport,
} from './exportUtils';
import {
  A11yAuditResult,
  A11yIssue,
  IssueCategory,
  IssueSeverity,
  WcagStandard,
} from './types';

interface AccessibilityToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const AccessibilityTool: React.FC<AccessibilityToolProps> = ({
  onClose,
  isPinned,
  onTogglePin,
}) => {
  const [standard, setStandard] = useState<WcagStandard>('wcag21-aa');
  const [auditResult, setAuditResult] = useState<A11yAuditResult | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('all');
  const [expandedIssueIds, setExpandedIssueIds] = useState<Set<string>>(new Set());

  // Toast feedback states
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [showScoreInfo, setShowScoreInfo] = useState<boolean>(false);
  const [highlightedIssue, setHighlightedIssue] = useState<A11yIssue | null>(null);
  const [targetNotFoundId, setTargetNotFoundId] = useState<string | null>(null);

  const mainScrollRef = useRef<HTMLDivElement | null>(null);

  // Run audit on mount and whenever standard changes
  useEffect(() => {
    handleRunAudit(standard);
  }, [standard]);

  const handleRunAudit = (std: WcagStandard = standard) => {
    setIsScanning(true);
    setHighlightedIssue(null);
    setTargetNotFoundId(null);

    // Yield to let React show scanning spinner
    setTimeout(() => {
      try {
        const res = runAccessibilityAudit(std);
        setAuditResult(res);
      } catch (err) {
        console.warn('[Auzaar Pro] Accessibility audit error:', err);
      } finally {
        setIsScanning(false);
      }
    }, 40);
  };

  const toggleExpandIssue = (id: string) => {
    setExpandedIssueIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleFocusIssue = (issue: A11yIssue) => {
    if (issue.element && document.contains(issue.element)) {
      setHighlightedIssue(issue);
      setTargetNotFoundId(null);
    } else {
      // Element not found / detached
      setTargetNotFoundId(issue.id);
      setTimeout(() => setTargetNotFoundId(null), 3000);
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2200);
    } catch {
      console.warn('[Auzaar Pro] Copy failed');
    }
  };

  const handleCopyReport = () => {
    if (!auditResult) return;
    const md = generateMarkdownReport(auditResult);
    copyToClipboard(md, 'report');
  };

  const handleExportJson = () => {
    if (!auditResult) return;
    const jsonStr = generateJsonReport(auditResult);
    downloadFile(
      jsonStr,
      `a11y-audit-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const handleExportHtml = () => {
    if (!auditResult) return;
    const htmlStr = generateHtmlReport(auditResult);
    downloadFile(
      htmlStr,
      `a11y-report-${new Date().toISOString().slice(0, 10)}.html`,
      'text/html'
    );
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedSeverity('all');
  };

  // Filter issues by Category, Severity, and Search Query
  const filteredIssues = useMemo(() => {
    if (!auditResult) return [];
    const query = searchQuery.trim().toLowerCase();

    return auditResult.issues.filter((issue) => {
      // 1. Category match
      const matchesCat =
        selectedCategory === 'all' || issue.category === selectedCategory;

      // 2. Severity match
      const matchesSev =
        selectedSeverity === 'all' || issue.severity === selectedSeverity;

      // 3. Search query match
      const matchesQuery =
        !query ||
        issue.title.toLowerCase().includes(query) ||
        issue.details.toLowerCase().includes(query) ||
        (issue.selector && issue.selector.toLowerCase().includes(query)) ||
        issue.category.toLowerCase().includes(query) ||
        issue.severity.toLowerCase().includes(query) ||
        (issue.wcagCriterion && issue.wcagCriterion.id.includes(query)) ||
        (issue.contrastData && issue.contrastData.fgColorHex.toLowerCase().includes(query));

      return matchesCat && matchesSev && matchesQuery;
    });
  }, [auditResult, selectedCategory, selectedSeverity, searchQuery]);

  // Group filtered issues by category preserving standard order
  const groupedIssues = useMemo(() => {
    const categoryOrder: IssueCategory[] = [
      'contrast',
      'images',
      'structure',
      'landmarks',
      'labels',
      'aria',
      'forms',
      'navigation',
    ];
    const groups: { [key in IssueCategory]?: A11yIssue[] } = {};

    for (const cat of categoryOrder) {
      const matching = filteredIssues.filter((i) => i.category === cat);
      if (matching.length > 0) {
        groups[cat] = matching;
      }
    }
    return groups;
  }, [filteredIssues]);

  // Score color helper
  const getScoreColor = (score: number) => {
    if (score >= 90) return '#84cc16'; // Lime
    if (score >= 70) return '#facc15'; // Amber/Gold
    return '#f87171'; // Red
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== 'all' ||
    selectedSeverity !== 'all';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        background: '#141518',
        userSelect: 'none',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* Live Element Highlight Overlay in Shadow Root */}
      <AccessibilityOverlay
        highlightedElement={highlightedIssue?.element || null}
        highlightedIssue={highlightedIssue}
        onClearHighlight={() => setHighlightedIssue(null)}
      />

      {/* Top Header (Draggable) */}
      <div
        data-popup-header="true"
        title="Click and hold to drag panel • Double-click to reset position"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '11px 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
          flexShrink: 0,
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, userSelect: 'none' }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: 'rgba(132, 204, 22, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AccessibilityIcon size={16} color="#84cc16" />
          </div>
          <span
            style={{
              fontSize: 13.5,
              fontWeight: 600,
              color: '#f1f5f9',
              letterSpacing: '-0.01em',
            }}
          >
            Accessibility
          </span>
        </div>

        {/* Standard Selector & Window Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* WCAG Standard Selector */}
          <select
            value={standard}
            onChange={(e) => setStandard(e.target.value as WcagStandard)}
            title="WCAG Conformance Standard"
            style={{
              background: '#191a20',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 6,
              padding: '3px 6px',
              color: '#cbd5e1',
              fontSize: 11,
              fontWeight: 500,
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            <option value="wcag21-aa">WCAG 2.1 AA</option>
            <option value="wcag22-aa">WCAG 2.2 AA</option>
            <option value="wcag22-aaa">WCAG 2.2 AAA (Strict)</option>
          </select>

          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin panel' : 'Pin panel'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: isPinned ? 'rgba(132, 204, 22, 0.2)' : 'transparent',
                border: 'none',
                color: isPinned ? '#84cc16' : '#94a3b8',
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
            title="Close Accessibility"
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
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
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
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

      {/* Main Scrollable Body */}
      <div
        ref={mainScrollRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Score & Summary Card */}
        {auditResult && (
          <div
            style={{
              background: '#191a20',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 12,
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
            }}
          >
            {/* Top Score Row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span
                    style={{
                      fontSize: 32,
                      fontWeight: 800,
                      color: getScoreColor(auditResult.score),
                      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                      lineHeight: 1,
                    }}
                  >
                    {auditResult.score}
                  </span>
                  <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>
                    / 100
                  </span>
                  <button
                    onClick={() => setShowScoreInfo((p) => !p)}
                    title="How is this score calculated?"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      padding: 2,
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#94a3b8')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                  >
                    <HelpCircle size={13} />
                  </button>
                </div>
                <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                  Accessibility score &bull; {auditResult.rulesEvaluatedCount} rule types evaluated
                </div>
              </div>

              {/* Action Toolbar: Refresh, Copy Report, Export JSON, Export HTML */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <button
                  onClick={() => handleRunAudit()}
                  disabled={isScanning}
                  title="Re-run accessibility scan"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 7,
                    background: isScanning
                      ? 'rgba(132, 204, 22, 0.2)'
                      : 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: isScanning ? '#84cc16' : '#cbd5e1',
                    cursor: isScanning ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isScanning) e.currentTarget.style.color = '#ffffff';
                  }}
                  onMouseLeave={(e) => {
                    if (!isScanning) e.currentTarget.style.color = '#cbd5e1';
                  }}
                >
                  <RotateCcw
                    size={13}
                    style={{
                      animation: isScanning ? 'spin 1s linear infinite' : 'none',
                    }}
                  />
                </button>

                <button
                  onClick={handleCopyReport}
                  title="Copy full report as Markdown"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 7,
                    background:
                      copiedType === 'report'
                        ? 'rgba(132, 204, 22, 0.2)'
                        : 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: copiedType === 'report' ? '#84cc16' : '#cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copiedType === 'report' ? <Check size={13} /> : <Copy size={13} />}
                </button>

                <button
                  onClick={handleExportJson}
                  title="Export audit results as JSON"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 7,
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: '#cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#cbd5e1')}
                >
                  <Code size={13} />
                </button>

                <button
                  onClick={handleExportHtml}
                  title="Export styled HTML report"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 7,
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: '#cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#cbd5e1')}
                >
                  <Download size={13} />
                </button>
              </div>
            </div>

            {/* Score calculation explanation popover */}
            {showScoreInfo && (
              <div
                style={{
                  background: '#14151a',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 8,
                  padding: '10px 12px',
                  fontSize: 11.5,
                  color: '#94a3b8',
                  lineHeight: 1.5,
                }}
              >
                <div style={{ color: '#f1f5f9', fontWeight: 600, marginBottom: 4 }}>
                  Deterministic Score Calculation
                </div>
                <div>{auditResult.scoreBreakdown.formulaDescription}</div>
                <div style={{ marginTop: 6, fontSize: 11, color: '#64748b' }}>
                  Total Penalty: <strong>-{auditResult.scoreBreakdown.totalPenalty} pts</strong>
                </div>
              </div>
            )}

            {/* Severity Filter Badges */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              {/* Errors Badge */}
              <button
                onClick={() =>
                  setSelectedSeverity((prev) => (prev === 'error' ? 'all' : 'error'))
                }
                title="Filter by Errors"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background:
                    selectedSeverity === 'error'
                      ? 'rgba(239, 68, 68, 0.28)'
                      : 'rgba(239, 68, 68, 0.14)',
                  border:
                    selectedSeverity === 'error'
                      ? '1px solid #ef4444'
                      : '1px solid rgba(239, 68, 68, 0.25)',
                  borderRadius: 9999,
                  padding: '4px 10px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#f87171',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: '#ef4444',
                  }}
                />
                <span>Errors {auditResult.errorsCount}</span>
              </button>

              {/* Warnings Badge */}
              <button
                onClick={() =>
                  setSelectedSeverity((prev) => (prev === 'warning' ? 'all' : 'warning'))
                }
                title="Filter by Warnings"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background:
                    selectedSeverity === 'warning'
                      ? 'rgba(234, 179, 8, 0.28)'
                      : 'rgba(234, 179, 8, 0.14)',
                  border:
                    selectedSeverity === 'warning'
                      ? '1px solid #eab308'
                      : '1px solid rgba(234, 179, 8, 0.25)',
                  borderRadius: 9999,
                  padding: '4px 10px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#facc15',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: '#eab308',
                  }}
                />
                <span>Warnings {auditResult.warningsCount}</span>
              </button>

              {/* Info Badge */}
              <button
                onClick={() =>
                  setSelectedSeverity((prev) => (prev === 'info' ? 'all' : 'info'))
                }
                title="Filter by Info items"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background:
                    selectedSeverity === 'info'
                      ? 'rgba(59, 130, 246, 0.28)'
                      : 'rgba(59, 130, 246, 0.14)',
                  border:
                    selectedSeverity === 'info'
                      ? '1px solid #3b82f6'
                      : '1px solid rgba(59, 130, 246, 0.25)',
                  borderRadius: 9999,
                  padding: '4px 10px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: '#60a5fa',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: '#3b82f6',
                  }}
                />
                <span>Info {auditResult.infoCount}</span>
              </button>
            </div>
          </div>
        )}

        {/* Search Bar */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            flexShrink: 0,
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
            placeholder="Filter rule, detail, selector, or WCAG..."
            style={{
              width: '100%',
              background: '#191a20',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 8,
              padding: '7px 28px 7px 32px',
              color: '#e2e8f0',
              fontSize: 12,
              fontFamily: "'Inter', sans-serif",
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              title="Clear search"
              style={{
                position: 'absolute',
                right: 8,
                background: 'transparent',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                padding: 2,
              }}
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Category Filter Pills (Wrapping container, never hides or squishes) */}
        {auditResult && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 6,
              flexShrink: 0,
              padding: '2px 0',
            }}
          >
            {/* All */}
            <button
              onClick={() => setSelectedCategory('all')}
              style={{
                background:
                  selectedCategory === 'all'
                    ? 'rgba(132, 204, 22, 0.16)'
                    : '#191a20',
                border:
                  selectedCategory === 'all'
                    ? '1px solid rgba(132, 204, 22, 0.45)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 9999,
                padding: '4px 10px',
                color: selectedCategory === 'all' ? '#a3e635' : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                minHeight: 26,
                boxSizing: 'border-box',
                transition: 'all 0.15s ease',
              }}
            >
              <span>All</span>
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  background:
                    selectedCategory === 'all'
                      ? 'rgba(132, 204, 22, 0.25)'
                      : 'rgba(255, 255, 255, 0.08)',
                  color: selectedCategory === 'all' ? '#d9f99d' : '#cbd5e1',
                  padding: '1px 6px',
                  borderRadius: 9999,
                }}
              >
                {auditResult.issues.length}
              </span>
            </button>

            {/* Individual categories with counts */}
            {(
              [
                'contrast',
                'images',
                'structure',
                'landmarks',
                'labels',
                'aria',
                'forms',
                'navigation',
              ] as IssueCategory[]
            ).map((cat) => {
              const count = auditResult.categoryCounts[cat] || 0;
              if (count === 0 && selectedCategory !== cat) return null;
              const isSelected = selectedCategory === cat;
              const label = cat.charAt(0).toUpperCase() + cat.slice(1);

              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    background: isSelected
                      ? 'rgba(132, 204, 22, 0.16)'
                      : '#191a20',
                    border: isSelected
                      ? '1px solid rgba(132, 204, 22, 0.45)'
                      : '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 9999,
                    padding: '4px 10px',
                    color: isSelected ? '#a3e635' : '#94a3b8',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    minHeight: 26,
                    boxSizing: 'border-box',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span>{label}</span>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 600,
                      background: isSelected
                        ? 'rgba(132, 204, 22, 0.25)'
                        : 'rgba(255, 255, 255, 0.08)',
                      color: isSelected ? '#d9f99d' : '#cbd5e1',
                      padding: '1px 6px',
                      borderRadius: 9999,
                    }}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Filters Bar (if filtered) */}
        {hasActiveFilters && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 10px',
              background: 'rgba(255, 255, 255, 0.03)',
              borderRadius: 8,
              fontSize: 11.5,
              color: '#94a3b8',
            }}
          >
            <span>
              Showing <strong>{filteredIssues.length}</strong> of{' '}
              {auditResult?.issues.length || 0} issues
            </span>
            <button
              onClick={resetAllFilters}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#38bdf8',
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 500,
                padding: 0,
              }}
            >
              Reset filters
            </button>
          </div>
        )}

        {/* Target element not found notification */}
        {targetNotFoundId && (
          <div
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              background: 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.3)',
              color: '#fde047',
              fontSize: 11.5,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <AlertTriangle size={14} style={{ flexShrink: 0 }} />
            <span>
              Element could not be located in current DOM (it may have been closed or removed).
            </span>
          </div>
        )}

        {/* Issues List Grouped by Category */}
        {Object.entries(groupedIssues).map(([category, issues]) => {
          if (!issues || issues.length === 0) return null;
          const catLabel = category.charAt(0).toUpperCase() + category.slice(1);

          return (
            <div
              key={category}
              style={{
                background: '#191a20',
                border: '1px solid rgba(255, 255, 255, 0.07)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              {/* Category Header */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: '#f1f5f9',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <span>{catLabel}</span>
                </span>
                <span
                  style={{
                    background: '#272832',
                    color: '#cbd5e1',
                    padding: '1px 8px',
                    borderRadius: 9999,
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  {issues.length}
                </span>
              </div>

              {/* Category Issue Items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {issues.map((issue) => {
                  const isHighlighted = highlightedIssue?.id === issue.id;
                  const isExpanded = expandedIssueIds.has(issue.id);

                  return (
                    <div
                      key={issue.id}
                      style={{
                        background: isHighlighted
                          ? 'rgba(132, 204, 22, 0.1)'
                          : '#1f2027',
                        border: isHighlighted
                          ? '1px solid #84cc16'
                          : '1px solid rgba(255, 255, 255, 0.06)',
                        borderRadius: 10,
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {/* Top Row: Severity + Title + WCAG + Action Buttons */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 10,
                        }}
                      >
                        {/* Severity Icon */}
                        <div
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background:
                              issue.severity === 'error'
                                ? 'rgba(239, 68, 68, 0.15)'
                                : issue.severity === 'warning'
                                ? 'rgba(234, 179, 8, 0.15)'
                                : 'rgba(59, 130, 246, 0.15)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            marginTop: 1,
                          }}
                        >
                          {issue.severity === 'error' ? (
                            <AlertCircle size={13} color="#f87171" />
                          ) : issue.severity === 'warning' ? (
                            <AlertTriangle size={13} color="#facc15" />
                          ) : (
                            <Info size={13} color="#60a5fa" />
                          )}
                        </div>

                        {/* Title and details */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                              flexWrap: 'wrap',
                            }}
                          >
                            <span
                              style={{
                                fontSize: 13,
                                fontWeight: 600,
                                color: '#f8fafc',
                              }}
                            >
                              {issue.title}
                            </span>

                            {/* WCAG Criterion Tag */}
                            {issue.wcagCriterion && (
                              <a
                                href={issue.wcagCriterion.url}
                                target="_blank"
                                rel="noreferrer"
                                title={`WCAG ${issue.wcagCriterion.id} ${issue.wcagCriterion.title} (${issue.wcagCriterion.level}) — click to view standard`}
                                style={{
                                  background: 'rgba(56, 189, 248, 0.14)',
                                  border: '1px solid rgba(56, 189, 248, 0.3)',
                                  borderRadius: 4,
                                  padding: '1px 5px',
                                  fontSize: 10.5,
                                  fontWeight: 600,
                                  color: '#38bdf8',
                                  textDecoration: 'none',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 3,
                                }}
                              >
                                <span>WCAG {issue.wcagCriterion.id}</span>
                                <ExternalLink size={9} />
                              </a>
                            )}

                            {/* Badge */}
                            {issue.badge && (
                              <span
                                style={{
                                  background: 'rgba(255, 255, 255, 0.08)',
                                  color: '#cbd5e1',
                                  padding: '1px 5px',
                                  borderRadius: 4,
                                  fontSize: 10,
                                  fontFamily: "'JetBrains Mono', monospace",
                                }}
                              >
                                {issue.badge}
                              </span>
                            )}
                          </div>

                          <div
                            style={{
                              fontSize: 12,
                              color: '#94a3b8',
                              marginTop: 3,
                              lineHeight: 1.45,
                              wordBreak: 'break-word',
                            }}
                          >
                            {issue.details}
                          </div>

                          {/* CSS Selector */}
                          {issue.selector && (
                            <div
                              style={{
                                fontSize: 11,
                                fontFamily: "'JetBrains Mono', monospace",
                                color: '#64748b',
                                marginTop: 4,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {issue.selector}
                            </div>
                          )}
                        </div>

                        {/* Locate Button */}
                        {issue.element && (
                          <button
                            onClick={() => handleFocusIssue(issue)}
                            title="Locate and highlight element on webpage"
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 6,
                              background: isHighlighted
                                ? '#84cc16'
                                : 'rgba(255, 255, 255, 0.05)',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              color: isHighlighted ? '#141518' : '#94a3b8',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              transition: 'all 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              if (!isHighlighted) e.currentTarget.style.color = '#ffffff';
                            }}
                            onMouseLeave={(e) => {
                              if (!isHighlighted) e.currentTarget.style.color = '#94a3b8';
                            }}
                          >
                            <Target size={13} />
                          </button>
                        )}
                      </div>

                      {/* Expand / Collapse Details Button */}
                      {issue.fixSuggestion && (
                        <div
                          style={{
                            borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                            paddingTop: 6,
                            marginTop: 2,
                          }}
                        >
                          <button
                            onClick={() => toggleExpandIssue(issue.id)}
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: isExpanded ? '#38bdf8' : '#64748b',
                              fontSize: 11,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              padding: 0,
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = '#38bdf8')}
                            onMouseLeave={(e) => {
                              if (!isExpanded) e.currentTarget.style.color = '#64748b';
                            }}
                          >
                            <span>{isExpanded ? 'Hide Fix Guide' : 'View Fix Suggestion'}</span>
                            {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                          </button>
                        </div>
                      )}

                      {/* Expanded Fix Details Accordion */}
                      {isExpanded && issue.fixSuggestion && (
                        <div
                          style={{
                            background: '#16171d',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            borderRadius: 8,
                            padding: '10px 12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            fontSize: 11.5,
                            marginTop: 2,
                          }}
                        >
                          {/* Why it matters */}
                          <div>
                            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>
                              Why it matters:{' '}
                            </span>
                            <span style={{ color: '#94a3b8' }}>
                              {issue.fixSuggestion.whyItMatters}
                            </span>
                          </div>

                          {/* Who is affected */}
                          <div>
                            <span style={{ color: '#cbd5e1', fontWeight: 600 }}>
                              Who is affected:{' '}
                            </span>
                            <span style={{ color: '#94a3b8' }}>
                              {issue.fixSuggestion.whoIsAffected}
                            </span>
                          </div>

                          {/* Contrast color swatches and recommended color */}
                          {issue.contrastData && (
                            <div
                              style={{
                                background: '#1e1f26',
                                borderRadius: 6,
                                padding: '8px 10px',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span
                                    style={{
                                      width: 14,
                                      height: 14,
                                      borderRadius: 3,
                                      background: issue.contrastData.fgColorHex,
                                      border: '1px solid rgba(255, 255, 255, 0.2)',
                                    }}
                                  />
                                  <span style={{ fontFamily: 'monospace', color: '#cbd5e1' }}>
                                    FG: {issue.contrastData.fgColorHex}
                                  </span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <span
                                    style={{
                                      width: 14,
                                      height: 14,
                                      borderRadius: 3,
                                      background: issue.contrastData.bgColorHex,
                                      border: '1px solid rgba(255, 255, 255, 0.2)',
                                    }}
                                  />
                                  <span style={{ fontFamily: 'monospace', color: '#cbd5e1' }}>
                                    BG: {issue.contrastData.bgColorHex}
                                  </span>
                                </div>
                              </div>

                              {issue.contrastData.suggestedFgHex && (
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    borderTop: '1px solid rgba(255, 255, 255, 0.06)',
                                    paddingTop: 6,
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                    <span style={{ color: '#84cc16', fontWeight: 600 }}>
                                      Recommended:
                                    </span>
                                    <span
                                      style={{
                                        width: 14,
                                        height: 14,
                                        borderRadius: 3,
                                        background: issue.contrastData.suggestedFgHex,
                                        border: '1px solid rgba(255, 255, 255, 0.2)',
                                      }}
                                    />
                                    <span
                                      style={{
                                        fontFamily: 'monospace',
                                        color: '#f8fafc',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {issue.contrastData.suggestedFgHex}
                                    </span>
                                  </div>
                                  <button
                                    onClick={() =>
                                      copyToClipboard(
                                        issue.contrastData!.suggestedFgHex!,
                                        `color-${issue.id}`
                                      )
                                    }
                                    style={{
                                      background: 'rgba(132, 204, 22, 0.15)',
                                      border: '1px solid rgba(132, 204, 22, 0.3)',
                                      color: '#84cc16',
                                      padding: '2px 8px',
                                      borderRadius: 4,
                                      fontSize: 10.5,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {copiedType === `color-${issue.id}`
                                      ? 'Copied!'
                                      : 'Copy Hex'}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Code before & after */}
                          {issue.fixSuggestion.afterCode && (
                            <div
                              style={{
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 6,
                                marginTop: 4,
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                }}
                              >
                                <span style={{ color: '#cbd5e1', fontWeight: 600 }}>
                                  Suggested Fix:
                                </span>
                                <button
                                  onClick={() =>
                                    copyToClipboard(
                                      issue.fixSuggestion!.afterCode!,
                                      `fix-${issue.id}`
                                    )
                                  }
                                  title="Copy corrected code"
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    color:
                                      copiedType === `fix-${issue.id}`
                                        ? '#84cc16'
                                        : '#38bdf8',
                                    cursor: 'pointer',
                                    fontSize: 11,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    padding: 0,
                                  }}
                                >
                                  {copiedType === `fix-${issue.id}` ? (
                                    <Check size={11} />
                                  ) : (
                                    <Copy size={11} />
                                  )}
                                  <span>
                                    {copiedType === `fix-${issue.id}`
                                      ? 'Copied'
                                      : 'Copy fix'}
                                  </span>
                                </button>
                              </div>

                              <pre
                                style={{
                                  margin: 0,
                                  background: '#0d0e12',
                                  border: '1px solid rgba(255, 255, 255, 0.08)',
                                  borderRadius: 6,
                                  padding: '8px 10px',
                                  fontSize: 11,
                                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                                  color: '#cbd5e1',
                                  overflowX: 'auto',
                                  whiteSpace: 'pre-wrap',
                                }}
                              >
                                <code>{issue.fixSuggestion.afterCode}</code>
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {/* Empty States */}
        {auditResult && filteredIssues.length === 0 && (
          <div
            style={{
              padding: '40px 16px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
            }}
          >
            {auditResult.issues.length === 0 ? (
              <>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: '50%',
                    background: 'rgba(132, 204, 22, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#84cc16',
                  }}
                >
                  <CheckCircle2 size={26} />
                </div>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#f8fafc' }}>
                    Zero Accessibility Barriers Found!
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: '#94a3b8',
                      marginTop: 4,
                      maxWidth: 280,
                      lineHeight: 1.45,
                    }}
                  >
                    No automated issues detected under {standard.toUpperCase()}. Remember to perform manual keyboard and screen reader checks.
                  </div>
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#64748b',
                  }}
                >
                  <Filter size={20} />
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#f1f5f9' }}>
                    No issues match your current filters
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                    Try clearing your search query or selecting a different category.
                  </div>
                </div>
                <button
                  onClick={resetAllFilters}
                  style={{
                    marginTop: 6,
                    background: '#272832',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    color: '#ffffff',
                    padding: '6px 14px',
                    borderRadius: 6,
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Reset all filters
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
