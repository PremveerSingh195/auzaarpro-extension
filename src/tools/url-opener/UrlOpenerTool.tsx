import React, { useState, useEffect, useRef } from 'react';
import {
  Pin,
  X,
  Play,
  Pause,
  Square,
  RotateCcw,
  ExternalLink,
  Trash2,
  Tag,
  Check,
  Sparkles,
} from 'lucide-react';
import { UrlOpenerIcon } from './UrlOpenerIcon';
import { UrlItem, OpenerStatus } from './types';
import { parseUrls, openSingleUrl, SAMPLE_URLS } from './urlEngine';

interface UrlOpenerToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const UrlOpenerTool: React.FC<UrlOpenerToolProps> = ({
  onClose,
  isPinned = true,
  onTogglePin,
}) => {
  const [rawText, setRawText] = useState<string>('');
  const [delayMs, setDelayMs] = useState<number>(800);
  const [focusTabs, setFocusTabs] = useState<boolean>(false);
  const [status, setStatus] = useState<OpenerStatus>('idle');
  const [openedCount, setOpenedCount] = useState<number>(0);
  const [currentOpeningIndex, setCurrentOpeningIndex] = useState<number>(-1);

  // Parsed URLs list
  const [urlItems, setUrlItems] = useState<UrlItem[]>([]);

  // Refs for loop execution to support pause/stop/adjust mid-run
  const delayRef = useRef<number>(delayMs);
  const focusTabsRef = useRef<boolean>(focusTabs);
  const statusRef = useRef<OpenerStatus>('idle');
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const currentIndexRef = useRef<number>(0);

  // Keep refs in sync
  useEffect(() => {
    delayRef.current = delayMs;
  }, [delayMs]);

  useEffect(() => {
    focusTabsRef.current = focusTabs;
  }, [focusTabs]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Re-parse whenever rawText changes
  useEffect(() => {
    const parsed = parseUrls(rawText);
    setUrlItems(parsed);
    // If not running, reset counters
    if (statusRef.current === 'idle' || statusRef.current === 'done') {
      setOpenedCount(0);
      setCurrentOpeningIndex(-1);
      currentIndexRef.current = 0;
    }
  }, [rawText]);

  // Valid URLs
  const validItems = urlItems.filter((u) => u.isValid);
  const validCount = validItems.length;

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  // Opener step executor
  const executeNextStep = async () => {
    if (statusRef.current !== 'running') return;

    const idx = currentIndexRef.current;
    if (idx >= validItems.length) {
      // Completed all URLs
      setStatus('done');
      setCurrentOpeningIndex(-1);
      return;
    }

    const item = validItems[idx];
    setCurrentOpeningIndex(idx);

    // Update status of this item to opening
    setUrlItems((prev) =>
      prev.map((u) => (u.id === item.id ? { ...u, status: 'opening' } : u))
    );

    // Open the tab
    await openSingleUrl(item.normalized, focusTabsRef.current);

    // Mark as opened
    setUrlItems((prev) =>
      prev.map((u) => (u.id === item.id ? { ...u, status: 'opened' } : u))
    );
    setOpenedCount(idx + 1);
    currentIndexRef.current = idx + 1;

    // Check if finished
    if (currentIndexRef.current >= validItems.length) {
      setStatus('done');
      setCurrentOpeningIndex(-1);
      return;
    }

    // Schedule next iteration using current delayRef (supports adjusting delay mid-run)
    timerRef.current = setTimeout(() => {
      if (statusRef.current === 'running') {
        executeNextStep();
      }
    }, Math.max(0, delayRef.current));
  };

  const handleStart = () => {
    if (validCount === 0) return;
    setStatus('running');
    statusRef.current = 'running';

    // If starting fresh or restarted from end
    if (currentIndexRef.current >= validItems.length) {
      currentIndexRef.current = 0;
      setOpenedCount(0);
      setUrlItems((prev) => prev.map((u) => ({ ...u, status: 'pending' })));
    }

    executeNextStep();
  };

  const handlePause = () => {
    setStatus('paused');
    statusRef.current = 'paused';
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleResume = () => {
    setStatus('running');
    statusRef.current = 'running';
    executeNextStep();
  };

  const handleStop = () => {
    setStatus('idle');
    statusRef.current = 'idle';
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCurrentOpeningIndex(-1);
  };

  const handleReset = () => {
    handleStop();
    setOpenedCount(0);
    currentIndexRef.current = 0;
    setUrlItems((prev) => prev.map((u) => ({ ...u, status: 'pending' })));
  };

  const handleLoadSample = () => {
    setRawText(SAMPLE_URLS);
    handleReset();
  };

  const handleClear = () => {
    setRawText('');
    handleReset();
  };

  const handleOpenIndividualUrl = (url: string) => {
    openSingleUrl(url, true);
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
              background: 'rgba(192, 132, 252, 0.12)',
              border: '1px solid rgba(192, 132, 252, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#c084fc',
            }}
          >
            <UrlOpenerIcon size={16} color="#c084fc" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em', color: '#fff' }}>
              URL Opener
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

      {/* 2. Scrollable Body */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* URLs Input Section */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8,
            }}
          >
            <label style={{ fontSize: 13, fontWeight: 500, color: '#e2e8f0' }}>
              URLs, one per line
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                onClick={handleLoadSample}
                title="Load sample URLs"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 6,
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  background: 'rgba(255, 255, 255, 0.04)',
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#fff';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
              >
                <Tag size={13} />
              </button>

              <button
                onClick={handleClear}
                title="Clear all URLs"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 6,
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  background: 'rgba(255, 255, 255, 0.04)',
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ef4444';
                  e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`example.com\nhttps://github.com\ngoogle.com\n...`}
            rows={5}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              background: '#191b22',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 10,
              padding: '12px',
              fontSize: 12.5,
              fontFamily: "'SF Mono', Monaco, Menlo, 'Courier New', monospace",
              color: '#f8fafc',
              outline: 'none',
              resize: 'vertical',
              lineHeight: 1.5,
              transition: 'border-color 0.15s ease',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = 'rgba(192, 132, 252, 0.5)')}
            onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)')}
          />

          {/* Valid URL Count Badge */}
          {validCount > 0 && (
            <div style={{ marginTop: 8 }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 8px',
                  borderRadius: 6,
                  background: 'rgba(34, 197, 94, 0.12)',
                  border: '1px solid rgba(34, 197, 94, 0.25)',
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#4ade80',
                }}
              >
                {validCount} valid
              </span>
            </div>
          )}
        </div>

        {/* Settings Card */}
        <div
          style={{
            background: '#191b22',
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.07)',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* Delay Slider */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 500, color: '#ffffff' }}>
                Delay between tabs
              </span>
              <span style={{ fontSize: 12.5, color: '#cbd5e1', fontWeight: 500 }}>
                {delayMs} ms
              </span>
            </div>

            <input
              type="range"
              min="0"
              max="5000"
              step="50"
              value={delayMs}
              onChange={(e) => setDelayMs(parseInt(e.target.value, 10))}
              style={{
                width: '100%',
                accentColor: '#ffffff',
                cursor: 'pointer',
              }}
            />
          </div>

          {/* Focus Tabs Toggle Switch */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 500, color: '#ffffff' }}>
              Focus each tab as it opens
            </span>

            {/* Toggle Switch */}
            <div
              onClick={() => setFocusTabs((prev) => !prev)}
              style={{
                width: 38,
                height: 22,
                borderRadius: 9999,
                background: focusTabs ? '#38bdf8' : 'rgba(255, 255, 255, 0.2)',
                position: 'relative',
                cursor: 'pointer',
                transition: 'background 0.2s ease',
              }}
            >
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#ffffff',
                  position: 'absolute',
                  top: 2,
                  left: focusTabs ? 18 : 2,
                  transition: 'left 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {validCount === 0 ? (
          <button
            disabled
            style={{
              width: '100%',
              padding: '11px',
              borderRadius: 9999,
              border: 'none',
              background: '#262930',
              color: '#64748b',
              fontSize: 13.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'not-allowed',
            }}
          >
            <Play size={14} style={{ fill: 'currentColor' }} />
            <span>Open URLs</span>
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Main Action Button */}
            {status === 'idle' && (
              <button
                onClick={handleStart}
                style={{
                  flex: 1,
                  padding: '11px',
                  borderRadius: 9999,
                  border: 'none',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: 13.5,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                  transition: 'all 0.15s ease',
                }}
              >
                <Play size={14} style={{ fill: 'currentColor' }} />
                <span>Open {validCount} URL{validCount > 1 ? 's' : ''}</span>
              </button>
            )}

            {status === 'running' && (
              <button
                onClick={handlePause}
                style={{
                  flex: 1,
                  padding: '11px',
                  borderRadius: 9999,
                  border: 'none',
                  background: '#f59e0b',
                  color: '#0f172a',
                  fontSize: 13.5,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                  transition: 'all 0.15s ease',
                }}
              >
                <Pause size={14} style={{ fill: 'currentColor' }} />
                <span>Pause</span>
              </button>
            )}

            {status === 'paused' && (
              <button
                onClick={handleResume}
                style={{
                  flex: 1,
                  padding: '11px',
                  borderRadius: 9999,
                  border: 'none',
                  background: '#10b981',
                  color: '#ffffff',
                  fontSize: 13.5,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                  transition: 'all 0.15s ease',
                }}
              >
                <Play size={14} style={{ fill: 'currentColor' }} />
                <span>Resume</span>
              </button>
            )}

            {status === 'done' && (
              <button
                onClick={handleStart}
                style={{
                  flex: 1,
                  padding: '11px',
                  borderRadius: 9999,
                  border: 'none',
                  background: '#ffffff',
                  color: '#0f172a',
                  fontSize: 13.5,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                  transition: 'all 0.15s ease',
                }}
              >
                <Play size={14} style={{ fill: 'currentColor' }} />
                <span>Open {validCount} URL{validCount > 1 ? 's' : ''}</span>
              </button>
            )}

            {/* Secondary Action: Reset or Stop */}
            {status === 'running' || status === 'paused' ? (
              <button
                onClick={handleStop}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '11px 18px',
                  borderRadius: 9999,
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  background: 'rgba(239, 68, 68, 0.12)',
                  color: '#f87171',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Square size={13} style={{ fill: 'currentColor' }} />
                <span>Stop</span>
              </button>
            ) : (
              <button
                onClick={handleReset}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '11px 18px',
                  borderRadius: 9999,
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  background: 'rgba(255, 255, 255, 0.05)',
                  color: '#e2e8f0',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            )}
          </div>
        )}

        {/* Progress Card (Shown when running, paused, done, or tabs opened) */}
        {(status !== 'idle' || openedCount > 0) && (
          <div
            style={{
              background: '#191b22',
              borderRadius: 12,
              border: '1px solid rgba(255, 255, 255, 0.07)',
              padding: '14px 16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 22, fontWeight: 700, color: '#ffffff' }}>
                {openedCount}/{validCount}
              </span>
              <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>tabs</span>
            </div>

            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
              {status === 'done' && 'Done'}
              {status === 'running' && `Opening tab ${openedCount + 1} of ${validCount}...`}
              {status === 'paused' && `Paused at tab ${openedCount} of ${validCount}`}
              {status === 'idle' && openedCount > 0 && 'Ready'}
            </div>

            {/* Green Progress Bar */}
            <div
              style={{
                width: '100%',
                height: 4,
                borderRadius: 9999,
                background: 'rgba(255, 255, 255, 0.08)',
                overflow: 'hidden',
                marginTop: 10,
              }}
            >
              <div
                style={{
                  width: `${validCount > 0 ? (openedCount / validCount) * 100 : 0}%`,
                  height: '100%',
                  background: '#22c55e',
                  borderRadius: 9999,
                  transition: 'width 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </div>
          </div>
        )}

        {/* Preview Card */}
        {validCount > 0 && (
          <div
            style={{
              background: '#191b22',
              borderRadius: 12,
              border: '1px solid rgba(255, 255, 255, 0.07)',
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>
              Preview
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {validItems.map((item, idx) => {
                const isOpeningNow = currentOpeningIndex === idx;
                const isOpened = item.status === 'opened';

                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: isOpeningNow
                        ? 'rgba(192, 132, 252, 0.12)'
                        : isOpened
                        ? 'rgba(34, 197, 94, 0.06)'
                        : 'rgba(255, 255, 255, 0.02)',
                      border: isOpeningNow
                        ? '1px solid rgba(192, 132, 252, 0.3)'
                        : isOpened
                        ? '1px solid rgba(34, 197, 94, 0.15)'
                        : '1px solid rgba(255, 255, 255, 0.05)',
                      gap: 8,
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {/* Index badge */}
                    <span
                      style={{
                        padding: '2px 7px',
                        borderRadius: 6,
                        background: 'rgba(255, 255, 255, 0.06)',
                        fontSize: 11,
                        fontWeight: 600,
                        color: '#94a3b8',
                        flexShrink: 0,
                      }}
                    >
                      {idx + 1}
                    </span>

                    {/* URL text */}
                    <span
                      title={item.normalized}
                      style={{
                        flex: 1,
                        fontSize: 12,
                        color: isOpened ? '#4ade80' : '#e2e8f0',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        fontFamily: "'SF Mono', Monaco, Menlo, 'Courier New', monospace",
                      }}
                    >
                      {item.normalized}
                    </span>

                    {/* Individual Open Link button */}
                    <button
                      onClick={() => handleOpenIndividualUrl(item.normalized)}
                      title="Open this URL in new tab"
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 4,
                        border: 'none',
                        background: 'transparent',
                        color: '#94a3b8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        flexShrink: 0,
                        transition: 'color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                    >
                      <ExternalLink size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
