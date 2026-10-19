import React, { useState, useEffect } from 'react';
import { Wand2, Pin, X, RotateCcw, LayoutGrid } from 'lucide-react';
import { PageSpeedIcon } from './PageSpeedIcon';
import { PageSpeedAuditData } from './types';
import { auditPageSpeed } from './speedEngine';
import { MetricCard } from './MetricCard';
import { ResourcesBar } from './ResourcesBar';
import { TopResourcesList } from './TopResourcesList';
import { PageWeightCard } from './PageWeightCard';

interface PageSpeedToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const PageSpeedTool: React.FC<PageSpeedToolProps> = ({
  onClose,
  onSwitchTool,
  isPinned = false,
  onTogglePin,
}) => {
  const [auditData, setAuditData] = useState<PageSpeedAuditData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [justReloaded, setJustReloaded] = useState<boolean>(() => {
    try {
      const flag = sessionStorage.getItem('auzaar_just_reloaded') === 'true';
      if (flag) {
        sessionStorage.removeItem('auzaar_just_reloaded');
        return true;
      }
    } catch {}
    return false;
  });

  // Auto-dismiss justReloaded banner after a few seconds
  useEffect(() => {
    if (justReloaded) {
      const timer = setTimeout(() => {
        setJustReloaded(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [justReloaded]);

  // Run audit on mount
  const runAudit = async () => {
    setIsLoading(true);
    try {
      const [data] = await Promise.all([
        auditPageSpeed(),
        new Promise((resolve) => setTimeout(resolve, 350)),
      ]);
      setAuditData(data);
    } catch (err) {
      console.error('Failed to audit page speed:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runAudit();

    // If page is still loading upon mount/reload, re-run audit once load event completes
    if (document.readyState !== 'complete') {
      const handleLoad = () => {
        setTimeout(() => {
          runAudit();
        }, 100);
      };
      window.addEventListener('load', handleLoad, { once: true });
      return () => window.removeEventListener('load', handleLoad);
    }
  }, []);

  // Reload page to measure fresh TTFB, FCP, LCP, Load while preserving tool state
  const handleRefresh = (e?: React.MouseEvent) => {
    // If user holds Alt/Option or Shift, perform live re-audit without reloading page
    if (e && (e.altKey || e.shiftKey)) {
      runAudit();
      return;
    }

    if (isReloading) return;
    setIsReloading(true);

    try {
      sessionStorage.setItem('auzaar_persist_open', 'true');
      sessionStorage.setItem('auzaar_persist_tool', 'page-speed');
      sessionStorage.setItem('auzaar_persist_pinned', isPinned ? 'true' : 'false');
      sessionStorage.setItem('auzaar_just_reloaded', 'true');
    } catch (err) {
      console.error('Failed to save persistence before reload:', err);
    }

    // Small delay to allow the spin animation to render before browser reloads
    setTimeout(() => {
      try {
        window.location.reload();
      } catch (err) {
        console.error('Failed to reload page:', err);
        setIsReloading(false);
        runAudit();
      }
    }, 150);
  };

  // Keyboard shortcut listener (Esc to close, Cmd+K to switch)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        onSwitchTool?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onSwitchTool]);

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
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* 1. TOP HEADER */}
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
        {/* Title and Icon */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              background: 'rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#38bdf8',
            }}
          >
            <PageSpeedIcon size={17} strokeWidth={2} />
          </div>
          <span style={{ fontSize: 14, fontWeight: 600, color: '#f8fafc' }}>
            Page Speed
          </span>

          {/* Green Status Dot */}
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#10b981',
              boxShadow: '0 0 8px rgba(16, 185, 129, 0.6)',
            }}
          />
        </div>

        {/* Header Right Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onSwitchTool && (
            <button
              onClick={onSwitchTool}
              title="Switch tool (⌘K)"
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
            >
              <Wand2 size={14} />
            </button>
          )}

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
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* 2. SCROLLABLE CONTENT BODY */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {/* PERFORMANCE SECTION */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Performance Header with Re-Audit button */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <LayoutGrid size={13} color="#94a3b8" />
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: '#94a3b8',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                PERFORMANCE
              </span>

              {justReloaded && (
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 600,
                    color: '#34d399',
                    background: 'rgba(16, 185, 129, 0.15)',
                    border: '1px solid rgba(16, 185, 129, 0.3)',
                    borderRadius: 999,
                    padding: '1px 6px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    animation: 'auzaar-slide-in 0.2s ease',
                  }}
                >
                  ● Refreshed
                </span>
              )}
            </div>

            <button
              onClick={handleRefresh}
              title="Reload page & re-audit (Alt+click to re-audit live without reload)"
              disabled={isReloading}
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: isReloading ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                border: isReloading
                  ? '1px solid rgba(56, 189, 248, 0.35)'
                  : '1px solid rgba(255, 255, 255, 0.08)',
                color: isReloading ? '#38bdf8' : '#cbd5e1',
                cursor: isReloading ? 'default' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              <RotateCcw
                size={13}
                style={{
                  animation:
                    isReloading || isLoading
                      ? 'auzaar-spin 0.85s linear infinite'
                      : 'none',
                }}
              />
            </button>
          </div>

          {/* 3x2 Metric Cards Grid */}
          {auditData ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 8,
              }}
            >
              <MetricCard metric={auditData.metrics.ttfb} />
              <MetricCard metric={auditData.metrics.fcp} />
              <MetricCard metric={auditData.metrics.lcp} />
              <MetricCard metric={auditData.metrics.cls} />
              <MetricCard metric={auditData.metrics.domContentLoaded} />
              <MetricCard metric={auditData.metrics.load} />
            </div>
          ) : (
            <div style={{ height: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <RotateCcw size={16} className="auzaar-spin" color="#94a3b8" />
            </div>
          )}
        </div>

        {/* RESOURCES SECTION */}
        {auditData && (
          <ResourcesBar
            totalCount={auditData.totalResourcesCount}
            totalBytes={auditData.totalResourcesBytes}
            breakdown={auditData.resourceBreakdown}
          />
        )}

        {/* TOP RESOURCES SECTION */}
        {auditData && <TopResourcesList resources={auditData.topResources} />}

        {/* PAGE WEIGHT SECTION */}
        {auditData && <PageWeightCard stats={auditData.pageWeight} />}
      </div>

      {/* 3. FOOTER BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#141518',
          fontSize: 11,
          color: '#64748b',
          userSelect: 'none',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                padding: '2px 5px',
                borderRadius: 4,
                fontSize: 10,
                color: '#cbd5e1',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              Esc
            </span>
            <span>close</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                padding: '2px 5px',
                borderRadius: 4,
                fontSize: 10,
                color: '#cbd5e1',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              ⌘K
            </span>
            <span>switch tool</span>
          </div>
        </div>

        <div>
          <span>Live Web Vitals</span>
        </div>
      </div>
    </div>
  );
};
