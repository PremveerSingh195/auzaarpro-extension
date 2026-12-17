import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Settings,
  X,
  Pin,
  Sparkles,
  LayoutGrid,
  HardDrive,
  Upload,
  Check,
  Download,
  AlertCircle,
  Heart,
} from 'lucide-react';
import { SponsorButton } from './SponsorButton';
import { getShadowRootMount } from '../tools/screenshot/portalHelper';
import {
  ExtensionPreferences,
  AccentColor,
  ThemePreference,
  SidebarPosition,
  SidebarIconSize,
} from '../licensing/types';
import {
  DEFAULT_PREFERENCES,
  ACCENT_COLOR_MAP,
  formatStatusDisplay,
  exportSettingsToJson,
  importSettingsFromJson,
} from '../licensing/licenseEngine';
import {
  usePreferences,
  savePreferences,
} from '../licensing/preferencesManager';

export interface SettingsPanelProps {
  onClose: () => void;
  initialTab?: string;
  onSelectTool?: (toolId: string) => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  onPreferencesChange?: (prefs: ExtensionPreferences) => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  onClose,
  initialTab = 'account',
  onSelectTool,
  isPinned = false,
  onTogglePin,
  onPreferencesChange,
}) => {
  // Navigation
  const [activeTab, setActiveTab] = useState<string>(() => {
    if (initialTab === 'overview') return 'account';
    return ['account', 'appearance', 'backup'].includes(initialTab) ? initialTab : 'account';
  });

  // Reactive Preferences & Appearance Design Tokens
  const { preferences, updatePreference: setPrefValue, tokens } = usePreferences();

  // Form & Interaction State
  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Save preferences changes with instant reactive update
  const updatePreference = <K extends keyof ExtensionPreferences>(
    key: K,
    val: ExtensionPreferences[K]
  ) => {
    setPrefValue(key, val);
    if (onPreferencesChange) {
      onPreferencesChange({ ...preferences, [key]: val });
    }
  };

  // Backup: Export Settings
  const handleExport = () => {
    const jsonStr = exportSettingsToJson(preferences, {
      licensePlan: 'free',
    });
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `auzaar-pro-settings-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setBackupFeedback({
      type: 'success',
      message: 'Settings successfully exported to JSON.',
    });
    setTimeout(() => setBackupFeedback(null), 3500);
  };

  // Backup: Import Settings
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = importSettingsFromJson(content);
      if (res.success && res.preferences) {
        const next = { ...preferences, ...res.preferences };
        savePreferences(next);
        if (onPreferencesChange) onPreferencesChange(next);

        setBackupFeedback({
          type: 'success',
          message: 'Settings successfully imported and applied!',
        });
      } else {
        setBackupFeedback({
          type: 'error',
          message: res.error || 'Failed to import settings file.',
        });
      }
      setTimeout(() => setBackupFeedback(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Status display calculations (Always 100% Free Edition)
  const statusDisplay = formatStatusDisplay();

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483646,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        boxSizing: 'border-box',
        animation: 'auzaar-fade-in 0.18s ease-out',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      onClick={(e) => {
        if (!isPinned && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Settings Modal Window */}
      <div
        style={{
          width: '100%',
          maxWidth: 920,
          height: 600,
          maxHeight: 'calc(100vh - 32px)',
          background: tokens.colors.bgCard,
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: tokens.colors.shadow,
          color: tokens.colors.textPrimary,
          boxSizing: 'border-box',
          transition: 'background 0.2s ease, border-color 0.2s ease, color 0.2s ease',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= 1. HEADER BAR ================= */}
        <div
          data-popup-header="true"
          style={{
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            borderBottom: `1px solid ${tokens.colors.borderSubtle}`,
            background: tokens.colors.bgCard,
            flexShrink: 0,
            userSelect: 'none',
          }}
        >
          {/* Left Title: Cog Icon + Settings */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Settings
              size={18}
              style={{ color: tokens.colors.textSecondary, flexShrink: 0 }}
            />
            <span
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: tokens.colors.textPrimary,
                letterSpacing: '-0.01em',
              }}
            >
              Settings
            </span>
          </div>

          {/* Right Action Controls: Pin + Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin modal' : 'Pin modal (keep open on outside clicks)'}
                aria-label={isPinned ? 'Unpin modal' : 'Pin modal'}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: isPinned ? `1px solid ${tokens.accentAlpha(0.4)}` : 'none',
                  background: isPinned
                    ? tokens.accentAlpha(0.2)
                    : 'transparent',
                  color: isPinned ? tokens.accentHex : tokens.colors.textSecondary,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isPinned) {
                    e.currentTarget.style.background = tokens.colors.hoverBg;
                    e.currentTarget.style.color = tokens.colors.textPrimary;
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isPinned) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = tokens.colors.textSecondary;
                  }
                }}
              >
                <Pin
                  size={14}
                  fill={isPinned ? tokens.accentHex : 'none'}
                  style={{ transform: 'rotate(45deg)' }}
                />
              </button>
            )}

            <button
              onClick={onClose}
              title="Close Settings (Esc)"
              aria-label="Close Settings"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: 'none',
                background: 'transparent',
                color: tokens.colors.textSecondary,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = tokens.colors.hoverBg;
                e.currentTarget.style.color = tokens.colors.textPrimary;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = tokens.colors.textSecondary;
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ================= 2. MAIN BODY (2-COLUMN LAYOUT) ================= */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            overflow: 'hidden',
          }}
        >
          {/* ================= LEFT SIDEBAR NAVIGATION ================= */}
          <div
            style={{
              width: 220,
              borderRight: `1px solid ${tokens.colors.borderSubtle}`,
              background: tokens.colors.bgPanel,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '14px 10px',
              flexShrink: 0,
              boxSizing: 'border-box',
              userSelect: 'none',
            }}
          >
            {/* Top Navigation Links */}
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: tokens.colors.textMuted,
                  padding: '4px 10px 8px',
                }}
              >
                Preferences
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {/* Account Tab */}
                <button
                  onClick={() => setActiveTab('account')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background:
                      activeTab === 'account' ? (tokens.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)') : 'transparent',
                    color: activeTab === 'account' ? tokens.colors.textPrimary : tokens.colors.textSecondary,
                    fontSize: 13,
                    fontWeight: activeTab === 'account' ? 600 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'account') {
                      e.currentTarget.style.background = tokens.colors.hoverBg;
                      e.currentTarget.style.color = tokens.colors.textPrimary;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'account') {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = tokens.colors.textSecondary;
                    }
                  }}
                >
                  <Sparkles
                    size={16}
                    style={{
                      color: activeTab === 'account' ? tokens.accentHex : tokens.colors.textSecondary,
                      flexShrink: 0,
                    }}
                  />
                  <span>Overview</span>
                </button>

                {/* Appearance Tab */}
                <button
                  onClick={() => setActiveTab('appearance')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background:
                      activeTab === 'appearance' ? (tokens.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)') : 'transparent',
                    color: activeTab === 'appearance' ? tokens.colors.textPrimary : tokens.colors.textSecondary,
                    fontSize: 13,
                    fontWeight: activeTab === 'appearance' ? 600 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'appearance') {
                      e.currentTarget.style.background = tokens.colors.hoverBg;
                      e.currentTarget.style.color = tokens.colors.textPrimary;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'appearance') {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = tokens.colors.textSecondary;
                    }
                  }}
                >
                  <LayoutGrid
                    size={16}
                    style={{
                      color: activeTab === 'appearance' ? tokens.accentHex : tokens.colors.textSecondary,
                      flexShrink: 0,
                    }}
                  />
                  <span>Appearance</span>
                </button>

                {/* Backup Tab */}
                <button
                  onClick={() => setActiveTab('backup')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background:
                      activeTab === 'backup' ? (tokens.isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)') : 'transparent',
                    color: activeTab === 'backup' ? tokens.colors.textPrimary : tokens.colors.textSecondary,
                    fontSize: 13,
                    fontWeight: activeTab === 'backup' ? 600 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'backup') {
                      e.currentTarget.style.background = tokens.colors.hoverBg;
                      e.currentTarget.style.color = tokens.colors.textPrimary;
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'backup') {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = tokens.colors.textSecondary;
                    }
                  }}
                >
                  <HardDrive
                    size={16}
                    style={{
                      color: activeTab === 'backup' ? tokens.accentHex : tokens.colors.textSecondary,
                      flexShrink: 0,
                    }}
                  />
                  <span>Backup</span>
                </button>
              </div>
            </div>

            {/* Bottom Sponsor Card in Sidebar */}
            <div style={{ paddingTop: 10 }}>
              <SponsorButton variant="sidebar-card" isDark={tokens.isDark} />
            </div>
          </div>

          {/* ================= RIGHT CONTENT AREA ================= */}
          <div
            style={{
              flex: 1,
              background: tokens.colors.bgContent,
              padding: '24px 28px',
              overflowY: 'auto',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {/* ================= VIEW: ACCOUNT ================= */}
            {activeTab === 'account' && (
              <>
                {/* 1. Status Card */}
                <div
                  style={{
                    background: tokens.colors.bgSubCard,
                    border: `1px solid ${tokens.colors.borderSubtle}`,
                    borderRadius: 12,
                    padding: '18px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: tokens.colors.textPrimary }}>
                      {statusDisplay.title}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        fontSize: 13,
                        color: tokens.colors.textPrimary,
                        marginTop: 4,
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: '#22c55e',
                          boxShadow: '0 0 8px rgba(34, 197, 94, 0.8)',
                        }}
                      />
                      <span>{statusDisplay.subtitle}</span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      height: 32,
                      padding: '0 14px',
                      borderRadius: 9999,
                      background: `${tokens.accentHex}18`,
                      border: `1px solid ${tokens.accentHex}40`,
                      color: tokens.accentHex,
                      fontSize: 12.5,
                      fontWeight: 600,
                      letterSpacing: '0.02em',
                      flexShrink: 0,
                    }}
                  >
                    <Check size={14} style={{ color: tokens.accentHex }} />
                    <span>100% Free</span>
                  </div>
                </div>

                {/* 2. License & Full Access Card */}
                <div
                  style={{
                    background: tokens.colors.bgSubCard,
                    border: `1px solid ${tokens.colors.borderSubtle}`,
                    borderRadius: 12,
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 14,
                    transition: 'background 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: tokens.colors.textPrimary }}>
                      Full Access Unlocked
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: tokens.colors.textMuted,
                        background: tokens.colors.hoverBg,
                        padding: '2px 8px',
                        borderRadius: 6,
                        border: `1px solid ${tokens.colors.borderSubtle}`,
                      }}
                    >
                      v1.2.4
                    </div>
                  </div>

                  <div style={{ fontSize: 13, color: tokens.colors.textSecondary, lineHeight: 1.5 }}>
                    Auzaar Pro is completely free for everyone. All 47+ developer, design, scraping, and productivity tools are unlocked with no payment, subscription, or license key required.
                  </div>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: 10,
                      marginTop: 4,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 12px',
                        background: tokens.colors.hoverBg,
                        border: `1px solid ${tokens.colors.borderSubtle}`,
                        borderRadius: 8,
                        fontSize: 12.5,
                        color: tokens.colors.textPrimary,
                        fontWeight: 500,
                      }}
                    >
                      <Check size={14} style={{ color: '#22c55e', flexShrink: 0 }} />
                      <span>All 47 Tools Included</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 12px',
                        background: tokens.colors.hoverBg,
                        border: `1px solid ${tokens.colors.borderSubtle}`,
                        borderRadius: 8,
                        fontSize: 12.5,
                        color: tokens.colors.textPrimary,
                        fontWeight: 500,
                      }}
                    >
                      <Check size={14} style={{ color: '#22c55e', flexShrink: 0 }} />
                      <span>No Account or Key Needed</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 12px',
                        background: tokens.colors.hoverBg,
                        border: `1px solid ${tokens.colors.borderSubtle}`,
                        borderRadius: 8,
                        fontSize: 12.5,
                        color: tokens.colors.textPrimary,
                        fontWeight: 500,
                      }}
                    >
                      <Check size={14} style={{ color: '#22c55e', flexShrink: 0 }} />
                      <span>Offline & Privacy-First</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '8px 12px',
                        background: tokens.colors.hoverBg,
                        border: `1px solid ${tokens.colors.borderSubtle}`,
                        borderRadius: 8,
                        fontSize: 12.5,
                        color: tokens.colors.textPrimary,
                        fontWeight: 500,
                      }}
                    >
                      <Check size={14} style={{ color: '#22c55e', flexShrink: 0 }} />
                      <span>Zero Restrictions</span>
                    </div>
                  </div>
                </div>

                {/* 3. Sponsor / Support Card */}
                <div
                  style={{
                    background: tokens.colors.bgSubCard,
                    border: '1px solid rgba(236, 72, 153, 0.25)',
                    borderRadius: 12,
                    padding: '18px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 16,
                    flexWrap: 'wrap',
                    transition: 'background 0.2s ease, border-color 0.2s ease',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 240 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 14,
                        fontWeight: 600,
                        color: tokens.colors.textPrimary,
                      }}
                    >
                      <Heart
                        size={15}
                        fill={tokens.isDark ? '#f472b6' : '#db2777'}
                        color={tokens.isDark ? '#f472b6' : '#db2777'}
                      />
                      <span>Support Auzaar Pro</span>
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
                        color: tokens.colors.textSecondary,
                        lineHeight: 1.5,
                        marginTop: 4,
                      }}
                    >
                      Auzaar Pro is 100% free forever with no subscriptions or paywalls. If it saves you time, consider sponsoring ongoing development on GitHub.
                    </div>
                  </div>

                  <SponsorButton variant="cta" isDark={tokens.isDark} />
                </div>
              </>
            )}

            {/* ================= VIEW: APPEARANCE ================= */}
            {activeTab === 'appearance' && (
              <div
                style={{
                  background: tokens.colors.bgSubCard,
                  border: `1px solid ${tokens.colors.borderSubtle}`,
                  borderRadius: 12,
                  padding: '8px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'background 0.2s ease, border-color 0.2s ease',
                }}
              >
                {/* Row 1: Theme [ Dark | Light ] */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 0',
                    borderBottom: `1px solid ${tokens.colors.borderSubtle}`,
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: tokens.colors.textPrimary }}>
                    Theme
                  </div>

                  <div
                    style={{
                      background: tokens.colors.segmentedTrackBg,
                      border: `1px solid ${tokens.colors.borderSubtle}`,
                      borderRadius: 9999,
                      padding: 3,
                      display: 'inline-flex',
                      gap: 2,
                    }}
                  >
                    {(['dark', 'light'] as ThemePreference[]).map((themeOpt) => {
                      const isActive = preferences.theme === themeOpt;
                      return (
                        <button
                          key={themeOpt}
                          onClick={() => updatePreference('theme', themeOpt)}
                          style={{
                            height: 26,
                            borderRadius: 9999,
                            border: 'none',
                            background: isActive ? tokens.colors.segmentedActiveBg : 'transparent',
                            color: isActive ? tokens.colors.segmentedActiveText : tokens.colors.textMuted,
                            boxShadow: isActive && !tokens.isDark ? '0 1px 3px rgba(0, 0, 0, 0.1)' : 'none',
                            fontSize: 12,
                            fontWeight: isActive ? 600 : 400,
                            padding: '0 14px',
                            cursor: 'pointer',
                            textTransform: 'capitalize',
                            transition: 'all 0.12s ease',
                          }}
                        >
                          {themeOpt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 2: Accent color (6 color swatches with active selection ring) */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 0',
                    borderBottom: `1px solid ${tokens.colors.borderSubtle}`,
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: tokens.colors.textPrimary }}>
                    Accent color
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {(
                      [
                        { id: 'purple', hex: '#a78bfa' },
                        { id: 'blue', hex: '#38bdf8' },
                        { id: 'green', hex: '#34d399' },
                        { id: 'pink', hex: '#f472b6' },
                        { id: 'yellow', hex: '#fbbf24' },
                        { id: 'orange', hex: '#fb923c' },
                      ] as { id: AccentColor; hex: string }[]
                    ).map((color) => {
                      const isSelected = preferences.accentColor === color.id;
                      return (
                        <button
                          key={color.id}
                          onClick={() => updatePreference('accentColor', color.id)}
                          title={color.id}
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            background: color.hex,
                            border: 'none',
                            cursor: 'pointer',
                            padding: 0,
                            position: 'relative',
                            transition: 'all 0.15s ease',
                            boxShadow: isSelected
                              ? `0 0 0 2px ${tokens.colors.bgSubCard}, 0 0 0 4px ${color.hex}`
                              : 'none',
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Row 3: Sidebar position [ Right | Left | Top | Bottom ] */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 0',
                    borderBottom: `1px solid ${tokens.colors.borderSubtle}`,
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: tokens.colors.textPrimary }}>
                    Sidebar position
                  </div>

                  <div
                    style={{
                      background: tokens.colors.segmentedTrackBg,
                      border: `1px solid ${tokens.colors.borderSubtle}`,
                      borderRadius: 9999,
                      padding: 3,
                      display: 'inline-flex',
                      gap: 2,
                    }}
                  >
                    {(['right', 'left', 'top', 'bottom'] as SidebarPosition[]).map((pos) => {
                      const isActive = preferences.sidebarPosition === pos;
                      return (
                        <button
                          key={pos}
                          onClick={() => updatePreference('sidebarPosition', pos)}
                          style={{
                            height: 26,
                            borderRadius: 9999,
                            border: 'none',
                            background: isActive ? tokens.colors.segmentedActiveBg : 'transparent',
                            color: isActive ? tokens.colors.segmentedActiveText : tokens.colors.textMuted,
                            boxShadow: isActive && !tokens.isDark ? '0 1px 3px rgba(0, 0, 0, 0.1)' : 'none',
                            fontSize: 12,
                            fontWeight: isActive ? 600 : 400,
                            padding: '0 12px',
                            cursor: 'pointer',
                            textTransform: 'capitalize',
                            transition: 'all 0.12s ease',
                          }}
                        >
                          {pos}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 4: Sidebar icon size [ Compact | Default | Large ] */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 0',
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: tokens.colors.textPrimary }}>
                    Sidebar icon size
                  </div>

                  <div
                    style={{
                      background: tokens.colors.segmentedTrackBg,
                      border: `1px solid ${tokens.colors.borderSubtle}`,
                      borderRadius: 9999,
                      padding: 3,
                      display: 'inline-flex',
                      gap: 2,
                    }}
                  >
                    {(['compact', 'default', 'large'] as SidebarIconSize[]).map((size) => {
                      const isActive = preferences.sidebarIconSize === size;
                      return (
                        <button
                          key={size}
                          onClick={() => updatePreference('sidebarIconSize', size)}
                          style={{
                            height: 26,
                            borderRadius: 9999,
                            border: 'none',
                            background: isActive ? tokens.colors.segmentedActiveBg : 'transparent',
                            color: isActive ? tokens.colors.segmentedActiveText : tokens.colors.textMuted,
                            boxShadow: isActive && !tokens.isDark ? '0 1px 3px rgba(0, 0, 0, 0.1)' : 'none',
                            fontSize: 12,
                            fontWeight: isActive ? 600 : 400,
                            padding: '0 12px',
                            cursor: 'pointer',
                            textTransform: 'capitalize',
                            transition: 'all 0.12s ease',
                          }}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ================= VIEW: BACKUP ================= */}
            {activeTab === 'backup' && (
              <div
                style={{
                  background: tokens.colors.bgSubCard,
                  border: `1px solid ${tokens.colors.borderSubtle}`,
                  borderRadius: 12,
                  padding: '8px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'background 0.2s ease, border-color 0.2s ease',
                }}
              >
                {/* Row 1: Export settings */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '18px 0',
                    borderBottom: `1px solid ${tokens.colors.borderSubtle}`,
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: tokens.colors.textPrimary }}>
                    Export settings
                  </div>

                  <button
                    onClick={handleExport}
                    style={{
                      height: 32,
                      borderRadius: 9999,
                      background: tokens.isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)',
                      border: `1px solid ${tokens.colors.borderSubtle}`,
                      color: tokens.colors.textPrimary,
                      fontSize: 12.5,
                      fontWeight: 500,
                      padding: '0 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = tokens.colors.hoverBg;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = tokens.isDark
                        ? 'rgba(255, 255, 255, 0.06)'
                        : 'rgba(0, 0, 0, 0.05)';
                    }}
                  >
                    <Download size={13} />
                    <span>Export</span>
                  </button>
                </div>

                {/* Row 2: Import settings */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '18px 0',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: tokens.colors.textPrimary }}>
                      Import settings
                    </div>
                    <div style={{ fontSize: 12.5, color: tokens.colors.textSecondary, marginTop: 4 }}>
                      Overwrites matching values; everything else is kept.
                    </div>
                  </div>

                  <div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept=".json"
                      onChange={handleImportFile}
                      style={{ display: 'none' }}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        height: 32,
                        borderRadius: 9999,
                        background: tokens.isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)',
                        border: `1px solid ${tokens.colors.borderSubtle}`,
                        color: tokens.colors.textPrimary,
                        fontSize: 12.5,
                        fontWeight: 500,
                        padding: '0 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = tokens.colors.hoverBg;
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = tokens.isDark
                          ? 'rgba(255, 255, 255, 0.06)'
                          : 'rgba(0, 0, 0, 0.05)';
                      }}
                    >
                      <Upload size={13} />
                      <span>Import</span>
                    </button>
                  </div>
                </div>

                {backupFeedback && (
                  <div
                    style={{
                      fontSize: 12,
                      padding: '8px 12px',
                      borderRadius: 6,
                      marginTop: 8,
                      marginBottom: 10,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      background:
                        backupFeedback.type === 'success'
                          ? 'rgba(34, 197, 94, 0.1)'
                          : 'rgba(239, 68, 68, 0.1)',
                      color: backupFeedback.type === 'success' ? '#4ade80' : '#f87171',
                      border:
                        backupFeedback.type === 'success'
                          ? '1px solid rgba(34, 197, 94, 0.25)'
                          : '1px solid rgba(239, 68, 68, 0.25)',
                    }}
                  >
                    {backupFeedback.type === 'success' ? <Check size={13} /> : <AlertCircle size={13} />}
                    <span>{backupFeedback.message}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    getShadowRootMount()
  );
};
