import React, { useState, useEffect, useMemo } from 'react';
import {
  Pin,
  X,
  Search,
  RotateCcw,
  Copy,
  Check,
  Code2,
  ExternalLink,
  Layers,
  Sparkles,
} from 'lucide-react';
import { SiteStackIcon } from './SiteStackIcon';
import { SiteStackResult, DetectedTechnology, CategoryGroup } from './types';
import { scanSiteStack } from './stackEngine';

interface SiteStackToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const SiteStackTool: React.FC<SiteStackToolProps> = ({
  onClose,
  isPinned = true,
  onTogglePin,
}) => {
  const [scanResult, setScanResult] = useState<SiteStackResult | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [showJsonView, setShowJsonView] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  // Scan on mount
  const handleScan = () => {
    setIsScanning(true);
    try {
      const result = scanSiteStack();
      setScanResult(result);
    } catch (e) {
      console.error('[SiteStack] Scan error:', e);
    } finally {
      setTimeout(() => setIsScanning(false), 250);
    }
  };

  useEffect(() => {
    handleScan();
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

  // Filtered categories and technologies
  const filteredCategories = useMemo(() => {
    if (!scanResult) return [];
    const query = searchQuery.trim().toLowerCase();
    if (!query) return scanResult.categories;

    const result: CategoryGroup[] = [];
    for (const group of scanResult.categories) {
      const categoryMatches = group.category.toLowerCase().includes(query);
      const matchingTechs = group.technologies.filter(
        (t) =>
          categoryMatches ||
          t.name.toLowerCase().includes(query) ||
          t.sources.some((s) => s.toLowerCase().includes(query))
      );

      if (matchingTechs.length > 0) {
        result.push({
          ...group,
          count: matchingTechs.length,
          technologies: matchingTechs,
        });
      }
    }
    return result;
  }, [scanResult, searchQuery]);

  const totalFilteredCount = useMemo(() => {
    return filteredCategories.reduce((acc, cat) => acc + cat.technologies.length, 0);
  }, [filteredCategories]);

  // Copy detected stack summary
  const handleCopySummary = () => {
    if (!scanResult) return;
    const lines = [
      `📦 Site Stack for ${scanResult.hostname} (${scanResult.totalCount} technologies):`,
      '',
    ];

    for (const cat of scanResult.categories) {
      lines.push(`• ${cat.category}:`);
      for (const t of cat.technologies) {
        lines.push(`   - ${t.name} (${t.sources.join(', ')})`);
      }
    }

    lines.push('\nDetected with Auzaar Pro Site Stack');
    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        background: '#121316',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* 1. Header Toolbar */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#cbd5e1',
            }}
          >
            <SiteStackIcon size={17} />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em', color: '#fff' }}>
              Site Stack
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
            title="Close Site Stack (Esc)"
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
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* 2. Search & Action Bar */}
      <div
        style={{
          padding: '12px 14px 8px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexShrink: 0,
        }}
      >
        {/* Search Input */}
        <div
          style={{
            position: 'relative',
            flex: 1,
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
            placeholder="Filter by name, category, source..."
            style={{
              width: '100%',
              height: 34,
              padding: '0 10px 0 32px',
              borderRadius: 8,
              border: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#191b20',
              color: '#ffffff',
              fontSize: 12,
              outline: 'none',
              fontFamily: 'inherit',
              transition: 'border-color 0.15s ease',
            }}
            onFocus={(e) => (e.target.style.borderColor = 'rgba(56, 189, 248, 0.4)')}
            onBlur={(e) => (e.target.style.borderColor = 'rgba(255, 255, 255, 0.08)')}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: 8,
                background: 'none',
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

        {/* Refresh button */}
        <button
          onClick={handleScan}
          title="Re-scan Site Stack"
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            border: '1px solid rgba(255, 255, 255, 0.08)',
            background: '#191b20',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#fff';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#94a3b8';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
          }}
        >
          <RotateCcw
            size={14}
            style={{
              transition: 'transform 0.4s ease',
              transform: isScanning ? 'rotate(360deg)' : 'none',
            }}
          />
        </button>

        {/* Copy summary button */}
        <button
          onClick={handleCopySummary}
          title="Copy Stack Summary"
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            border: '1px solid rgba(255, 255, 255, 0.08)',
            background: copied ? 'rgba(16, 185, 129, 0.15)' : '#191b20',
            color: copied ? '#10b981' : '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            if (!copied) {
              e.currentTarget.style.color = '#fff';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
            }
          }}
          onMouseLeave={(e) => {
            if (!copied) {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
            }
          }}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
        </button>

        {/* JSON / Code View Toggle */}
        <button
          onClick={() => setShowJsonView((prev) => !prev)}
          title="View raw JSON data"
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            border: showJsonView
              ? '1px solid #facc15'
              : '1px solid rgba(255, 255, 255, 0.08)',
            background: showJsonView ? 'rgba(250, 204, 21, 0.15)' : '#191b20',
            color: showJsonView ? '#facc15' : '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <Code2 size={15} />
        </button>
      </div>

      {/* 3. Main Scrollable Content */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          padding: '8px 14px 16px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* Hero Technologies Count Card */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 12,
            padding: '16px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <div
            style={{
              fontSize: 34,
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
            }}
          >
            {totalFilteredCount}
          </div>
          <div style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>
            Technologies
          </div>
        </div>

        {/* Raw JSON View if toggled */}
        {showJsonView ? (
          <div
            style={{
              background: '#0d0e12',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 12,
              padding: 12,
              fontSize: 11,
              fontFamily: 'monospace',
              color: '#cbd5e1',
              overflowX: 'auto',
              maxHeight: 400,
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
            }}
          >
            {JSON.stringify(scanResult?.allTechnologies, null, 2)}
          </div>
        ) : (
          /* Categories & Tech Cards */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filteredCategories.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '36px 16px',
                  color: '#64748b',
                  fontSize: 13,
                }}
              >
                No technologies matching "{searchQuery}"
              </div>
            ) : (
              filteredCategories.map((catGroup) => (
                <div
                  key={catGroup.category}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  {/* Category Header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '2px 4px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {/* Colored category dot */}
                      <div
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: catGroup.color,
                          boxShadow: `0 0 6px ${catGroup.color}`,
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: '#f1f5f9',
                          letterSpacing: '-0.01em',
                        }}
                      >
                        {catGroup.category}
                      </span>
                    </div>

                    {/* Count pill badge */}
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#94a3b8',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        padding: '1px 8px',
                        borderRadius: 12,
                        minWidth: 20,
                        textAlign: 'center',
                      }}
                    >
                      {catGroup.count}
                    </div>
                  </div>

                  {/* Cards under category */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {catGroup.technologies.map((tech) => (
                      <div
                        key={tech.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          background: '#17181c',
                          border: '1px solid rgba(255, 255, 255, 0.05)',
                          borderRadius: 10,
                          padding: '10px 12px',
                          transition: 'background 0.15s ease, border-color 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#1c1e24';
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = '#17181c';
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.05)';
                        }}
                      >
                        {/* Left: Brand Icon + Title & Sources */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            minWidth: 0,
                            flex: 1,
                          }}
                        >
                          {/* Brand Icon or Avatar */}
                          <div
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 7,
                              background: '#23252d',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 11,
                              fontWeight: 800,
                              color: '#fff',
                              flexShrink: 0,
                            }}
                          >
                            {tech.name.substring(0, 2).toUpperCase()}
                          </div>

                          {/* Tech Name & Detection Sources */}
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div
                              style={{
                                fontSize: 13,
                                fontWeight: 600,
                                color: '#ffffff',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {tech.name}
                            </div>
                            <div
                              style={{
                                fontSize: 11,
                                color: '#94a3b8',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                marginTop: 1,
                              }}
                              title={tech.sources.join(' · ')}
                            >
                              {tech.sources.join(' · ')}
                            </div>
                          </div>
                        </div>

                        {/* Right: Active Green Dot + External Link Button */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            flexShrink: 0,
                          }}
                        >
                          {/* Green confidence dot */}
                          <div
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              background: '#22c55e',
                              boxShadow: '0 0 6px #22c55e',
                            }}
                            title="Active on page"
                          />

                          {/* External link button */}
                          <a
                            href={tech.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Open official ${tech.name} site`}
                            style={{
                              color: '#64748b',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: 4,
                              borderRadius: 4,
                              transition: 'color 0.15s ease',
                              textDecoration: 'none',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                            onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                          >
                            <ExternalLink size={13} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 4. Footer Status */}
      <div
        style={{
          padding: '8px 16px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#141518',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 11,
          color: '#94a3b8',
          flexShrink: 0,
        }}
      >
        <span style={{ fontWeight: 500 }}>
          {scanResult ? scanResult.hostname : 'Detecting site stack...'}
        </span>
        <span style={{ color: '#64748b' }}>
          {totalFilteredCount} detected
        </span>
      </div>
    </div>
  );
};
