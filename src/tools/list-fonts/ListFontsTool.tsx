import React, { useState, useEffect } from 'react';
import {
  Pin,
  X,
  RotateCcw,
  MousePointerClick,
  Copy,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { ListFontsIcon } from './ListFontsIcon';
import { FontUsage, FontsScanResult } from './types';
import { scanPageFonts } from './fontsEngine';
import { FontHighlightOverlay } from './FontHighlightOverlay';

interface ListFontsToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const ListFontsTool: React.FC<ListFontsToolProps> = ({
  onClose,
  isPinned = true,
  onTogglePin,
}) => {
  const [scanResult, setScanResult] = useState<FontsScanResult | null>(null);
  const [previewText, setPreviewText] = useState<string>('The quick brown fox jumps over the lazy dog');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isInspectMode, setIsInspectMode] = useState<boolean>(false);
  const [highlightedFont, setHighlightedFont] = useState<FontUsage | null>(null);
  const [copiedFamily, setCopiedFamily] = useState<string | null>(null);

  const handleScan = () => {
    setIsScanning(true);
    setHighlightedFont(null);
    try {
      const res = scanPageFonts();
      setScanResult(res);
    } catch (err) {
      console.error('[List Fonts] Scan error:', err);
    } finally {
      setTimeout(() => setIsScanning(false), 200);
    }
  };

  useEffect(() => {
    handleScan();
  }, []);

  const handleCopyCss = (font: FontUsage) => {
    navigator.clipboard.writeText(`font-family: ${font.family};`);
    setCopiedFamily(font.cleanFamily);
    setTimeout(() => setCopiedFamily(null), 1800);
  };

  const handleOpenFontInfo = (font: FontUsage) => {
    const query = encodeURIComponent(font.cleanFamily);
    window.open(`https://fonts.google.com/?query=${query}`, '_blank', 'noopener,noreferrer');
  };

  const handleToggleHighlight = (font: FontUsage) => {
    if (highlightedFont?.cleanFamily === font.cleanFamily) {
      setHighlightedFont(null);
    } else {
      setHighlightedFont(font);
    }
  };

  const handleSelectInspected = (cleanFamily: string) => {
    setIsInspectMode(false);
    const match = scanResult?.fonts.find((f) => f.cleanFamily.toLowerCase() === cleanFamily.toLowerCase());
    if (match) {
      setHighlightedFont(match);
    }
  };

  return (
    <>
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
                background: 'rgba(56, 189, 248, 0.12)',
                border: '1px solid rgba(56, 189, 248, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8',
              }}
            >
              <ListFontsIcon size={16} color="#38bdf8" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em', color: '#fff' }}>
                List Fonts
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

        {/* 2. Top Stats & Actions Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 16px 12px 16px',
            flexShrink: 0,
          }}
        >
          {/* Numbers: Fonts count + Text elements count */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em', lineHeight: 1 }}>
                {scanResult ? scanResult.totalFonts : '—'}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500, marginTop: 4 }}>
                Fonts
              </div>
            </div>

            <div>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em', lineHeight: 1 }}>
                {scanResult ? scanResult.totalTextElements : '—'}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500, marginTop: 4 }}>
                Text elements
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Inspecting Button */}
            <button
              onClick={() => setIsInspectMode((prev) => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 9999,
                border: isInspectMode ? '1px solid #38bdf8' : '1px solid #ffffff',
                background: isInspectMode ? '#38bdf8' : '#ffffff',
                color: isInspectMode ? '#ffffff' : '#0f172a',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
                transition: 'all 0.15s ease',
              }}
            >
              <MousePointerClick size={14} color={isInspectMode ? '#ffffff' : '#0f172a'} />
              <span>{isInspectMode ? 'Active' : 'Inspecting'}</span>
            </button>

            {/* Refresh Button */}
            <button
              onClick={handleScan}
              title="Rescan page fonts"
              disabled={isScanning}
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#cbd5e1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isScanning ? 'wait' : 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.color = '#cbd5e1';
              }}
            >
              <RotateCcw size={14} style={{ transform: isScanning ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s ease' }} />
            </button>
          </div>
        </div>

        {/* 3. Editable Preview Input Box */}
        <div style={{ padding: '0 16px 12px 16px', flexShrink: 0 }}>
          <input
            type="text"
            value={previewText}
            onChange={(e) => setPreviewText(e.target.value)}
            placeholder="Type custom preview text..."
            style={{
              width: '100%',
              boxSizing: 'border-box',
              background: '#1c1f26',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: 12.5,
              color: '#f8fafc',
              outline: 'none',
              transition: 'border-color 0.15s ease',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.5)')}
            onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)')}
          />
        </div>

        {/* 4. Font Cards List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '0 16px 16px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {scanResult && scanResult.fonts.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '40px 16px',
                color: '#64748b',
                fontSize: 13,
                textAlign: 'center',
                gap: 8,
              }}
            >
              <Sparkles size={24} style={{ opacity: 0.5 }} />
              <span>No rendered fonts detected on this page</span>
            </div>
          ) : (
            scanResult?.fonts.map((font) => {
              const isHighlighted = highlightedFont?.cleanFamily === font.cleanFamily;
              const isCopied = copiedFamily === font.cleanFamily;

              return (
                <div
                  key={font.cleanFamily}
                  style={{
                    background: '#191b22',
                    borderRadius: 12,
                    border: isHighlighted
                      ? '1px solid rgba(56, 189, 248, 0.5)'
                      : '1px solid rgba(255, 255, 255, 0.07)',
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    boxShadow: isHighlighted ? '0 0 16px rgba(56, 189, 248, 0.15)' : 'none',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  {/* Card Header: Family Name + Elements Count */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.01em' }}>
                      {font.cleanFamily}
                    </div>
                    <div style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>
                      {font.elementCount} elements
                    </div>
                  </div>

                  {/* Live Rendered Preview Sentence */}
                  <div
                    style={{
                      fontFamily: font.family,
                      fontSize: 17,
                      color: '#f8fafc',
                      lineHeight: 1.35,
                      wordBreak: 'break-word',
                      minHeight: 24,
                    }}
                  >
                    {previewText || 'The quick brown fox jumps over the lazy dog'}
                  </div>

                  {/* Bottom Row: Size Pills, Weight Pills & Action Buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    {/* Sizes and Weights */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      {/* Font Sizes (up to 4, then +X) */}
                      {font.sizes.slice(0, 4).map((s) => (
                        <span
                          key={s}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            fontSize: 11,
                            color: '#cbd5e1',
                            fontWeight: 500,
                          }}
                        >
                          {s}px
                        </span>
                      ))}
                      {font.sizes.length > 4 && (
                        <span
                          style={{
                            padding: '3px 6px',
                            borderRadius: 6,
                            background: 'rgba(255, 255, 255, 0.04)',
                            fontSize: 10.5,
                            color: '#94a3b8',
                          }}
                        >
                          +{font.sizes.length - 4}
                        </span>
                      )}

                      {/* Font Weights (in blue) */}
                      {font.weights.map((w) => (
                        <span
                          key={w}
                          style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            background: 'rgba(37, 99, 235, 0.16)',
                            border: '1px solid rgba(59, 130, 246, 0.3)',
                            fontSize: 11,
                            color: '#60a5fa',
                            fontWeight: 600,
                          }}
                        >
                          {w}
                        </span>
                      ))}
                    </div>

                    {/* Action Buttons: Highlight, Copy CSS, Google Fonts Link */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {/* Highlight Elements Eye */}
                      <button
                        onClick={() => handleToggleHighlight(font)}
                        title={isHighlighted ? 'Clear highlight' : `Highlight ${font.elementCount} elements on page`}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          border: isHighlighted
                            ? '1px solid rgba(56, 189, 248, 0.5)'
                            : '1px solid rgba(255, 255, 255, 0.1)',
                          background: isHighlighted ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255, 255, 255, 0.04)',
                          color: isHighlighted ? '#38bdf8' : '#cbd5e1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isHighlighted ? <EyeOff size={13} /> : <Eye size={13} />}
                      </button>

                      {/* Copy font-family */}
                      <button
                        onClick={() => handleCopyCss(font)}
                        title="Copy font-family CSS declaration"
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          background: 'rgba(255, 255, 255, 0.04)',
                          color: isCopied ? '#22c55e' : '#cbd5e1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isCopied ? <Check size={13} /> : <Copy size={13} />}
                      </button>

                      {/* External Link */}
                      <button
                        onClick={() => handleOpenFontInfo(font)}
                        title={`Search "${font.cleanFamily}" on Google Fonts`}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          background: 'rgba(255, 255, 255, 0.04)',
                          color: '#cbd5e1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <ExternalLink size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 5. Highlight & Inspector Overlay */}
      <FontHighlightOverlay
        highlightedFont={highlightedFont}
        onClearHighlight={() => setHighlightedFont(null)}
        isInspectMode={isInspectMode}
        onSelectInspectedFont={handleSelectInspected}
        onExitInspectMode={() => setIsInspectMode(false)}
      />
    </>
  );
};
