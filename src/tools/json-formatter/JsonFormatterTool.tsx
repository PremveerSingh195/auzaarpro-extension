import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  SquareCode,
  Wand2,
  Pin,
  X,
  RotateCcw,
  Copy,
  Check,
  AlertCircle,
  Wrench,
  Sparkles,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { IndentType, ViewMode } from './types';
import {
  SAMPLE_JSON,
  formatJsonString,
  fixCommonJsonErrors,
  calculateJsonStats,
  formatByteSize,
} from './jsonHelper';
import { JsonTreeView } from './JsonTreeView';
import { JsonTextView } from './JsonTextView';

interface JsonFormatterToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  isFullScreen?: boolean;
  onToggleFullScreen?: () => void;
}

export const JsonFormatterTool: React.FC<JsonFormatterToolProps> = ({
  onClose,
  onSwitchTool,
  isPinned = false,
  onTogglePin,
  isFullScreen = false,
  onToggleFullScreen,
}) => {
  // Input raw state
  const [inputJson, setInputJson] = useState<string>('');
  const [indent, setIndent] = useState<IndentType>('2sp');
  const [sortKeys, setSortKeys] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<ViewMode>('tree');
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Synchronized scroll refs
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  // Compute formatted JSON, parsed object, and error
  const { formatted, parsed, error } = useMemo(() => {
    return formatJsonString(inputJson, indent, sortKeys);
  }, [inputJson, indent, sortKeys]);

  // Compute stats
  const stats = useMemo(() => {
    return calculateJsonStats(formatted, parsed);
  }, [formatted, parsed]);

  // Toast feedback helper
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  // Sync scroll between textarea and line gutter
  const handleTextareaScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  // Input line numbers
  const inputLineCount = useMemo(() => {
    if (!inputJson) return 1;
    return inputJson.split('\n').length;
  }, [inputJson]);

  // Quick Action: Paste from clipboard
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInputJson(text);
        showToast('Pasted from clipboard');
      }
    } catch {
      showToast('Clipboard access denied');
    }
  };

  // Quick Action: Clear
  const handleClear = () => {
    setInputJson('');
    showToast('Cleared');
  };

  // Quick Action: Copy formatted output
  const handleCopy = () => {
    if (!formatted) {
      showToast('Nothing to copy');
      return;
    }
    navigator.clipboard.writeText(formatted).then(() => {
      setCopied(true);
      showToast('Formatted JSON copied!');
      setTimeout(() => setCopied(false), 1500);
    });
  };

  // Quick Action: Load Sample
  const handleLoadSample = () => {
    setInputJson(SAMPLE_JSON);
    showToast('Loaded sample JSON');
  };

  // Quick Action: Auto-fix common errors
  const handleAutoFix = () => {
    const fixed = fixCommonJsonErrors(inputJson);
    setInputJson(fixed);
    showToast('Auto-fixed quotes, trailing commas & unquoted keys');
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
        title="Click and drag to reposition • Double-click to reset or toggle full display"
        onDoubleClick={onToggleFullScreen}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#141518',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        {/* Title and Icon */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              background: 'rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#38bdf8',
            }}
          >
            <SquareCode size={16} strokeWidth={2} />
          </div>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: '#f8fafc' }}>
            JSON Formatter
          </span>

          {/* Validation Status Dot */}
          <span
            title={
              !inputJson.trim()
                ? 'Ready'
                : error
                ? `Syntax error at line ${error.line || '?'}`
                : 'Valid JSON'
            }
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: !inputJson.trim()
                ? '#64748b'
                : error
                ? '#ef4444'
                : '#10b981',
              boxShadow: !inputJson.trim()
                ? 'none'
                : error
                ? '0 0 8px rgba(239, 68, 68, 0.6)'
                : '0 0 8px rgba(16, 185, 129, 0.6)',
              transition: 'background 0.2s ease',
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

          {onToggleFullScreen && (
            <button
              onClick={onToggleFullScreen}
              title={isFullScreen ? 'Exit full screen' : 'Full display'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: isFullScreen ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                border: 'none',
                color: isFullScreen ? '#38bdf8' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              {isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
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

      {/* 2. SUBHEADER / CONTROLS BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        {/* Left: INDENT and Sort Keys */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#64748b',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            INDENT
          </span>

          {/* Segmented Indent Options */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(0, 0, 0, 0.3)',
              padding: 2,
              borderRadius: 6,
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            {(['2sp', '4sp', 'minify'] as IndentType[]).map((opt) => {
              const isActive = indent === opt;
              const label = opt === '2sp' ? '2 sp' : opt === '4sp' ? '4 sp' : 'Minify';
              return (
                <button
                  key={opt}
                  onClick={() => setIndent(opt)}
                  style={{
                    padding: '3px 10px',
                    fontSize: 11.5,
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? '#ffffff' : '#94a3b8',
                    background: isActive ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Checkbox: Sort Keys */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              color: sortKeys ? '#f8fafc' : '#94a3b8',
              cursor: 'pointer',
              userSelect: 'none',
            }}
          >
            <input
              type="checkbox"
              checked={sortKeys}
              onChange={(e) => setSortKeys(e.target.checked)}
              style={{
                width: 13,
                height: 13,
                accentColor: '#38bdf8',
                cursor: 'pointer',
              }}
            />
            Sort keys
          </label>
        </div>

        {/* Right: Paste, Clear, Copy Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            onClick={handlePaste}
            style={{
              padding: '4px 12px',
              fontSize: 11.5,
              fontWeight: 500,
              color: '#e2e8f0',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 6,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            Paste
          </button>

          <button
            onClick={handleClear}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 12px',
              fontSize: 11.5,
              fontWeight: 500,
              color: '#e2e8f0',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 6,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <RotateCcw size={11} />
            Clear
          </button>

          <button
            onClick={handleCopy}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 13px',
              fontSize: 11.5,
              fontWeight: 600,
              color: '#ffffff',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              borderRadius: 6,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            {copied ? <Check size={11} color="#10b981" /> : <Copy size={11} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {/* 3. SPLIT WORKSPACE (INPUT & OUTPUT) */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          minHeight: 0,
          width: '100%',
        }}
      >
        {/* ================= LEFT PANE: INPUT ================= */}
        <div
          style={{
            flex: 1,
            width: '50%',
            display: 'flex',
            flexDirection: 'column',
            borderRight: '1px solid rgba(255, 255, 255, 0.08)',
            background: '#101114',
            minHeight: 0,
          }}
        >
          {/* Input Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 14px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
              background: '#121316',
            }}
          >
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                color: '#64748b',
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              INPUT
            </span>

            <button
              onClick={handleLoadSample}
              style={{
                fontSize: 11.5,
                color: '#94a3b8',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '2px 6px',
                borderRadius: 4,
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#38bdf8')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
            >
              Load sample
            </button>
          </div>

          {/* Editor Area with Line Numbers */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              minHeight: 0,
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {/* Gutter */}
            <div
              ref={gutterRef}
              style={{
                width: 36,
                padding: '12px 6px',
                textAlign: 'right',
                userSelect: 'none',
                color: '#475569',
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Menlo', monospace",
                fontSize: 12.5,
                lineHeight: '20px',
                borderRight: '1px solid rgba(255, 255, 255, 0.06)',
                background: 'rgba(0, 0, 0, 0.2)',
                overflow: 'hidden',
                boxSizing: 'border-box',
              }}
            >
              {Array.from({ length: inputLineCount }).map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            {/* Raw Textarea */}
            <textarea
              ref={textareaRef}
              value={inputJson}
              onChange={(e) => setInputJson(e.target.value)}
              onScroll={handleTextareaScroll}
              placeholder='Paste JSON here – { "hello": "world" }'
              spellCheck={false}
              style={{
                flex: 1,
                height: '100%',
                padding: '12px 14px',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                resize: 'none',
                color: '#f8fafc',
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Menlo', monospace",
                fontSize: 12.5,
                lineHeight: '20px',
                whiteSpace: 'pre',
                overflowWrap: 'normal',
                overflowX: 'auto',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Syntax Error Banner (if any) */}
          {error && inputJson.trim() && (
            <div
              style={{
                padding: '8px 12px',
                background: 'rgba(239, 68, 68, 0.1)',
                borderTop: '1px solid rgba(239, 68, 68, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 11.5,
                color: '#fca5a5',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
                <AlertCircle size={13} color="#ef4444" style={{ flexShrink: 0 }} />
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                  title={error.message}
                >
                  {error.line
                    ? `Syntax error at line ${error.line}, col ${error.column || 1}`
                    : error.message}
                </span>
              </div>

              <button
                onClick={handleAutoFix}
                title="Auto-replace single quotes, trailing commas and fix keys"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 8px',
                  background: 'rgba(239, 68, 68, 0.2)',
                  border: '1px solid rgba(239, 68, 68, 0.4)',
                  borderRadius: 4,
                  color: '#ffffff',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <Wrench size={10} />
                Fix Syntax
              </button>
            </div>
          )}
        </div>

        {/* ================= RIGHT PANE: OUTPUT ================= */}
        <div
          style={{
            flex: 1,
            width: '50%',
            display: 'flex',
            flexDirection: 'column',
            background: '#121316',
            minHeight: 0,
          }}
        >
          {/* Output Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 14px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
              background: '#141518',
              height: 38,
              boxSizing: 'border-box',
            }}
          >
            {/* View Mode Pill: [ Tree | Text ] */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: 'rgba(0, 0, 0, 0.4)',
                padding: 2,
                borderRadius: 6,
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <button
                onClick={() => setViewMode('tree')}
                style={{
                  padding: '3px 12px',
                  fontSize: 11.5,
                  fontWeight: viewMode === 'tree' ? 600 : 400,
                  color: viewMode === 'tree' ? '#09090b' : '#94a3b8',
                  background: viewMode === 'tree' ? '#ffffff' : 'transparent',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Tree
              </button>
              <button
                onClick={() => setViewMode('text')}
                style={{
                  padding: '3px 12px',
                  fontSize: 11.5,
                  fontWeight: viewMode === 'text' ? 600 : 400,
                  color: viewMode === 'text' ? '#09090b' : '#94a3b8',
                  background: viewMode === 'text' ? '#ffffff' : 'transparent',
                  border: 'none',
                  borderRadius: 4,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Text
              </button>
            </div>

            {/* Right Badge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#818cf8',
                  background: 'rgba(129, 140, 248, 0.1)',
                  padding: '2px 8px',
                  borderRadius: 12,
                  border: '1px solid rgba(129, 140, 248, 0.2)',
                }}
              >
                <Sparkles size={11} />
                Auzaar Pro
              </div>
            </div>
          </div>

          {/* Output Content */}
          <div
            style={{
              flex: 1,
              minHeight: 0,
              overflow: 'hidden',
              background: '#121316',
            }}
          >
            {viewMode === 'tree' ? (
              <JsonTreeView data={parsed} />
            ) : (
              <JsonTextView jsonString={formatted} />
            )}
          </div>
        </div>
      </div>

      {/* 4. FOOTER BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 16px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#141518',
          fontSize: 11,
          color: '#64748b',
          userSelect: 'none',
        }}
      >
        {/* Left: Esc close, Cmd+K switch tool */}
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

        {/* Right: Live stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {stats.valid ? (
            <>
              <span>{stats.linesCount} lines</span>
              <span>•</span>
              <span>{stats.keysCount} keys</span>
              <span>•</span>
              <span>{formatByteSize(stats.bytesCount)}</span>
            </>
          ) : (
            <span>Ready for JSON</span>
          )}
        </div>
      </div>

      {/* Floating Toast Message */}
      {toastMsg && (
        <div
          style={{
            position: 'absolute',
            bottom: 48,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(15, 23, 42, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
            color: '#f8fafc',
            padding: '6px 14px',
            borderRadius: 8,
            fontSize: 12,
            fontWeight: 500,
            pointerEvents: 'none',
            zIndex: 100,
            animation: 'auzaar-slide-in 0.15s ease',
          }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};
