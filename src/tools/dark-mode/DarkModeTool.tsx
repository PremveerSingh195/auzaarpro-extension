import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Pin,
  PinOff,
  Sun,
  Moon,
  RotateCcw,
  Image as ImageIcon,
  RotateCw,
  ExternalLink,
} from 'lucide-react';
import { DarkModeIcon } from './DarkModeIcon';
import { DarkModeConfig, DEFAULT_DARK_MODE_CONFIG } from './types';
import {
  applyDarkMode,
  removeDarkMode,
  isDarkModeActive,
  getDomainKey,
  loadDomainConfig,
  saveDomainConfig,
} from './darkModeEngine';

interface DarkModeToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const DarkModeTool: React.FC<DarkModeToolProps> = ({
  onClose,
  isPinned,
  onTogglePin,
}) => {
  const currentDomain = useMemo(() => getDomainKey(), []);

  // Initialize state from domain settings or defaults
  const [config, setConfig] = useState<DarkModeConfig>(() => {
    const loaded = loadDomainConfig(currentDomain);
    // Sync with actual DOM state if currently active
    return {
      ...loaded,
      enabled: isDarkModeActive() || loaded.enabled,
    };
  });

  // Apply or remove dark mode in real-time when config changes
  useEffect(() => {
    if (config.enabled) {
      applyDarkMode(config);
    } else {
      removeDarkMode();
    }

    // Persist per-domain settings
    if (config.autoApply) {
      saveDomainConfig(currentDomain, config);
    }
  }, [config, currentDomain]);

  const handleToggleMain = () => {
    setConfig((prev) => {
      const nextEnabled = !prev.enabled;
      const updated = { ...prev, enabled: nextEnabled };
      saveDomainConfig(currentDomain, updated);
      return updated;
    });
  };

  const handleResetFilters = () => {
    setConfig((prev) => ({
      ...prev,
      brightness: DEFAULT_DARK_MODE_CONFIG.brightness,
      contrast: DEFAULT_DARK_MODE_CONFIG.contrast,
    }));
  };

  const handleTogglePreserveMedia = () => {
    setConfig((prev) => ({
      ...prev,
      preserveMedia: !prev.preserveMedia,
    }));
  };

  const handleToggleAutoApply = () => {
    setConfig((prev) => {
      const updated = { ...prev, autoApply: !prev.autoApply };
      if (!updated.autoApply) {
        // Clear saved domain state
        try {
          localStorage.removeItem(`auzaar_dark_mode_${currentDomain}`);
        } catch {}
      } else {
        saveDomainConfig(currentDomain, updated);
      }
      return updated;
    });
  };

  const handleChangeShortcut = () => {
    try {
      chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    } catch {
      alert('You can customize shortcuts at chrome://extensions/shortcuts');
    }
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
          <DarkModeIcon size={18} color="#818cf8" strokeWidth={2.2} />
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#f1f5f9',
              letterSpacing: '-0.01em',
            }}
          >
            Dark Mode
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
                background: isPinned ? 'rgba(129, 140, 248, 0.15)' : 'transparent',
                border: 'none',
                color: isPinned ? '#818cf8' : '#94a3b8',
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

      {/* 2. Body Cards */}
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
        {/* Card 1: Main Dark Mode Switch */}
        <div
          onClick={handleToggleMain}
          style={{
            background: '#191a1e',
            borderRadius: 14,
            padding: '14px 16px',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.14)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.07)';
          }}
        >
          {/* Left info */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'rgba(255, 255, 255, 0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: config.enabled ? '#818cf8' : '#94a3b8',
                transition: 'all 0.15s ease',
              }}
            >
              {config.enabled ? (
                <Moon size={18} strokeWidth={2} />
              ) : (
                <Sun size={18} strokeWidth={2} />
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>
                {config.enabled ? 'Dark mode on' : 'Dark mode off'}
              </span>
              <span style={{ fontSize: 12, color: '#64748b' }}>
                {currentDomain}
              </span>
            </div>
          </div>

          {/* Right toggle pill switch */}
          <div
            style={{
              width: 44,
              height: 24,
              borderRadius: 12,
              background: config.enabled ? '#3b82f6' : '#3f3f46',
              position: 'relative',
              transition: 'background-color 0.2s ease',
              flexShrink: 0,
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: 3,
                left: 0,
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: '#ffffff',
                boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
                transform: config.enabled ? 'translateX(23px)' : 'translateX(3px)',
                transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            />
          </div>
        </div>

        {/* Card 2: Filter Sliders (Brightness & Contrast) */}
        <div
          style={{
            background: '#191a1e',
            borderRadius: 14,
            padding: '14px 16px',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>
              Filter
            </span>

            <button
              onClick={handleResetFilters}
              title="Reset brightness & contrast"
              style={{
                width: 24,
                height: 24,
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
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <RotateCcw size={13} />
            </button>
          </div>

          {/* Brightness Slider */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 6,
                fontSize: 12,
              }}
            >
              <span style={{ color: '#94a3b8', fontWeight: 500 }}>Brightness</span>
              <span style={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: 12 }}>
                {config.brightness.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="1.5"
              step="0.01"
              value={config.brightness}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  brightness: parseFloat(e.target.value),
                }))
              }
              style={{
                width: '100%',
                height: 4,
                borderRadius: 2,
                appearance: 'none',
                background: '#2d3039',
                outline: 'none',
                cursor: 'pointer',
                accentColor: '#94a3b8',
              }}
            />
          </div>

          {/* Contrast Slider */}
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 6,
                fontSize: 12,
              }}
            >
              <span style={{ color: '#94a3b8', fontWeight: 500 }}>Contrast</span>
              <span style={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: 12 }}>
                {config.contrast.toFixed(2)}×
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="1.5"
              step="0.01"
              value={config.contrast}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  contrast: parseFloat(e.target.value),
                }))
              }
              style={{
                width: '100%',
                height: 4,
                borderRadius: 2,
                appearance: 'none',
                background: '#2d3039',
                outline: 'none',
                cursor: 'pointer',
                accentColor: '#94a3b8',
              }}
            />
          </div>
        </div>

        {/* Card 3: Options (Preserve images & video / Auto-apply on this site) */}
        <div
          style={{
            background: '#191a1e',
            borderRadius: 14,
            padding: '8px 16px',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Preserve images & video */}
          <div
            onClick={handleTogglePreserveMedia}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 0',
              cursor: 'pointer',
              borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 7,
                  background: 'rgba(255, 255, 255, 0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94a3b8',
                }}
              >
                <ImageIcon size={14} />
              </div>
              <span style={{ fontSize: 13, color: '#f1f5f9', fontWeight: 500 }}>
                Preserve images &amp; video
              </span>
            </div>

            <div
              style={{
                width: 40,
                height: 22,
                borderRadius: 11,
                background: config.preserveMedia ? '#3b82f6' : '#3f3f46',
                position: 'relative',
                transition: 'background-color 0.2s ease',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 2,
                  left: 0,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                  transform: config.preserveMedia
                    ? 'translateX(20px)'
                    : 'translateX(2px)',
                  transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </div>
          </div>

          {/* Auto-apply on this site */}
          <div
            onClick={handleToggleAutoApply}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 0',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 7,
                  background: 'rgba(255, 255, 255, 0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#94a3b8',
                }}
              >
                <RotateCw size={14} />
              </div>
              <span style={{ fontSize: 13, color: '#f1f5f9', fontWeight: 500 }}>
                Auto-apply on this site
              </span>
            </div>

            <div
              style={{
                width: 40,
                height: 22,
                borderRadius: 11,
                background: config.autoApply ? '#3b82f6' : '#3f3f46',
                position: 'relative',
                transition: 'background-color 0.2s ease',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 2,
                  left: 0,
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  background: '#ffffff',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                  transform: config.autoApply
                    ? 'translateX(20px)'
                    : 'translateX(2px)',
                  transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Keyboard Shortcut */}
        <div
          style={{
            background: '#191a1e',
            borderRadius: 14,
            padding: '12px 16px',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontSize: 13, color: '#f1f5f9', fontWeight: 500 }}>
            Keyboard shortcut
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                padding: '4px 8px',
                borderRadius: 6,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                fontSize: 12,
                fontFamily: 'monospace',
                color: '#cbd5e1',
                fontWeight: 600,
              }}
            >
              ⌥⇧D
            </span>

            <button
              onClick={handleChangeShortcut}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 16,
                padding: '5px 10px',
                color: '#cbd5e1',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#cbd5e1';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
              }}
            >
              <span>Change</span>
              <ExternalLink size={11} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
