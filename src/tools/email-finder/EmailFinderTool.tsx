import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Pin,
  X,
  Search,
  RotateCw,
  Mail,
  Send,
  Copy,
  Check,
  Download,
  Code2,
  Globe,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { EmailFinderIcon } from './EmailFinderIcon';
import {
  DiscoveredEmail,
  EmailSource,
  EmailFinderFilters,
  DomainSearchState,
} from './types';
import {
  extractEmailsFromDocument,
  filterEmails,
  calculateEmailStats,
  calculateDomainCounts,
  triggerCsvDownload,
  searchEmailsForDomain,
} from './emailFinderEngine';

interface EmailFinderToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const EmailFinderTool: React.FC<EmailFinderToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  // Scanned emails
  const [emails, setEmails] = useState<DiscoveredEmail[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(true);

  // Filters
  const [filters, setFilters] = useState<EmailFinderFilters>({
    query: '',
    selectedSource: 'all',
    selectedDomain: 'all',
  });

  // Domain search modal/bar state
  const [showDomainInput, setShowDomainInput] = useState<boolean>(false);
  const [domainSearchQuery, setDomainSearchQuery] = useState<string>('');
  const [domainSearchState, setDomainSearchState] = useState<DomainSearchState>({
    isSearching: false,
    searchedDomain: '',
    provider: 'local',
    error: null,
  });

  // Feedback states
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [highlightNotice, setHighlightNotice] = useState<string | null>(null);

  // Scan current page
  const scanPage = useCallback(() => {
    setIsScanning(true);
    setTimeout(() => {
      try {
        const found = extractEmailsFromDocument(
          document,
          typeof window !== 'undefined' ? window.location.href : ''
        );
        setEmails(found);
      } catch {
        setEmails([]);
      } finally {
        setIsScanning(false);
      }
    }, 180);
  }, []);

  // Initial scan on mount
  useEffect(() => {
    scanPage();
  }, [scanPage]);

  // Handle Copy Single Email
  const handleCopyEmail = (email: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(email).catch(() => {});
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  // Handle Copy All Filtered Emails
  const handleCopyAll = (filteredList: DiscoveredEmail[]) => {
    if (filteredList.length === 0) return;
    const textToCopy = filteredList.map((e) => e.email).join('\n');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    }
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 1600);
  };

  // Handle Mailto All
  const handleMailtoAll = (filteredList: DiscoveredEmail[]) => {
    if (filteredList.length === 0) return;
    const bccList = filteredList.map((e) => e.email).join(',');
    window.open(`mailto:?bcc=${encodeURIComponent(bccList)}`, '_blank');
  };

  // Highlight / Scroll to email in document
  const handleInspectOnPage = (item: DiscoveredEmail) => {
    try {
      // Find element containing this email or mailto link
      const links = document.querySelectorAll(`a[href*="${item.email}"]`);
      if (links.length > 0) {
        const target = links[0] as HTMLElement;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.style.outline = '3px solid #c084fc';
        target.style.outlineOffset = '2px';
        setTimeout(() => {
          target.style.outline = '';
          target.style.outlineOffset = '';
        }, 2200);
        setHighlightNotice(`Scrolled to "${item.email}" on page`);
        setTimeout(() => setHighlightNotice(null), 2500);
        return;
      }

      setHighlightNotice(`Email found in page text: ${item.email}`);
      setTimeout(() => setHighlightNotice(null), 2500);
    } catch {}
  };

  // Handle Domain Search submission
  const handleDomainSearch = async () => {
    if (!domainSearchQuery.trim()) return;

    setDomainSearchState({
      isSearching: true,
      searchedDomain: domainSearchQuery.trim(),
      provider: 'local',
      error: null,
    });

    const result = await searchEmailsForDomain(domainSearchQuery, emails);

    setDomainSearchState({
      isSearching: false,
      searchedDomain: domainSearchQuery.trim(),
      provider: 'backend',
      error: result.error || null,
    });

    if (result.success && result.emails.length > 0) {
      // Merge unique discovered emails
      setEmails((prev) => {
        const existingKeys = new Set(prev.map((e) => e.email.toLowerCase()));
        const additions = result.emails.filter((e) => !existingKeys.has(e.email.toLowerCase()));
        return [...prev, ...additions];
      });
      // Auto-select this domain filter
      const targetDomain = '@' + domainSearchQuery.trim().toLowerCase().replace(/^@/, '');
      setFilters((f) => ({ ...f, selectedDomain: targetDomain }));
    }
  };

  // Filtered emails list
  const filteredEmails = useMemo(() => {
    return filterEmails(emails, filters);
  }, [emails, filters]);

  // Statistics & Domain Counts
  const stats = useMemo(() => calculateEmailStats(emails), [emails]);
  const domainCounts = useMemo(() => calculateDomainCounts(emails), [emails]);

  // Current page host
  const currentHost = typeof window !== 'undefined' ? window.location.hostname.replace(/^www\./, '') : 'current-site';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        background: '#18181b',
        color: '#f4f4f5',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        overflow: 'hidden',
        boxSizing: 'border-box',
        userSelect: 'none',
      }}
    >
      {/* ================= 1. HEADER BAR ================= */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          cursor: 'grab',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* @ Icon Badge matching Screenshot 1 & 2 */}
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              background: 'rgba(168, 85, 247, 0.15)',
              border: '1px solid rgba(168, 85, 247, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#c084fc',
            }}
          >
            <EmailFinderIcon size={15} stroke="#c084fc" />
          </div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5', letterSpacing: '-0.01em' }}>
              Email Finder
            </div>
          </div>
        </div>

        {/* Pin & Close X */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin' : 'Pin'}
              style={{
                width: 26,
                height: 26,
                borderRadius: 6,
                border: isPinned ? '1px solid rgba(192, 132, 252, 0.35)' : 'none',
                background: isPinned ? 'rgba(192, 132, 252, 0.15)' : 'transparent',
                color: isPinned ? '#c084fc' : '#9ca3af',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              <Pin size={13} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
            </button>
          )}

          <button
            onClick={onClose}
            title="Close Email Finder (Esc)"
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              border: 'none',
              background: 'transparent',
              color: '#9ca3af',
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
              e.currentTarget.style.color = '#9ca3af';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ================= 2. CONTROLS & FILTER SECTION ================= */}
      <div
        style={{
          padding: '14px 16px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          flexShrink: 0,
        }}
      >
        {/* Search Input & Rescan Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              flex: 1,
              height: 36,
              background: '#222226',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              padding: '0 10px',
              gap: 8,
              boxSizing: 'border-box',
            }}
          >
            <Search size={14} style={{ color: '#71717a', flexShrink: 0 }} />
            <input
              type="text"
              placeholder="Filter by email or surrounding text..."
              value={filters.query}
              onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#ffffff',
                fontSize: 12.5,
              }}
            />
            {filters.query && (
              <button
                onClick={() => setFilters((f) => ({ ...f, query: '' }))}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#71717a',
                  cursor: 'pointer',
                  padding: 2,
                  display: 'flex',
                }}
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* Rescan / Refresh Button matching Screenshot 2 */}
          <button
            onClick={scanPage}
            disabled={isScanning}
            title="Rescan current page"
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              background: '#222226',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#a1a1aa',
              cursor: isScanning ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
              flexShrink: 0,
            }}
            onMouseEnter={(e) => {
              if (!isScanning) {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isScanning) {
                e.currentTarget.style.color = '#a1a1aa';
                e.currentTarget.style.background = '#222226';
              }
            }}
          >
            <RotateCw
              size={14}
              style={{
                animation: isScanning ? 'auzaar-spin 0.8s linear infinite' : 'none',
              }}
            />
          </button>
        </div>

        {/* Row 1: Source Filter Chips matching Screenshot 2 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          {/* All sources */}
          <button
            onClick={() => setFilters((f) => ({ ...f, selectedSource: 'all' }))}
            style={{
              height: 28,
              borderRadius: 9999,
              border:
                filters.selectedSource === 'all'
                  ? '1px solid rgba(255, 255, 255, 0.18)'
                  : '1px solid rgba(255, 255, 255, 0.06)',
              background:
                filters.selectedSource === 'all' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.04)',
              color: filters.selectedSource === 'all' ? '#ffffff' : '#a1a1aa',
              fontSize: 12,
              fontWeight: filters.selectedSource === 'all' ? 600 : 400,
              padding: '0 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
            }}
          >
            <span>All sources</span>
            <span style={{ fontSize: 11, opacity: 0.75 }}>{stats.total}</span>
          </button>

          {/* Mailto chip (Blue dot #3b82f6) */}
          <button
            onClick={() =>
              setFilters((f) => ({
                ...f,
                selectedSource: f.selectedSource === 'mailto' ? 'all' : 'mailto',
              }))
            }
            style={{
              height: 28,
              borderRadius: 9999,
              border:
                filters.selectedSource === 'mailto'
                  ? '1px solid rgba(59, 130, 246, 0.4)'
                  : '1px solid rgba(255, 255, 255, 0.06)',
              background:
                filters.selectedSource === 'mailto' ? 'rgba(59, 130, 246, 0.15)' : 'rgba(255, 255, 255, 0.04)',
              color: filters.selectedSource === 'mailto' ? '#ffffff' : '#a1a1aa',
              fontSize: 12,
              fontWeight: filters.selectedSource === 'mailto' ? 600 : 400,
              padding: '0 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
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
            <span>Mailto</span>
            <span style={{ fontSize: 11, opacity: 0.75 }}>{stats.mailtoCount}</span>
          </button>

          {/* Text chip (Green dot #22c55e) */}
          <button
            onClick={() =>
              setFilters((f) => ({
                ...f,
                selectedSource: f.selectedSource === 'text' ? 'all' : 'text',
              }))
            }
            style={{
              height: 28,
              borderRadius: 9999,
              border:
                filters.selectedSource === 'text'
                  ? '1px solid rgba(34, 197, 94, 0.4)'
                  : '1px solid rgba(255, 255, 255, 0.06)',
              background:
                filters.selectedSource === 'text' ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.04)',
              color: filters.selectedSource === 'text' ? '#ffffff' : '#a1a1aa',
              fontSize: 12,
              fontWeight: filters.selectedSource === 'text' ? 600 : 400,
              padding: '0 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#22c55e',
              }}
            />
            <span>Text</span>
            <span style={{ fontSize: 11, opacity: 0.75 }}>{stats.textCount}</span>
          </button>

          {/* Obfuscated chip (Yellow dot #eab308) */}
          <button
            onClick={() =>
              setFilters((f) => ({
                ...f,
                selectedSource: f.selectedSource === 'obfuscated' ? 'all' : 'obfuscated',
              }))
            }
            style={{
              height: 28,
              borderRadius: 9999,
              border:
                filters.selectedSource === 'obfuscated'
                  ? '1px solid rgba(234, 179, 8, 0.4)'
                  : '1px solid rgba(255, 255, 255, 0.06)',
              background:
                filters.selectedSource === 'obfuscated' ? 'rgba(234, 179, 8, 0.15)' : 'rgba(255, 255, 255, 0.04)',
              color: filters.selectedSource === 'obfuscated' ? '#ffffff' : '#a1a1aa',
              fontSize: 12,
              fontWeight: filters.selectedSource === 'obfuscated' ? 600 : 400,
              padding: '0 12px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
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
            <span>Obfuscated</span>
            <span style={{ fontSize: 11, opacity: 0.75 }}>{stats.obfuscatedCount}</span>
          </button>
        </div>

        {/* Row 2: Domain Filter Chips matching Screenshot 2 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            overflowX: 'auto',
            paddingBottom: 2,
            scrollbarWidth: 'none',
          }}
        >
          {/* All domains */}
          <button
            onClick={() => setFilters((f) => ({ ...f, selectedDomain: 'all' }))}
            style={{
              height: 28,
              borderRadius: 9999,
              border:
                filters.selectedDomain === 'all'
                  ? '1px solid rgba(255, 255, 255, 0.18)'
                  : '1px solid rgba(255, 255, 255, 0.06)',
              background:
                filters.selectedDomain === 'all' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.04)',
              color: filters.selectedDomain === 'all' ? '#ffffff' : '#a1a1aa',
              fontSize: 12,
              fontWeight: filters.selectedDomain === 'all' ? 600 : 400,
              padding: '0 12px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              transition: 'all 0.12s ease',
            }}
          >
            All domains
          </button>

          {/* Dynamic domain pills e.g. @checkout.monthly 1, @nova-data-ai.com 1 */}
          {domainCounts.map(({ domain, count }) => {
            const isSelected = filters.selectedDomain.toLowerCase() === domain.toLowerCase();
            return (
              <button
                key={domain}
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    selectedDomain: isSelected ? 'all' : domain,
                  }))
                }
                style={{
                  height: 28,
                  borderRadius: 9999,
                  border: isSelected
                    ? '1px solid rgba(192, 132, 252, 0.4)'
                    : '1px solid rgba(255, 255, 255, 0.06)',
                  background: isSelected ? 'rgba(192, 132, 252, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                  color: isSelected ? '#ffffff' : '#a1a1aa',
                  fontSize: 12,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  fontWeight: isSelected ? 600 : 400,
                  padding: '0 12px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.12s ease',
                }}
              >
                <span>{domain}</span>
                <span style={{ fontSize: 11, opacity: 0.75 }}>{count}</span>
              </button>
            );
          })}

          {/* Domain Search Toggle Pill */}
          <button
            onClick={() => setShowDomainInput((prev) => !prev)}
            title="Search another domain"
            style={{
              height: 28,
              borderRadius: 9999,
              border: showDomainInput
                ? '1px solid rgba(56, 189, 248, 0.4)'
                : '1px dashed rgba(255, 255, 255, 0.15)',
              background: showDomainInput ? 'rgba(56, 189, 248, 0.12)' : 'transparent',
              color: showDomainInput ? '#38bdf8' : '#71717a',
              fontSize: 11.5,
              padding: '0 10px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Globe size={11} />
            <span>Search domain...</span>
          </button>
        </div>

        {/* Optional Domain Search Input Bar */}
        {showDomainInput && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              background: 'rgba(56, 189, 248, 0.06)',
              border: '1px solid rgba(56, 189, 248, 0.2)',
              borderRadius: 8,
              animation: 'auzaar-fade-in 0.15s ease',
            }}
          >
            <Globe size={14} style={{ color: '#38bdf8', flexShrink: 0 }} />
            <input
              type="text"
              placeholder="e.g. stripe.com or company.org"
              value={domainSearchQuery}
              onChange={(e) => setDomainSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleDomainSearch();
              }}
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#ffffff',
                fontSize: 12,
              }}
            />
            <button
              onClick={handleDomainSearch}
              disabled={domainSearchState.isSearching}
              style={{
                height: 26,
                borderRadius: 6,
                background: '#38bdf8',
                border: 'none',
                color: '#0f172a',
                fontSize: 11.5,
                fontWeight: 600,
                padding: '0 10px',
                cursor: domainSearchState.isSearching ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              {domainSearchState.isSearching ? (
                <Loader2 size={12} style={{ animation: 'auzaar-spin 1s linear infinite' }} />
              ) : (
                <Search size={12} />
              )}
              <span>Search</span>
            </button>
          </div>
        )}

        {highlightNotice && (
          <div
            style={{
              fontSize: 11.5,
              color: '#c084fc',
              padding: '4px 10px',
              background: 'rgba(192, 132, 252, 0.1)',
              borderRadius: 6,
              border: '1px solid rgba(192, 132, 252, 0.25)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Check size={12} />
            <span>{highlightNotice}</span>
          </div>
        )}
      </div>

      {/* ================= 3. RESULTS CONTAINER (Screenshot 2) ================= */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '0 16px 16px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{
            background: '#222226',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 12,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Top Bar of Results Card (Screenshot 2: '2 emails', <>, 📥, ✈️, Copy all) */}
          <div
            style={{
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            }}
          >
            {/* Left Count */}
            <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
              {filteredEmails.length} {filteredEmails.length === 1 ? 'email' : 'emails'}
            </div>

            {/* Right Action Icons & Copy All Button */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {/* Highlight / Inspect Icon button (<>) */}
              <button
                onClick={() => {
                  if (filteredEmails.length > 0) {
                    handleInspectOnPage(filteredEmails[0]);
                  }
                }}
                disabled={filteredEmails.length === 0}
                title="Inspect on page"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  color: '#9ca3af',
                  cursor: filteredEmails.length === 0 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#9ca3af';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
              >
                <Code2 size={14} />
              </button>

              {/* Download CSV button (📥) */}
              <button
                onClick={() => triggerCsvDownload(filteredEmails, currentHost)}
                disabled={filteredEmails.length === 0}
                title="Export results to CSV"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  color: '#9ca3af',
                  cursor: filteredEmails.length === 0 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#9ca3af';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
              >
                <Download size={14} />
              </button>

              {/* Compose Mailto all button (✈️) */}
              <button
                onClick={() => handleMailtoAll(filteredEmails)}
                disabled={filteredEmails.length === 0}
                title="Compose email to all (BCC)"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  color: '#9ca3af',
                  cursor: filteredEmails.length === 0 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#9ca3af';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
              >
                <Send size={13} />
              </button>

              {/* Copy all button (White pill button from Screenshot 2) */}
              <button
                onClick={() => handleCopyAll(filteredEmails)}
                disabled={filteredEmails.length === 0}
                style={{
                  height: 30,
                  borderRadius: 9999,
                  background: '#ffffff',
                  border: 'none',
                  color: '#18181b',
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '0 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: filteredEmails.length === 0 ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
                  transition: 'all 0.12s ease',
                  flexShrink: 0,
                }}
                onMouseEnter={(e) => {
                  if (filteredEmails.length > 0) {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                {copiedAll ? <Check size={12} color="#16a34a" /> : <Copy size={12} />}
                <span>{copiedAll ? 'Copied!' : 'Copy all'}</span>
              </button>
            </div>
          </div>

          {/* Results List or Empty/Loading States */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {isScanning ? (
              <div
                style={{
                  padding: '40px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  color: '#9ca3af',
                  fontSize: 12.5,
                }}
              >
                <Loader2 size={24} style={{ animation: 'auzaar-spin 1s linear infinite', color: '#c084fc' }} />
                <span>Scanning page for email addresses...</span>
              </div>
            ) : filteredEmails.length === 0 ? (
              <div
                style={{
                  padding: '36px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  textAlign: 'center',
                  color: '#71717a',
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#a1a1aa',
                  }}
                >
                  <Mail size={18} />
                </div>
                <div style={{ fontSize: 13, fontWeight: 500, color: '#f4f4f5' }}>
                  No emails found
                </div>
                <div style={{ fontSize: 11.5, maxWidth: 260, lineHeight: 1.45 }}>
                  {filters.query || filters.selectedSource !== 'all' || filters.selectedDomain !== 'all'
                    ? 'No email addresses match your active search or filters.'
                    : 'No visible, mailto, or obfuscated emails were detected on this page.'}
                </div>
              </div>
            ) : (
              filteredEmails.map((item, index) => {
                const isCopied = copiedId === item.id;
                const isLast = index === filteredEmails.length - 1;

                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      padding: '12px 14px',
                      gap: 12,
                      borderBottom: isLast ? 'none' : '1px solid rgba(255, 255, 255, 0.04)',
                      transition: 'background 0.12s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    {/* Mail envelope icon in dark rounded square (Screenshot 2) */}
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: 'rgba(255, 255, 255, 0.04)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#9ca3af',
                        flexShrink: 0,
                        marginTop: 1,
                      }}
                    >
                      <Mail size={15} />
                    </div>

                    {/* Middle Column: Email, Badges, Surrounding Context Snippet */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {/* Email address in monospace font */}
                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 600,
                          color: '#f4f4f5',
                          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                          letterSpacing: '-0.01em',
                          wordBreak: 'break-all',
                        }}
                      >
                        {item.email}
                      </div>

                      {/* Source Badges Row (Screenshot 2: Mailto, Text, Obfuscated) */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          marginTop: 4,
                          marginBottom: 4,
                          flexWrap: 'wrap',
                        }}
                      >
                        {item.sources.includes('mailto') && (
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 500,
                              borderRadius: 9999,
                              padding: '1px 8px',
                              background: 'rgba(59, 130, 246, 0.15)',
                              border: '1px solid rgba(59, 130, 246, 0.3)',
                              color: '#60a5fa',
                            }}
                          >
                            Mailto
                          </span>
                        )}

                        {item.sources.includes('text') && (
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 500,
                              borderRadius: 9999,
                              padding: '1px 8px',
                              background: 'rgba(34, 197, 94, 0.15)',
                              border: '1px solid rgba(34, 197, 94, 0.3)',
                              color: '#4ade80',
                            }}
                          >
                            Text
                          </span>
                        )}

                        {item.sources.includes('obfuscated') && (
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 500,
                              borderRadius: 9999,
                              padding: '1px 8px',
                              background: 'rgba(234, 179, 8, 0.15)',
                              border: '1px solid rgba(234, 179, 8, 0.3)',
                              color: '#facc15',
                            }}
                          >
                            Obfuscated
                          </span>
                        )}

                        {item.sources.includes('domain') && (
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 500,
                              borderRadius: 9999,
                              padding: '1px 8px',
                              background: 'rgba(168, 85, 247, 0.15)',
                              border: '1px solid rgba(168, 85, 247, 0.3)',
                              color: '#c084fc',
                            }}
                          >
                            Domain
                          </span>
                        )}
                      </div>

                      {/* Surrounding Context Snippet in Muted Font (Screenshot 2) */}
                      {item.contextSnippet && (
                        <div
                          style={{
                            fontSize: 11.5,
                            color: '#71717a',
                            lineHeight: 1.4,
                            wordBreak: 'break-word',
                          }}
                        >
                          {item.contextSnippet}
                        </div>
                      )}
                    </div>

                    {/* Right Buttons: Send & Copy (Screenshot 2) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      {/* Send button */}
                      <button
                        onClick={() => window.open(`mailto:${item.email}`, '_blank')}
                        title={`Send email to ${item.email}`}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          background: 'rgba(255, 255, 255, 0.04)',
                          border: '1px solid rgba(255, 255, 255, 0.06)',
                          color: '#9ca3af',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.12s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#ffffff';
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#9ca3af';
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                        }}
                      >
                        <Send size={13} />
                      </button>

                      {/* Copy button */}
                      <button
                        onClick={() => handleCopyEmail(item.email, item.id)}
                        title={isCopied ? 'Copied!' : 'Copy email to clipboard'}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          background: isCopied ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                          border: isCopied ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(255, 255, 255, 0.06)',
                          color: isCopied ? '#4ade80' : '#9ca3af',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.12s ease',
                        }}
                        onMouseEnter={(e) => {
                          if (!isCopied) {
                            e.currentTarget.style.color = '#ffffff';
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isCopied) {
                            e.currentTarget.style.color = '#9ca3af';
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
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
    </div>
  );
};
