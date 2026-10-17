import React, { useState, useEffect } from 'react';
import {
  Settings,
  X,
  Camera,
  Smartphone,
  Command,
  Check,
  RotateCcw,
  Sliders,
  Moon,
  Monitor,
} from 'lucide-react';

export interface ToolBoxSettings {
  theme: 'dark' | 'system';
  screenshotFormat: 'png' | 'jpeg';
  screenshotQuality: number;
  autoCopy: boolean;
  autoDownload: boolean;
  defaultViewport: 'all' | 'single';
}

export type AuzaarSettings = ToolBoxSettings;

export const DEFAULT_SETTINGS: ToolBoxSettings = {
  theme: 'dark',
  screenshotFormat: 'png',
  screenshotQuality: 90,
  autoCopy: true,
  autoDownload: true,
  defaultViewport: 'all',
};

interface SettingsPanelProps {
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ onClose }) => {
  const [settings, setSettings] = useState<ToolBoxSettings>(DEFAULT_SETTINGS);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  useEffect(() => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(['toolbox_settings', 'auzaar_settings'], (res) => {
          const loaded = res?.toolbox_settings || res?.auzaar_settings;
          if (loaded) {
            setSettings({ ...DEFAULT_SETTINGS, ...loaded });
          }
        });
      }
    } catch {
      // storage unavailable fallback
    }
  }, []);

  const updateSetting = <K extends keyof ToolBoxSettings>(key: K, value: ToolBoxSettings[K]) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ toolbox_settings: updated, auzaar_settings: updated }, () => {
          setSavedNotice(true);
          setTimeout(() => setSavedNotice(false), 1200);
        });
      }
    } catch {
      // noop
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ toolbox_settings: DEFAULT_SETTINGS, auzaar_settings: DEFAULT_SETTINGS });
      }
    } catch {
      // noop
    }
  };

  const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);
  const modKey = isMac ? '⌘' : 'Ctrl';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        background: '#141518',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Header */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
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
              background: 'rgba(99, 102, 241, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#818cf8',
            }}
          >
            <Settings size={16} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.01em' }}>Settings</div>
            <div style={{ fontSize: 10.5, color: '#64748b' }}>Configure preferences & shortcuts</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {savedNotice && (
            <span
              style={{
                fontSize: 10,
                color: '#22c55e',
                display: 'flex',
                alignItems: 'center',
                gap: 3,
                fontWeight: 600,
              }}
            >
              <Check size={11} /> Saved
            </span>
          )}
          <button
            onClick={onClose}
            title="Close Settings (Esc)"
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              border: 'none',
              background: 'rgba(255, 255, 255, 0.05)',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Body with settings groups */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {/* Group: Screenshot */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#818cf8',
              marginBottom: 10,
            }}
          >
            <Camera size={13} /> Screenshot Settings
          </div>

          <div
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 10,
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {/* Format Selection */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Default Format</div>
                <div style={{ fontSize: 10.5, color: '#64748b' }}>Choose PNG or JPEG image export</div>
              </div>
              <div
                style={{
                  display: 'flex',
                  background: 'rgba(0, 0, 0, 0.3)',
                  padding: 2,
                  borderRadius: 6,
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <button
                  onClick={() => updateSetting('screenshotFormat', 'png')}
                  style={{
                    padding: '3px 9px',
                    fontSize: 11,
                    fontWeight: 600,
                    borderRadius: 4,
                    border: 'none',
                    background: settings.screenshotFormat === 'png' ? '#4f46e5' : 'transparent',
                    color: settings.screenshotFormat === 'png' ? '#ffffff' : '#94a3b8',
                    cursor: 'pointer',
                  }}
                >
                  PNG
                </button>
                <button
                  onClick={() => updateSetting('screenshotFormat', 'jpeg')}
                  style={{
                    padding: '3px 9px',
                    fontSize: 11,
                    fontWeight: 600,
                    borderRadius: 4,
                    border: 'none',
                    background: settings.screenshotFormat === 'jpeg' ? '#4f46e5' : 'transparent',
                    color: settings.screenshotFormat === 'jpeg' ? '#ffffff' : '#94a3b8',
                    cursor: 'pointer',
                  }}
                >
                  JPEG
                </button>
              </div>
            </div>

            {/* Quality Slider (for JPEG) */}
            {settings.screenshotFormat === 'jpeg' && (
              <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.05)', paddingTop: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 11.5, color: '#cbd5e1' }}>JPEG Quality</span>
                  <span style={{ fontSize: 11.5, color: '#818cf8', fontWeight: 600 }}>
                    {settings.screenshotQuality}%
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={100}
                  step={5}
                  value={settings.screenshotQuality}
                  onChange={(e) => updateSetting('screenshotQuality', Number(e.target.value))}
                  style={{ width: '100%', accentColor: '#4f46e5' }}
                />
              </div>
            )}

            {/* Auto-Copy Toggle */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                paddingTop: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Copy to Clipboard</div>
                <div style={{ fontSize: 10.5, color: '#64748b' }}>Allow instant paste after capturing</div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoCopy}
                onChange={(e) => updateSetting('autoCopy', e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#4f46e5', cursor: 'pointer' }}
              />
            </div>

            {/* Auto-Download Toggle */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1px solid rgba(255, 255, 255, 0.05)',
                paddingTop: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Download File</div>
                <div style={{ fontSize: 10.5, color: '#64748b' }}>Automatically save capture to disk</div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoDownload}
                onChange={(e) => updateSetting('autoDownload', e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#4f46e5', cursor: 'pointer' }}
              />
            </div>
          </div>
        </div>

        {/* Group: Responsive Viewer */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#38bdf8',
              marginBottom: 10,
            }}
          >
            <Smartphone size={13} /> Responsive Viewer
          </div>

          <div
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 10,
              padding: '12px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>Default Layout</div>
              <div style={{ fontSize: 10.5, color: '#64748b' }}>Multi-device grid or focused single view</div>
            </div>
            <div
              style={{
                display: 'flex',
                background: 'rgba(0, 0, 0, 0.3)',
                padding: 2,
                borderRadius: 6,
                border: '1px solid rgba(255, 255, 255, 0.06)',
              }}
            >
              <button
                onClick={() => updateSetting('defaultViewport', 'all')}
                style={{
                  padding: '3px 9px',
                  fontSize: 11,
                  fontWeight: 600,
                  borderRadius: 4,
                  border: 'none',
                  background: settings.defaultViewport === 'all' ? '#0284c7' : 'transparent',
                  color: settings.defaultViewport === 'all' ? '#ffffff' : '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                All Grid
              </button>
              <button
                onClick={() => updateSetting('defaultViewport', 'single')}
                style={{
                  padding: '3px 9px',
                  fontSize: 11,
                  fontWeight: 600,
                  borderRadius: 4,
                  border: 'none',
                  background: settings.defaultViewport === 'single' ? '#0284c7' : 'transparent',
                  color: settings.defaultViewport === 'single' ? '#ffffff' : '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                Single
              </button>
            </div>
          </div>
        </div>

        {/* Group: Shortcuts Reference */}
        <div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              color: '#94a3b8',
              marginBottom: 10,
            }}
          >
            <Command size={13} /> Keyboard Shortcuts
          </div>

          <div
            style={{
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.05)',
              borderRadius: 10,
              padding: '10px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, color: '#94a3b8' }}>Toggle Sidebar</span>
              <kbd
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '2px 7px',
                  borderRadius: 5,
                  fontSize: 11,
                  fontFamily: 'monospace',
                  color: '#f8fafc',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                {modKey}+Shift+A
              </kbd>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, color: '#94a3b8' }}>Close Tool / Escape</span>
              <kbd
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '2px 7px',
                  borderRadius: 5,
                  fontSize: 11,
                  fontFamily: 'monospace',
                  color: '#f8fafc',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                Esc
              </kbd>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, color: '#94a3b8' }}>Quick Search Tool</span>
              <kbd
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  padding: '2px 7px',
                  borderRadius: 5,
                  fontSize: 11,
                  fontFamily: 'monospace',
                  color: '#f8fafc',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                }}
              >
                Type & Enter
              </kbd>
            </div>
          </div>
        </div>

        {/* Footer Reset button */}
        <div style={{ marginTop: 'auto', paddingTop: 8 }}>
          <button
            onClick={handleReset}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: 11.5,
              fontWeight: 500,
              color: '#94a3b8',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <RotateCcw size={13} /> Reset to Defaults
          </button>
        </div>
      </div>
    </div>
  );
};
