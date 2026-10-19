import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Pin,
  X,
  Copy,
  Check,
  AlertCircle,
  Clipboard,
  ShieldAlert,
  Clock,
  Code2,
  FileCheck2,
} from 'lucide-react';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { EncoderDecoderIcon } from './EncoderDecoderIcon';
import { EncoderFormat, EncoderMode } from './types';
import { FORMATS, processEncoderDecoder } from './encoderDecoderEngine';

interface EncoderDecoderToolProps {
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

// Inline Swap Icon matching Screenshot 2
const SwapHorizontalIcon = ({ size = 14 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M8 3 4 7l4 4" />
    <path d="M4 7h16" />
    <path d="m16 21 4-4-4-4" />
    <path d="M20 17H4" />
  </svg>
);

// Inline Sweep / Broom Icon matching Screenshot 2 "Clear"
const SweepBroomIcon = ({ size = 13 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 4l6 6L8 22H2v-6L14 4z" />
    <path d="M12 6l6 6" />
  </svg>
);

export const EncoderDecoderTool: React.FC<EncoderDecoderToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<EncoderFormat>('base64');
  const [mode, setMode] = useState<EncoderMode>('encode');
  const [input, setInput] = useState<string>('');
  const [output, setOutput] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [jwtMetadata, setJwtMetadata] = useState<{
    jwtHeader?: any;
    jwtPayload?: any;
    jwtExpired?: boolean;
    jwtExpFormatted?: string;
  } | null>(null);

  const [copyFeedback, setCopyFeedback] = useState<boolean>(false);
  const [pasteFeedback, setPasteFeedback] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const currentFormatMeta = useMemo(() => {
    return FORMATS.find((f) => f.id === selectedFormat) || FORMATS[0];
  }, [selectedFormat]);

  // When format changes, handle mode adjustment (hashes don't support decode)
  const handleSelectFormat = (fmtId: EncoderFormat) => {
    setSelectedFormat(fmtId);
    const meta = FORMATS.find((f) => f.id === fmtId);
    if (meta && !meta.supportsDecode && mode === 'decode') {
      setMode('encode');
    }
  };

  // Perform encoding / decoding operation
  const runConversion = useCallback(
    async (text: string, fmt: EncoderFormat, m: EncoderMode) => {
      if (!text.trim()) {
        setOutput('');
        setError(null);
        setJwtMetadata(null);
        return;
      }

      setIsProcessing(true);
      try {
        const result = await processEncoderDecoder(text, fmt, m);
        if (result.error) {
          setError(result.error);
          setOutput('');
          setJwtMetadata(null);
        } else {
          setError(null);
          setOutput(result.output);
          if (fmt === 'jwt' && result.metadata) {
            setJwtMetadata({
              jwtHeader: result.metadata.jwtHeader,
              jwtPayload: result.metadata.jwtPayload,
              jwtExpired: result.metadata.jwtExpired,
              jwtExpFormatted: result.metadata.jwtExpFormatted,
            });
          } else {
            setJwtMetadata(null);
          }
        }
      } catch (err: any) {
        setError(err?.message || 'Processing failed.');
        setOutput('');
        setJwtMetadata(null);
      } finally {
        setIsProcessing(false);
      }
    },
    []
  );

  // Trigger conversion whenever input, format, or mode changes
  useEffect(() => {
    runConversion(input, selectedFormat, mode);
  }, [input, selectedFormat, mode, runConversion]);

  // Swap input and output
  const handleSwap = () => {
    if (!output || !currentFormatMeta.supportsDecode) return;
    const oldOutput = output;
    setInput(oldOutput);
    // Invert mode if supported
    const nextMode = mode === 'encode' ? 'decode' : 'encode';
    setMode(nextMode);
  };

  // Clear fields
  const handleClear = () => {
    setInput('');
    setOutput('');
    setError(null);
    setJwtMetadata(null);
    textareaRef.current?.focus();
  };

  // Copy to clipboard
  const handleCopy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } catch {
      // Fallback
      const el = document.createElement('textarea');
      el.value = output;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    }
  };

