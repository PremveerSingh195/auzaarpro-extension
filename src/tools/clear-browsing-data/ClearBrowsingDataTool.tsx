import React, { useState, useEffect, useMemo } from 'react';
import {
  Pin,
  X,
  Home,
  Globe,
  Check,
  RotateCcw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { ClearBrowsingDataIcon } from './ClearBrowsingDataIcon';
import {
  DataCategoryKey,
  TimeRangeOption,
  BrowsingDataScope,
  SelectedCategoriesMap,
} from './types';
import {
  BROWSING_DATA_CATEGORIES,
  DEFAULT_SELECTED_CATEGORIES,
  TIME_RANGE_OPTIONS,
  getTimeRangeLabel,
  formatConfirmationSummary,
} from './browsingDataEngine';

interface ClearBrowsingDataToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const ClearBrowsingDataTool: React.FC<ClearBrowsingDataToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [scope, setScope] = useState<BrowsingDataScope>('this-site');
  const [currentDomain, setCurrentDomain] = useState<string>('');
  const [currentOrigin, setCurrentOrigin] = useState<string>('');
  const [timeRange, setTimeRange] = useState<TimeRangeOption>('last-hour');
  const [selectedCategories, setSelectedCategories] = useState<SelectedCategoriesMap>(
    DEFAULT_SELECTED_CATEGORIES
  );

  // Operation state
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [isClearing, setIsClearing] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Retrieve current active tab origin & hostname
  useEffect(() => {
    let hostname = window.location?.hostname || '';
    let origin = window.location?.origin || '';

    if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url) {
          try {
            const parsed = new URL(tabs[0].url);
            hostname = parsed.hostname;
            origin = parsed.origin;
            setCurrentDomain(hostname);
            setCurrentOrigin(origin);
          } catch {
            setCurrentDomain('this-page');
            setCurrentOrigin('');
          }
        }
      });
    } else {
      setCurrentDomain(hostname || 'www.thehindu.com');
      setCurrentOrigin(origin || 'https://www.thehindu.com');
    }
  }, []);

  // Category toggle handler
  const handleToggleCategory = (key: DataCategoryKey) => {
    setSelectedCategories((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Quick selection helpers
  const selectedCount = useMemo(() => {
    return Object.values(selectedCategories).filter(Boolean).length;
  }, [selectedCategories]);

  const handleSelectAll = () => {
    const allSelected = {} as SelectedCategoriesMap;
    BROWSING_DATA_CATEGORIES.forEach((cat) => {
      allSelected[cat.key] = true;
    });
    setSelectedCategories(allSelected);
  };

  const handleClearAll = () => {
    const noneSelected = {} as SelectedCategoriesMap;
    BROWSING_DATA_CATEGORIES.forEach((cat) => {
      noneSelected[cat.key] = false;
    });
    setSelectedCategories(noneSelected);
  };

  const handleResetDefaults = () => {
    setSelectedCategories(DEFAULT_SELECTED_CATEGORIES);
    setTimeRange('last-hour');
    setScope('this-site');
    setSuccessMessage(null);
    setErrorMessage(null);
  };

  // Perform clear browsing data
  const handleExecuteClear = () => {
    if (selectedCount === 0) return;
    setIsClearing(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload = {
      type: 'CLEAR_BROWSING_DATA',
      scope,
      origin: currentOrigin,
      domain: currentDomain,
      timeRange,
      categories: selectedCategories,
    };

    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage(payload, (res) => {
        setIsClearing(false);
        setIsConfirming(false);

        if (chrome.runtime.lastError) {
          setErrorMessage(chrome.runtime.lastError.message || 'Failed to clear browsing data');
          return;
        }

        if (res?.success) {
          const count = res.clearedCount ?? selectedCount;
          const targetName = scope === 'this-site' ? currentDomain : 'all sites';
          setSuccessMessage(
            `Successfully cleared ${count} data categories for ${targetName}!`
          );
          setTimeout(() => setSuccessMessage(null), 4000);
        } else {
          setErrorMessage(res?.error || 'An error occurred while clearing browsing data');
        }
      });
    } else {
      // Development mock fallback
      setTimeout(() => {
        setIsClearing(false);
        setIsConfirming(false);
        const targetName = scope === 'this-site' ? currentDomain : 'all sites';
        setSuccessMessage(
          `Successfully cleared ${selectedCount} data categories for ${targetName}!`
        );
        setTimeout(() => setSuccessMessage(null), 4000);
      }, 700);
    }
  };

  const summary = useMemo(
    () =>
      formatConfirmationSummary(
        scope,
        currentDomain,
        timeRange,
        selectedCategories
      ),
    [scope, currentDomain, timeRange, selectedCategories]
  );

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#141518',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: '#f8fafc',
        userSelect: 'none',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* ================= 1. HEADER ================= */}
      <div
        data-popup-header="true"
        style={{
          height: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          flexShrink: 0,
          background: '#141518',
        }}
      >
        {/* Left: Icon & Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ClearBrowsingDataIcon size={18} stroke="#f43f5e" />
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#f8fafc',
              letterSpacing: '-0.01em',
            }}
          >
            Clear Browsing Data
          </span>
        </div>

        {/* Right: Pin & Close Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin Panel' : 'Pin Panel'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: isPinned ? '1px solid rgba(244, 63, 94, 0.35)' : 'none',
                background: isPinned ? 'rgba(244, 63, 94, 0.15)' : 'transparent',
                color: isPinned ? '#f43f5e' : '#94a3b8',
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

      {/* ================= 2. SCROLLABLE CONTENT BODY ================= */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          padding: '12px 14px 14px 14px',
        }}
      >
        {/* Success / Error Notification Banners */}
        {successMessage && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 12px',
              borderRadius: 8,
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid rgba(34, 197, 94, 0.35)',
              color: '#86efac',
              fontSize: 12,
              animation: 'auzaar-fade-in 0.15s ease',
            }}
          >
            <CheckCircle2 size={15} color="#22c55e" style={{ flexShrink: 0 }} />
            <span style={{ lineHeight: 1.4 }}>{successMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 12px',
              borderRadius: 8,
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#fca5a5',
              fontSize: 12,
              animation: 'auzaar-fade-in 0.15s ease',
            }}
          >
            <AlertTriangle size={15} color="#ef4444" style={{ flexShrink: 0 }} />
            <span style={{ lineHeight: 1.4 }}>{errorMessage}</span>
          </div>
        )}

        {/* Card 1: Scope & Time Range Selector (Matching Screenshot 2) */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 14,
            padding: 14,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          {/* Scope Segmented Control: [ This site ]  [ All sites ] */}
          <div
            style={{
              display: 'flex',
              background: '#141518',
              borderRadius: 22,
              padding: 3,
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            <button
              onClick={() => setScope('this-site')}
              style={{
                flex: 1,
                padding: '6px 14px',
                borderRadius: 18,
                border: 'none',
                background: scope === 'this-site' ? '#2c2d33' : 'transparent',
                color: scope === 'this-site' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: scope === 'this-site' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
                boxShadow: scope === 'this-site' ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
              }}
            >
              <Home size={13} />
              <span>This site</span>
            </button>

            <button
              onClick={() => setScope('all-sites')}
              style={{
                flex: 1,
                padding: '6px 14px',
                borderRadius: 18,
                border: 'none',
                background: scope === 'all-sites' ? '#2c2d33' : 'transparent',
                color: scope === 'all-sites' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: scope === 'all-sites' ? 600 : 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
                boxShadow: scope === 'all-sites' ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
              }}
            >
              <Globe size={13} />
              <span>All sites</span>
            </button>
          </div>

          {/* Subtitle with active domain / scope */}
          <div
            style={{
              fontSize: 12,
              color: '#94a3b8',
              fontFamily: 'monospace, sans-serif',
              padding: '0 2px',
              wordBreak: 'break-all',
            }}
          >
            {scope === 'this-site' ? currentDomain || 'Active tab' : 'All sites & browser records'}
          </div>

          {/* Time range label */}
          <div style={{ fontSize: 12, fontWeight: 500, color: '#94a3b8', marginTop: 2 }}>
            Time range
          </div>

          {/* Time range pills matching Screenshot 2 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Row 1: Last hour | Last 24 hours | Last 7 days */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {TIME_RANGE_OPTIONS.slice(0, 3).map((opt) => {
                const isActive = timeRange === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setTimeRange(opt.id)}
                    style={{
                      flex: 1,
                      padding: '5px 10px',
                      borderRadius: 14,
                      background: isActive ? '#2c2d33' : '#1c1d22',
                      border: isActive
                        ? '1px solid rgba(255, 255, 255, 0.15)'
                        : '1px solid rgba(255, 255, 255, 0.06)',
                      color: isActive ? '#ffffff' : '#94a3b8',
                      fontSize: 11.5,
                      fontWeight: isActive ? 600 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {/* Row 2: Last 30 days | All time */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {TIME_RANGE_OPTIONS.slice(3, 5).map((opt) => {
                const isActive = timeRange === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setTimeRange(opt.id)}
                    style={{
                      flex: 1,
                      padding: '5px 10px',
                      borderRadius: 14,
                      background: isActive ? '#2c2d33' : '#1c1d22',
                      border: isActive
                        ? '1px solid rgba(255, 255, 255, 0.15)'
                        : '1px solid rgba(255, 255, 255, 0.06)',
                      color: isActive ? '#ffffff' : '#94a3b8',
                      fontSize: 11.5,
                      fontWeight: isActive ? 600 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.3)' : 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 2: "What to clear" Category List (Matching Screenshot 2) */}
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            borderRadius: 14,
            padding: '14px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {/* Section Header */}
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#f8fafc',
              padding: '0 6px 6px 6px',
            }}
          >
            What to clear
          </div>

          {/* 11 Category Rows */}
          {BROWSING_DATA_CATEGORIES.map((category) => {
            const isChecked = Boolean(selectedCategories[category.key]);
            const showGlobalBadge = scope === 'this-site' && category.isGlobalOnly;

            return (
              <div
                key={category.key}
                onClick={() => handleToggleCategory(category.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '7px 10px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  transition: 'background 0.12s ease',
                  userSelect: 'none',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                {/* Custom Checkbox */}
                <div
                  style={{
                    width: 17,
                    height: 17,
                    borderRadius: 4,
                    border: isChecked
                      ? '1.5px solid #3b82f6'
                      : '1.5px solid rgba(255, 255, 255, 0.22)',
                    background: isChecked ? '#3b82f6' : 'rgba(255, 255, 255, 0.04)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'all 0.12s ease',
                  }}
                >
                  {isChecked && <Check size={12} color="#ffffff" strokeWidth={3} />}
                </div>

                {/* Category Label */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    flex: 1,
                  }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: isChecked ? 500 : 400,
                      color: isChecked ? '#f8fafc' : '#cbd5e1',
                    }}
                  >
                    {category.label}
                  </span>

                  {/* Golden / Amber 'Global' Badge matching screenshot */}
                  {showGlobalBadge && (
                    <span
                      title="This category clears globally across all websites in Chrome"
                      style={{
                        background: 'rgba(245, 158, 11, 0.14)',
                        color: '#f59e0b',
                        border: '1px solid rgba(245, 158, 11, 0.28)',
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '1px 6px',
                        borderRadius: 6,
                        letterSpacing: '0.02em',
                      }}
                    >
                      Global
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= 3. BOTTOM ACTION FOOTER ================= */}
      <div
        style={{
          padding: '10px 14px 14px 14px',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          background: '#141518',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          flexShrink: 0,
        }}
      >
        {/* Quick controls row: selection count & quick links */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 11.5,
            color: '#94a3b8',
          }}
        >
          <span>{selectedCount} of 11 selected</span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={handleSelectAll}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                fontSize: 11.5,
                cursor: 'pointer',
                padding: 0,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
            >
              Select all
            </button>

            <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>•</span>

            <button
              onClick={handleClearAll}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                fontSize: 11.5,
                cursor: 'pointer',
                padding: 0,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
            >
              Clear all
            </button>

            <span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>•</span>

            <button
              onClick={handleResetDefaults}
              title="Reset to default selection"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                fontSize: 11.5,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: 0,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#f8fafc')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
            >
              <RotateCcw size={11} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Primary Clear Data Button */}
        <button
          onClick={() => setIsConfirming(true)}
          disabled={selectedCount === 0 || isClearing}
          style={{
            height: 38,
            borderRadius: 10,
            border: 'none',
            background:
              selectedCount === 0
                ? '#24252c'
                : 'linear-gradient(135deg, #f43f5e 0%, #e11d48 100%)',
            color: selectedCount === 0 ? '#64748b' : '#ffffff',
            fontSize: 13,
            fontWeight: 600,
            cursor: selectedCount === 0 ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            boxShadow:
              selectedCount > 0
                ? '0 4px 14px rgba(244, 63, 94, 0.35)'
                : 'none',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            if (selectedCount > 0) {
              e.currentTarget.style.opacity = '0.92';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.opacity = '1';
          }}
        >
          <Trash2 size={15} />
          <span>Clear Data ({selectedCount})</span>
        </button>
      </div>

      {/* ================= 4. CONFIRMATION MODAL OVERLAY ================= */}
      {isConfirming && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(4px)',
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            boxSizing: 'border-box',
            animation: 'auzaar-fade-in 0.15s ease',
          }}
        >
          <div
            style={{
              width: '100%',
              background: '#191b22',
              border: '1px solid rgba(244, 63, 94, 0.3)',
              borderRadius: 14,
              padding: 18,
              boxShadow: '0 20px 40px rgba(0,0,0,0.7)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {/* Modal Title */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  background: 'rgba(244, 63, 94, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#f43f5e',
                  flexShrink: 0,
                }}
              >
                <Trash2 size={16} />
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#f8fafc' }}>
                  Clear Browsing Data?
                </div>
                <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                  {summary.scopeLabel} · {summary.timeRangeLabel}
                </div>
              </div>
            </div>

            {/* List of categories being cleared */}
            <div
              style={{
                background: 'rgba(0, 0, 0, 0.25)',
                borderRadius: 8,
                padding: '10px 12px',
                fontSize: 12,
                color: '#cbd5e1',
                lineHeight: 1.5,
              }}
            >
              This will remove <strong>{summary.selectedCount}</strong> data categories:{' '}
              <span style={{ color: '#f43f5e' }}>{summary.labels.join(', ')}</span>.
            </div>

            {/* Warning note */}
            {selectedCategories.cookies && (
              <div
                style={{
                  fontSize: 11,
                  color: '#f59e0b',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <AlertTriangle size={12} style={{ flexShrink: 0 }} />
                <span>Cookies are selected. You may be signed out of accounts.</span>
              </div>
            )}

            {/* Confirmation Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <button
                onClick={() => setIsConfirming(false)}
                disabled={isClearing}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: 8,
                  background: '#24252c',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#cbd5e1',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleExecuteClear}
                disabled={isClearing}
                style={{
                  flex: 1.3,
                  height: 34,
                  borderRadius: 8,
                  background: '#f43f5e',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: isClearing ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  boxShadow: '0 2px 10px rgba(244, 63, 94, 0.4)',
                }}
              >
                {isClearing ? (
                  <>
                    <Loader2 size={13} className="auzaar-spin" />
                    <span>Clearing...</span>
                  </>
                ) : (
                  <span>Confirm & Clear</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
