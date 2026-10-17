import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Pin,
  PinOff,
  Copy,
  Check,
  RotateCcw,
  Square,
  Sparkles,
} from 'lucide-react';
import { PatternBackgroundIcon } from './PatternBackgroundIcon';
import {
  PatternConfig,
  PatternPreset,
  PatternType,
} from './types';
import {
  DEFAULT_PATTERN_CONFIG,
  PATTERN_PRESETS,
  getRandomPatternConfig,
} from './presets';
import {
  generatePatternCss,
  formatCssBlock,
  applyPatternToPage,
  removePatternFromPage,
  isPatternAppliedToPage,
} from './patternEngine';

interface PatternBackgroundToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

const PATTERN_OPTIONS: { id: PatternType; label: string }[] = [
  { id: 'dots', label: 'Dots' },
  { id: 'grid', label: 'Grid' },
  { id: 'lines', label: 'Lines' },
  { id: 'diagonal', label: 'Diagonal' },
  { id: 'checker', label: 'Checker' },
  { id: 'crosshatch', label: 'Crosshatch' },
  { id: 'plus', label: 'Plus' },
  { id: 'polka', label: 'Polka' },
];

export const PatternBackgroundTool: React.FC<PatternBackgroundToolProps> = ({
  onClose,
  isPinned,
  onTogglePin,
}) => {
  const [config, setConfig] = useState<PatternConfig>(DEFAULT_PATTERN_CONFIG);
  const [isAppliedToPage, setIsAppliedToPage] = useState<boolean>(() => isPatternAppliedToPage());
  const [copied, setCopied] = useState<boolean>(false);

  const patternColorInputRef = useRef<HTMLInputElement>(null);
  const bgColorInputRef = useRef<HTMLInputElement>(null);

  // Compute live CSS properties for preview
  const liveCss = useMemo(() => generatePatternCss(config), [config]);
  const formattedCssString = useMemo(() => formatCssBlock(config), [config]);

  // Keep page updated if applied
  useEffect(() => {
    if (isAppliedToPage) {
      applyPatternToPage(config);
    }
  }, [config, isAppliedToPage]);

  // Clean up if component unmounts and user didn't keep it applied (or keep page applied)
  useEffect(() => {
    return () => {
      // Optional: keep on page or clean up
    };
  }, []);

  const handleToggleApplyPage = () => {
    if (isAppliedToPage) {
      removePatternFromPage();
      setIsAppliedToPage(false);
    } else {
      applyPatternToPage(config);
      setIsAppliedToPage(true);
    }
  };

  const handleReset = () => {
    removePatternFromPage();
    setIsAppliedToPage(false);
    setConfig(DEFAULT_PATTERN_CONFIG);
  };

  const handleRandom = () => {
    const randomCfg = getRandomPatternConfig();
    setConfig(randomCfg);
  };

  const handleCopyCss = async () => {
    try {
      await navigator.clipboard.writeText(formattedCssString);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy
      const ta = document.createElement('textarea');
      ta.value = formattedCssString;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSelectPreset = (preset: PatternPreset) => {
    setConfig({ ...preset.config });
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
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
          padding: '14px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          flexShrink: 0,
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <PatternBackgroundIcon size={18} color="#00f0ff" strokeWidth={2.2} />
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#f1f5f9',
              letterSpacing: '-0.01em',
            }}
          >
            Pattern Background
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin tool' : 'Pin tool'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: isPinned ? 'rgba(0, 240, 255, 0.15)' : 'transparent',
                border: 'none',
                color: isPinned ? '#00f0ff' : '#94a3b8',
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
            title="Close"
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

      {/* 2. Scrollable Body Content */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {/* 2.1 Live Pattern Preview Box */}
        <div
          style={{
            height: 106,
            borderRadius: 12,
            backgroundColor: liveCss.backgroundColor,
            backgroundImage: liveCss.backgroundImage,
            backgroundSize: liveCss.backgroundSize,
            backgroundPosition: liveCss.backgroundPosition,
            border: '1px solid rgba(255, 255, 255, 0.12)',
            boxShadow: 'inset 0 2px 8px rgba(0, 0, 0, 0.4), 0 4px 12px rgba(0, 0, 0, 0.25)',
            position: 'relative',
            overflow: 'hidden',
            transition: 'background-color 0.2s ease',
          }}
        />

        {/* 2.2 Pattern Type Selector Pills (Dots, Grid, Lines, Diagonal, Checker, Crosshatch, Plus, Polka) */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
          }}
        >
          {PATTERN_OPTIONS.map((item) => {
            const isSelected = config.pattern === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setConfig((prev) => ({ ...prev, pattern: item.id }))}
                style={{
                  padding: '6px 14px',
                  borderRadius: 18,
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  border: isSelected
                    ? '1px solid rgba(255, 255, 255, 0.24)'
                    : '1px solid rgba(255, 255, 255, 0.05)',
                  background: isSelected ? '#2a2b30' : '#1c1d22',
                  color: isSelected ? '#ffffff' : '#94a3b8',
                  boxShadow: isSelected ? '0 2px 6px rgba(0,0,0,0.3)' : 'none',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.color = '#e2e8f0';
                    e.currentTarget.style.background = '#23242a';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.background = '#1c1d22';
                  }
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* 2.3 Color Pickers (Pattern & Background side by side) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {/* Pattern Color */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 500, color: '#94a3b8' }}>Pattern</span>
            <div
              onClick={() => patternColorInputRef.current?.click()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 10,
                background: '#1b1c20',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                cursor: 'pointer',
                transition: 'border-color 0.15s ease',
              }}
            >
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  backgroundColor: config.patternColor,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  flexShrink: 0,
                }}
              />
              <input
                ref={patternColorInputRef}
                type="color"
                value={config.patternColor}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, patternColor: e.target.value }))
                }
                style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
              />
              <span style={{ fontSize: 12, fontFamily: 'monospace', color: '#f1f5f9' }}>
                {config.patternColor}
              </span>
            </div>
          </div>

          {/* Background Color */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 500, color: '#94a3b8' }}>Background</span>
            <div
              onClick={() => bgColorInputRef.current?.click()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                borderRadius: 10,
                background: '#1b1c20',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                cursor: 'pointer',
                transition: 'border-color 0.15s ease',
              }}
            >
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  backgroundColor: config.backgroundColor,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  flexShrink: 0,
                }}
              />
              <input
                ref={bgColorInputRef}
                type="color"
                value={config.backgroundColor}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, backgroundColor: e.target.value }))
                }
                style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
              />
              <span style={{ fontSize: 12, fontFamily: 'monospace', color: '#f1f5f9' }}>
                {config.backgroundColor}
              </span>
            </div>
          </div>
        </div>

        {/* 2.4 Sliders: Size, Spacing, Opacity */}
        <div
          style={{
            background: '#18191d',
            borderRadius: 12,
            padding: '14px 16px',
            border: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* Size */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 6,
                fontSize: 12,
              }}
            >
              <span style={{ color: '#94a3b8', fontWeight: 500 }}>Size</span>
              <span style={{ color: '#f1f5f9', fontFamily: 'monospace', fontSize: 12 }}>
                {config.size}px
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="24"
              step="1"
              value={config.size}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, size: parseInt(e.target.value, 10) }))
              }
              style={{
                width: '100%',
                height: 4,
                borderRadius: 2,
                appearance: 'none',
                background: '#2d3039',
                outline: 'none',
                cursor: 'pointer',
                accentColor: '#ffffff',
              }}
            />
          </div>

          {/* Spacing */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 6,
                fontSize: 12,
              }}
            >
              <span style={{ color: '#94a3b8', fontWeight: 500 }}>Spacing</span>
              <span style={{ color: '#f1f5f9', fontFamily: 'monospace', fontSize: 12 }}>
                {config.spacing}px
              </span>
            </div>
            <input
              type="range"
              min="6"
              max="70"
              step="1"
              value={config.spacing}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, spacing: parseInt(e.target.value, 10) }))
              }
              style={{
                width: '100%',
                height: 4,
                borderRadius: 2,
                appearance: 'none',
                background: '#2d3039',
                outline: 'none',
                cursor: 'pointer',
                accentColor: '#ffffff',
              }}
            />
          </div>

          {/* Opacity */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 6,
                fontSize: 12,
              }}
            >
              <span style={{ color: '#94a3b8', fontWeight: 500 }}>Opacity</span>
              <span style={{ color: '#f1f5f9', fontFamily: 'monospace', fontSize: 12 }}>
                {config.opacity.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0.05"
              max="1"
              step="0.01"
              value={config.opacity}
              onChange={(e) =>
                setConfig((prev) => ({ ...prev, opacity: parseFloat(e.target.value) }))
              }
              style={{
                width: '100%',
                height: 4,
                borderRadius: 2,
                appearance: 'none',
                background: '#2d3039',
                outline: 'none',
                cursor: 'pointer',
                accentColor: '#ffffff',
              }}
            />
          </div>
        </div>

        {/* 2.5 Presets Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: '#f1f5f9' }}>Presets</span>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
            }}
          >
            {PATTERN_PRESETS.map((preset) => {
              const presetCss = generatePatternCss(preset.config);
              return (
                <div
                  key={preset.id}
                  onClick={() => handleSelectPreset(preset)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  <div
                    style={{
                      height: 44,
                      borderRadius: 8,
                      backgroundColor: presetCss.backgroundColor,
                      backgroundImage: presetCss.backgroundImage,
                      backgroundSize: presetCss.backgroundSize,
                      backgroundPosition: presetCss.backgroundPosition,
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      boxShadow: '0 2px 5px rgba(0,0,0,0.25)',
                      transition: 'transform 0.15s ease, border-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.35)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
                    }}
                  />
                  <span
                    style={{
                      fontSize: 11,
                      color: '#94a3b8',
                      fontWeight: 500,
                      textAlign: 'left',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {preset.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2.6 Control Buttons: Random, Reset, Apply to page */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            paddingTop: 4,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Random */}
            <button
              onClick={handleRandom}
              title="Generate random pattern"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 12px',
                borderRadius: 20,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#e2e8f0',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
              }}
            >
              <Square size={12} strokeWidth={2.2} />
              <span>Random</span>
            </button>

            {/* Reset */}
            <button
              onClick={handleReset}
              title="Reset pattern"
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
              }}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          {/* Apply to page */}
          <button
            onClick={handleToggleApplyPage}
            style={{
              padding: '8px 18px',
              borderRadius: 20,
              background: isAppliedToPage ? '#00f0ff' : '#ffffff',
              border: 'none',
              color: '#000000',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.9';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1';
            }}
          >
            {isAppliedToPage ? 'Remove from page' : 'Apply to page'}
          </button>
        </div>

        {/* 2.7 CSS Code Block */}
        <div
          style={{
            background: '#0c0d10',
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.08)',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700, color: '#f1f5f9' }}>CSS</span>

            <button
              onClick={handleCopyCss}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: 'transparent',
                border: 'none',
                color: copied ? '#10b981' : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                padding: '3px 8px',
                borderRadius: 6,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!copied) e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                if (!copied) e.currentTarget.style.color = '#94a3b8';
              }}
            >
              {copied ? <Check size={12} color="#10b981" /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* Monospace Code */}
          <pre
            style={{
              margin: 0,
              padding: '12px 14px',
              fontSize: 11,
              lineHeight: 1.6,
              fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, Monaco, Consolas, monospace",
              color: '#cbd5e1',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
              userSelect: 'text',
              maxHeight: 180,
              overflowY: 'auto',
            }}
          >
            {formattedCssString}
          </pre>
        </div>
      </div>
    </div>
  );
};