  // Paste from clipboard
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInput(text);
        setPasteFeedback(true);
        setTimeout(() => setPasteFeedback(false), 1500);
      }
    } catch (err) {
      console.warn('Clipboard read failed or permission denied:', err);
    }
  };

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPinned) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isPinned]);

  // Calculate byte length
  const inputBytes = useMemo(() => new TextEncoder().encode(input).length, [input]);
  const outputBytes = useMemo(() => new TextEncoder().encode(output).length, [output]);

  // Determine mode button labels
  const encodeLabel = currentFormatMeta.encodeLabel || 'Encode';
  const decodeLabel = currentFormatMeta.decodeLabel || 'Decode';

  const modalContent = (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        boxSizing: 'border-box',
        animation: 'auzaar-fade-in 0.16s ease-out',
      }}
      onClick={(e) => {
        if (!isPinned && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Modal Dialog Window Container matching Screenshot 2 */}
      <div
        style={{
          width: 'min(1080px, calc(100vw - 48px))',
          height: 'min(640px, calc(100vh - 64px))',
          background: '#18181b', // Dark zinc background matching Screenshot 2
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 14,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06)',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          boxSizing: 'border-box',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= 1. TOP HEADER BAR ================= */}
        <div
          style={{
            height: 46,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            flexShrink: 0,
            background: '#18181b',
          }}
        >
          {/* Left: Icon & Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 6,
                background: 'rgba(192, 132, 252, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <EncoderDecoderIcon size={16} stroke="#c084fc" />
            </div>
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 600,
                color: '#f4f4f5',
                letterSpacing: '-0.01em',
              }}
            >
              Encoder / Decoder
            </span>
          </div>

          {/* Right: Pin & Close Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin' : 'Pin'}
                style={{
                  background: isPinned ? 'rgba(192, 132, 252, 0.15)' : 'transparent',
                  border: isPinned ? '1px solid rgba(192, 132, 252, 0.35)' : 'none',
                  color: isPinned ? '#c084fc' : '#a1a1aa',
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
                <Pin size={13} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
              </button>
            )}

            <button
              onClick={onClose}
              title="Close (Esc)"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#a1a1aa',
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
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.color = '#fff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#a1a1aa';
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ================= 2. CONTROLS HEADER AREA ================= */}
        <div
          style={{
            padding: '12px 16px 10px 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
            background: '#18181b',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            flexShrink: 0,
          }}
        >
          {/* Format selection pills row matching Screenshot 2 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              overflowX: 'auto',
              scrollbarWidth: 'none',
              paddingBottom: 2,
            }}
          >
            {FORMATS.map((fmt) => {
              const isSelected = selectedFormat === fmt.id;
              return (
                <button
                  key={fmt.id}
                  onClick={() => handleSelectFormat(fmt.id)}
                  style={{
                    background: isSelected ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                    color: isSelected ? '#ffffff' : '#a1a1aa',
                    border: isSelected ? '1px solid rgba(255, 255, 255, 0.16)' : '1px solid transparent',
                    padding: '4px 12px',
                    borderRadius: 16,
                    fontSize: 12,
                    fontWeight: isSelected ? 600 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.07)';
                      e.currentTarget.style.color = '#e4e4e7';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                      e.currentTarget.style.color = '#a1a1aa';
                    }
                  }}
                >
                  {fmt.label}
                </button>
              );
            })}
          </div>

          {/* Sub-row: [ Encode | Decode ] segmented pill + Swap button on left, Clear + Copy on right */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            {/* Left: Mode toggle pill + Swap */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Segmented Pill Container */}
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 20,
                  padding: 2,
                  gap: 2,
                }}
              >
                {/* Encode / Hash / Format Button */}
                <button
                  onClick={() => setMode('encode')}
                  style={{
                    background: mode === 'encode' ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                    color: mode === 'encode' ? '#ffffff' : '#71717a',
                    border: 'none',
                    borderRadius: 16,
                    padding: '3px 12px',
                    fontSize: 11.5,
                    fontWeight: mode === 'encode' ? 600 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {encodeLabel}
                </button>

                {/* Decode / Minify Button */}
                <button
                  onClick={() => {
                    if (currentFormatMeta.supportsDecode) {
                      setMode('decode');
                    }
                  }}
                  disabled={!currentFormatMeta.supportsDecode}
                  title={!currentFormatMeta.supportsDecode ? 'One-way cryptographic hash cannot be reversed' : ''}
                  style={{
                    background: mode === 'decode' ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                    color: !currentFormatMeta.supportsDecode
                      ? '#52525b'
                      : mode === 'decode'
                      ? '#ffffff'
                      : '#71717a',
                    border: 'none',
                    borderRadius: 16,
                    padding: '3px 12px',
                    fontSize: 11.5,
                    fontWeight: mode === 'decode' ? 600 : 500,
                    cursor: currentFormatMeta.supportsDecode ? 'pointer' : 'not-allowed',
                    opacity: currentFormatMeta.supportsDecode ? 1 : 0.5,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {decodeLabel}
                </button>
              </div>

              {/* Swap Button (⇆) */}
              <button
                onClick={handleSwap}
                disabled={!output || !currentFormatMeta.supportsDecode}
                title={
                  !currentFormatMeta.supportsDecode
                    ? 'Swap disabled for one-way hash'
                    : 'Swap input and output'
                }
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: output && currentFormatMeta.supportsDecode ? '#a1a1aa' : '#52525b',
                  borderRadius: 16,
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: output && currentFormatMeta.supportsDecode ? 'pointer' : 'not-allowed',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (output && currentFormatMeta.supportsDecode) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.color = '#ffffff';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                  e.currentTarget.style.color =
                    output && currentFormatMeta.supportsDecode ? '#a1a1aa' : '#52525b';
                }}
              >
                <SwapHorizontalIcon size={13} />
              </button>
            </div>

            {/* Right: Clear & Copy Actions matching Screenshot 2 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Paste Button */}
              <button
                onClick={handlePaste}
                title="Paste from clipboard"
                style={{
                  background: pasteFeedback ? 'rgba(56, 189, 248, 0.12)' : 'rgba(255, 255, 255, 0.04)',
                  border: pasteFeedback ? '1px solid rgba(56, 189, 248, 0.3)' : '1px solid rgba(255, 255, 255, 0.08)',
                  color: pasteFeedback ? '#38bdf8' : '#a1a1aa',
                  borderRadius: 16,
                  padding: '4px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 11.5,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!pasteFeedback) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                    e.currentTarget.style.color = '#f4f4f5';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!pasteFeedback) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                    e.currentTarget.style.color = '#a1a1aa';
                  }
                }}
              >
                {pasteFeedback ? <Check size={12} /> : <Clipboard size={12} />}
                <span>{pasteFeedback ? 'Pasted!' : 'Paste'}</span>
              </button>

              {/* Clear Button */}
              <button
                onClick={handleClear}
                disabled={!input && !output}
                title="Clear input and output"
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: input || output ? '#a1a1aa' : '#52525b',
                  borderRadius: 16,
                  padding: '4px 11px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 11.5,
                  fontWeight: 500,
                  cursor: input || output ? 'pointer' : 'not-allowed',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (input || output) {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                    e.currentTarget.style.color = '#ef4444';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                  e.currentTarget.style.color = input || output ? '#a1a1aa' : '#52525b';
                }}
              >
                <SweepBroomIcon size={12} />
                <span>Clear</span>
              </button>

              {/* Copy Button */}
              <button
                onClick={handleCopy}
                disabled={!output}
                title="Copy output to clipboard"
                style={{
                  background: copyFeedback
                    ? 'rgba(34, 197, 94, 0.15)'
                    : 'rgba(255, 255, 255, 0.04)',
                  border: copyFeedback
                    ? '1px solid rgba(34, 197, 94, 0.4)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  color: copyFeedback ? '#4ade80' : output ? '#a1a1aa' : '#52525b',
                  borderRadius: 16,
                  padding: '4px 11px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: 11.5,
                  fontWeight: 500,
                  cursor: output ? 'pointer' : 'not-allowed',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (output && !copyFeedback) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                    e.currentTarget.style.color = '#ffffff';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!copyFeedback) {
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                    e.currentTarget.style.color = output ? '#a1a1aa' : '#52525b';
                  }
                }}
              >
                {copyFeedback ? <Check size={12} /> : <Copy size={12} />}
                <span>{copyFeedback ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ================= 3. SPLIT WORKSPACE CARDS ================= */}
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 12,
            padding: 14,
            overflow: 'hidden',
            background: '#141416',
          }}
        >
          {/* LEFT: INPUT CARD */}
          <div
            style={{
              background: '#1c1c1f',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 10,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Card Header */}
            <div
              style={{
                height: 36,
                padding: '0 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                background: 'rgba(255, 255, 255, 0.01)',
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: '#e4e4e7' }}>Input</span>
              <span style={{ fontSize: 11, color: '#71717a' }}>
                {input.length} chars · {inputBytes} B
              </span>
            </div>

            {/* Input Textarea matching Screenshot 2 */}
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Plain text"
              spellCheck={false}
              style={{
                flex: 1,
                width: '100%',
                background: 'transparent',
                border: 'none',
                outline: 'none',
                padding: '14px',
                color: '#f4f4f5',
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace",
                fontSize: 12.5,
                lineHeight: 1.6,
                resize: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* RIGHT: OUTPUT CARD */}
          <div
            style={{
              background: '#1c1c1f',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 10,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Card Header */}
            <div
              style={{
                height: 36,
                padding: '0 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                background: 'rgba(255, 255, 255, 0.01)',
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: '#e4e4e7' }}>Output</span>
              <span style={{ fontSize: 11, color: '#71717a' }}>
                {output ? `${output.length} chars · ${outputBytes} B` : ''}
              </span>
            </div>

            {/* Content area: Empty dash "—" matching Screenshot 2, or Error Alert, or Output */}
            <div
              style={{
                flex: 1,
                padding: '14px',
                overflowY: 'auto',
                boxSizing: 'border-box',
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace",
                fontSize: 12.5,
                lineHeight: 1.6,
              }}
            >
              {error ? (
                // Clean Error Banner
                <div
                  style={{
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.25)',
                    borderRadius: 8,
                    padding: 12,
                    color: '#fca5a5',
                    fontSize: 12,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                    fontFamily: "'Inter', sans-serif",
                  }}
                >
                  <AlertCircle size={16} style={{ color: '#ef4444', flexShrink: 0, marginTop: 1 }} />
                  <div>
                    <div style={{ fontWeight: 600, color: '#f87171', marginBottom: 2 }}>
                      Conversion Error
                    </div>
                    <div style={{ wordBreak: 'break-word', lineHeight: 1.4 }}>{error}</div>
                  </div>
                </div>
              ) : !input.trim() ? (
                // Em-dash empty state matching Screenshot 2
                <div
                  style={{
                    color: '#52525b',
                    fontSize: 14,
                    userSelect: 'none',
                  }}
                >
                  —
                </div>
              ) : selectedFormat === 'jwt' && jwtMetadata ? (
                // JWT Inspection View with Disclaimer
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {/* Security Disclaimer Banner */}
                  <div
                    style={{
                      background: 'rgba(234, 179, 8, 0.08)',
                      border: '1px solid rgba(234, 179, 8, 0.25)',
                      borderRadius: 6,
                      padding: '8px 10px',
                      color: '#fde047',
                      fontSize: 11,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontFamily: "'Inter', sans-serif",
                    }}
                  >
                    <ShieldAlert size={14} style={{ color: '#eab308', flexShrink: 0 }} />
                    <span>
                      Decoding does not verify token signature or validate authenticity.
                    </span>
                  </div>

                  {/* Token Status Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: 4,
                        fontWeight: 600,
                        background: jwtMetadata.jwtExpired
                          ? 'rgba(239, 68, 68, 0.15)'
                          : 'rgba(34, 197, 94, 0.15)',
                        color: jwtMetadata.jwtExpired ? '#ef4444' : '#4ade80',
                      }}
                    >
                      {jwtMetadata.jwtExpired ? 'Expired' : 'Valid / Not Expired'}
                    </span>
                    {jwtMetadata.jwtExpFormatted && (
                      <span style={{ color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={11} /> Exp: {jwtMetadata.jwtExpFormatted}
                      </span>
                    )}
                  </div>

                  {/* Decoded Content */}
                  <pre
                    style={{
                      margin: 0,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      color: '#e4e4e7',
                      fontSize: 12,
                    }}
                  >
                    {output}
                  </pre>
                </div>
              ) : (
                // Standard Output View
                <pre
                  style={{
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                    color: '#e4e4e7',
                    userSelect: 'text',
                  }}
                >
                  {output}
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, getShadowRootMount());
};
