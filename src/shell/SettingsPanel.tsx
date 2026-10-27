import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Settings,
  X,
  Pin,
  User,
  LayoutGrid,
  HardDrive,
  Upload,
  Sparkles,
  Check,
  Download,
  AlertCircle,
  KeyRound,
  RotateCcw,
  Loader2,
  LogOut,
  Sliders,
} from 'lucide-react';
import { getShadowRootMount } from '../tools/screenshot/portalHelper';
import {
  TrialState,
  LicenseState,
  ExtensionPreferences,
  AccentColor,
  ThemePreference,
  SidebarPosition,
  SidebarIconSize,
} from '../licensing/types';
import {
  DEFAULT_PREFERENCES,
  ACCENT_COLOR_MAP,
  initOrValidateTrial,
  calculateRemainingTrialTime,
  formatStatusDisplay,
  verifyAndActivateLicense,
  deactivateLicenseKey,
  exportSettingsToJson,
  importSettingsFromJson,
  AUZAAR_PRICING_URL,
  openPricingPage,
} from '../licensing/licenseEngine';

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
    return ['account', 'appearance', 'backup'].includes(initialTab) ? initialTab : 'account';
  });

  // Preferences
  const [preferences, setPreferences] = useState<ExtensionPreferences>(() => {
    try {
      const saved = localStorage.getItem('auzaar_preferences');
      if (saved) {
        return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
      }
    } catch {}
    return DEFAULT_PREFERENCES;
  });

  // License & Trial State
  const [licenseState, setLicenseState] = useState<LicenseState>(() => {
    const trial = initOrValidateTrial();
    return {
      status: 'trial',
      plan: 'trial',
      machineId: trial.machineId,
      trial,
    };
  });

  // Form & Interaction State
  const [inputLicenseKey, setInputLicenseKey] = useState<string>('');
  const [isActivating, setIsActivating] = useState<boolean>(false);
  const [activationFeedback, setActivationFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-dismiss success feedback after 5 seconds
  useEffect(() => {
    if (activationFeedback && activationFeedback.type === 'success') {
      const timer = setTimeout(() => {
        setActivationFeedback(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [activationFeedback]);

  // Load persisted license and preferences from chrome.storage
  useEffect(() => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(
          ['auzaar_preferences', 'auzaar_license_state', 'auzaar_trial_state'],
          (res: Record<string, any>) => {
            if (res?.auzaar_preferences) {
              setPreferences((prev) => ({ ...prev, ...res.auzaar_preferences }));
            }
            const storedState = res?.auzaar_license_state as LicenseState | undefined;
            if (storedState) {
              const loadedTrial = initOrValidateTrial(
                storedState.trial || res.auzaar_trial_state
              );
              setLicenseState({
                ...storedState,
                trial: loadedTrial,
              });
            } else if (res?.auzaar_trial_state) {
              const validatedTrial = initOrValidateTrial(res.auzaar_trial_state);
              setLicenseState((prev) => ({
                ...prev,
                trial: validatedTrial,
              }));
            }
          }
        );
      }
    } catch {}
  }, []);

  // Save preferences changes
  const updatePreference = <K extends keyof ExtensionPreferences>(
    key: K,
    val: ExtensionPreferences[K]
  ) => {
    const next = { ...preferences, [key]: val };
    setPreferences(next);
    try {
      localStorage.setItem('auzaar_preferences', JSON.stringify(next));
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({
          auzaar_preferences: next,
          toolbox_settings: next,
        });
        if (chrome.storage.sync) {
          chrome.storage.sync.set({ auzaar_preferences: next }).catch(() => {});
        }
      }
    } catch {}
    if (onPreferencesChange) {
      onPreferencesChange(next);
    }
  };

  // License key input formatting (XXXX-XXXX-XXXX-XXXX)
  const handleKeyInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (raw.length > 16) raw = raw.substring(0, 16);

    const parts = raw.match(/.{1,4}/g) || [];
    setInputLicenseKey(parts.join('-'));
  };

  // License Activation
  const handleActivate = async () => {
    if (!inputLicenseKey.trim()) {
      setActivationFeedback({
        type: 'error',
        message: 'Please enter a license key.',
      });
      return;
    }

    setIsActivating(true);
    setActivationFeedback(null);

    const result = await verifyAndActivateLicense(
      inputLicenseKey,
      licenseState.machineId
    );

    setIsActivating(false);

    if (result.success) {
      const nextState: LicenseState = {
        ...licenseState,
        status: 'active',
        plan: result.plan || 'lifetime',
        licenseKey: inputLicenseKey.trim().toUpperCase(),
        licenseInstanceId: result.licenseInstanceId,
        activatedAt: Date.now(),
      };
      setLicenseState(nextState);
      setInputLicenseKey('');
      setActivationFeedback({
        type: 'success',
        message: result.message,
      });

      try {
        localStorage.setItem('auzaar_license_state', JSON.stringify(nextState));
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
          chrome.storage.local.set({ auzaar_license_state: nextState });
          if (chrome.storage.sync) {
            chrome.storage.sync.set({ auzaar_license_state: nextState }).catch(() => {});
          }
        }
      } catch {}
    } else {
      setActivationFeedback({
        type: 'error',
        message: result.error || 'Failed to activate license. Please try again.',
      });
    }
  };

  // License Deactivation
  const handleDeactivate = () => {
    if (licenseState.licenseKey && licenseState.licenseInstanceId) {
      deactivateLicenseKey(licenseState.licenseKey, licenseState.licenseInstanceId).catch(() => {});
    }
    const nextState: LicenseState = {
      status: 'trial',
      plan: 'trial',
      machineId: licenseState.machineId,
      trial: licenseState.trial,
    };
    setLicenseState(nextState);
    setActivationFeedback({
      type: 'info',
      message: 'License deactivated on this device.',
    });

    try {
      localStorage.setItem('auzaar_license_state', JSON.stringify(nextState));
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ auzaar_license_state: nextState });
      }
    } catch {}
  };

  // Backup: Export Settings
  const handleExport = () => {
    const jsonStr = exportSettingsToJson(preferences, {
      licensePlan: licenseState.plan,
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
        setPreferences(next);
        try {
          localStorage.setItem('auzaar_preferences', JSON.stringify(next));
          if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            chrome.storage.local.set({ auzaar_preferences: next });
          }
        } catch {}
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

  // Status display calculations (Matches Screenshot 1: 'Trial · 23 hours remaining')
  const statusDisplay = formatStatusDisplay(licenseState);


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
      {/* Settings Modal Window matching Screenshots 1, 2, 3 */}
      <div
        style={{
          width: '100%',
          maxWidth: 920,
          height: 600,
          maxHeight: 'calc(100vh - 32px)',
          background: '#1c1c1f',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 65px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          color: '#f4f4f5',
          boxSizing: 'border-box',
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
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            background: '#1c1c1f',
            flexShrink: 0,
            userSelect: 'none',
          }}
        >
          {/* Left Title: Cog Icon + Settings */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Settings size={15} style={{ color: '#a1a1aa' }} />
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 600,
                color: '#f4f4f5',
                letterSpacing: '-0.01em',
              }}
            >
              Settings
            </span>
          </div>

          {/* Right Controls: Pin & Close X */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin modal' : 'Pin modal'}
                style={{
                  background: isPinned ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                  border: isPinned ? '1px solid rgba(56, 189, 248, 0.35)' : 'none',
                  color: isPinned ? '#38bdf8' : '#9ca3af',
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
                <Pin size={14} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
              </button>
            )}

            <button
              onClick={onClose}
              title="Close Settings (Esc)"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#9ca3af',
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
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#9ca3af';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ================= 2. TWO-COLUMN SPLIT ================= */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* ================= LEFT NAVIGATION COLUMN ================= */}
          <div
            style={{
              width: 220,
              flexShrink: 0,
              background: '#1c1c1f',
              borderRight: '1px solid rgba(255, 255, 255, 0.06)',
              padding: '12px 8px',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              overflowY: 'auto',
              boxSizing: 'border-box',
            }}
          >
            {/* General Section */}
            <div>
              <div
                style={{
                  fontSize: 11.5,
                  fontWeight: 500,
                  color: '#71717a',
                  padding: '4px 10px 6px',
                  letterSpacing: '0.01em',
                }}
              >
                General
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
                      activeTab === 'account' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                    color: activeTab === 'account' ? '#ffffff' : '#a1a1aa',
                    fontSize: 13,
                    fontWeight: activeTab === 'account' ? 600 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'account') {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                      e.currentTarget.style.color = '#ffffff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'account') {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#a1a1aa';
                    }
                  }}
                >
                  <User
                    size={16}
                    style={{
                      color: activeTab === 'account' ? '#38bdf8' : '#a1a1aa',
                      flexShrink: 0,
                    }}
                  />
                  <span>Account</span>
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
                      activeTab === 'appearance' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                    color: activeTab === 'appearance' ? '#ffffff' : '#a1a1aa',
                    fontSize: 13,
                    fontWeight: activeTab === 'appearance' ? 600 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'appearance') {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                      e.currentTarget.style.color = '#ffffff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'appearance') {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#a1a1aa';
                    }
                  }}
                >
                  <LayoutGrid
                    size={16}
                    style={{
                      color: activeTab === 'appearance' ? '#38bdf8' : '#a1a1aa',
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
                      activeTab === 'backup' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                    color: activeTab === 'backup' ? '#ffffff' : '#a1a1aa',
                    fontSize: 13,
                    fontWeight: activeTab === 'backup' ? 600 : 400,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== 'backup') {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                      e.currentTarget.style.color = '#ffffff';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== 'backup') {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#a1a1aa';
                    }
                  }}
                >
                  <HardDrive
                    size={16}
                    style={{
                      color: activeTab === 'backup' ? '#38bdf8' : '#a1a1aa',
                      flexShrink: 0,
                    }}
                  />
                  <span>Backup</span>
                </button>
              </div>
            </div>


          </div>

          {/* ================= RIGHT CONTENT AREA ================= */}
          <div
            style={{
              flex: 1,
              background: '#19191c',
              padding: '24px 28px',
              overflowY: 'auto',
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {/* ================= VIEW: ACCOUNT (Screenshot 1) ================= */}
            {activeTab === 'account' && (
              <>
                {/* 1. Status Card */}
                <div
                  style={{
                    background: '#212124',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 12,
                    padding: '18px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#f4f4f5' }}>
                      {statusDisplay.title}
                    </div>
                    {statusDisplay.isLicensed ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 7,
                          fontSize: 13,
                          color: '#e4e4e7',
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
                    ) : (
                      <div style={{ fontSize: 13, color: '#a1a1aa', marginTop: 4 }}>
                        {statusDisplay.subtitle}
                      </div>
                    )}
                  </div>

                  {/* If NOT licensed: show "✨ Get lifetime" button */}
                  {!statusDisplay.isLicensed ? (
                    <button
                      onClick={() => {
                        openPricingPage(AUZAAR_PRICING_URL);
                      }}
                      title="Get Lifetime Access"
                      aria-label="Get Lifetime Access"
                      style={{
                        height: 34,
                        borderRadius: 9999,
                        background: '#ffffff',
                        border: 'none',
                        color: '#18181b',
                        fontSize: 12.5,
                        fontWeight: 600,
                        padding: '0 16px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
                        transition: 'all 0.15s ease',
                        flexShrink: 0,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.45)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.35)';
                      }}
                    >
                      <Sparkles size={13} />
                      <span>Get lifetime</span>
                    </button>
                  ) : (
                    /* If licensed: show Lifetime Member badge instead of Get Lifetime button */
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        height: 32,
                        padding: '0 14px',
                        borderRadius: 9999,
                        background: 'rgba(34, 197, 94, 0.1)',
                        border: '1px solid rgba(34, 197, 94, 0.28)',
                        color: '#4ade80',
                        fontSize: 12.5,
                        fontWeight: 600,
                        letterSpacing: '0.02em',
                        flexShrink: 0,
                      }}
                    >
                      <Sparkles size={13} style={{ color: '#4ade80' }} />
                      <span>
                        {licenseState.plan === 'lifetime'
                          ? 'Lifetime Member'
                          : `${licenseState.plan.charAt(0).toUpperCase() + licenseState.plan.slice(1)} Member`}
                      </span>
                    </div>
                  )}
                </div>

                {/* 2. License Key Card */}
                <div
                  style={{
                    background: '#212124',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 12,
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 12,
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#f4f4f5' }}>
                    License key
                  </div>

                  {licenseState.status === 'active' ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        background: 'rgba(34, 197, 94, 0.07)',
                        border: '1px solid rgba(34, 197, 94, 0.25)',
                        borderRadius: 9,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div
                          style={{
                            width: 26,
                            height: 26,
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 2px 6px rgba(34, 197, 94, 0.35)',
                            flexShrink: 0,
                          }}
                        >
                          <Check size={14} strokeWidth={2.5} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontSize: 13.5,
                              fontWeight: 600,
                              color: '#f4f4f5',
                              fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace",
                              letterSpacing: '0.04em',
                            }}
                          >
                            {licenseState.licenseKey || 'AUZR-••••-••••-PASS'}
                          </div>
                          <div
                            style={{
                              fontSize: 11.5,
                              color: '#86efac',
                              marginTop: 2,
                              fontWeight: 500,
                            }}
                          >
                            {licenseState.plan === 'lifetime'
                              ? 'Active Lifetime License · All 47 Tools Unlocked'
                              : `Active ${licenseState.plan.charAt(0).toUpperCase() + licenseState.plan.slice(1)} License`}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={handleDeactivate}
                        title="Deactivate license on this device"
                        style={{
                          height: 30,
                          borderRadius: 9999,
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          color: '#f87171',
                          fontSize: 12,
                          fontWeight: 500,
                          padding: '0 12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          flexShrink: 0,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(239, 68, 68, 0.14)';
                          e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.35)';
                          e.currentTarget.style.color = '#ef4444';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                          e.currentTarget.style.color = '#f87171';
                        }}
                      >
                        <LogOut size={12} />
                        <span>Deactivate</span>
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input
                        type="text"
                        placeholder="XXXX-XXXX-XXXX-XXXX"
                        value={inputLicenseKey}
                        onChange={handleKeyInputChange}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleActivate();
                        }}
                        style={{
                          flex: 1,
                          height: 36,
                          background: '#18181b',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: 8,
                          padding: '0 12px',
                          fontSize: 13,
                          color: '#ffffff',
                          fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                          letterSpacing: '0.05em',
                          outline: 'none',
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.5)';
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                        }}
                      />

                      <button
                        onClick={handleActivate}
                        disabled={isActivating}
                        style={{
                          height: 36,
                          borderRadius: 9999,
                          background: isActivating
                            ? 'rgba(255, 255, 255, 0.04)'
                            : 'rgba(255, 255, 255, 0.08)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          color: '#e4e4e7',
                          fontSize: 13,
                          fontWeight: 500,
                          padding: '0 18px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          cursor: isActivating ? 'not-allowed' : 'pointer',
                          transition: 'all 0.15s ease',
                          flexShrink: 0,
                        }}
                        onMouseEnter={(e) => {
                          if (!isActivating) {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                            e.currentTarget.style.color = '#ffffff';
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isActivating) {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                            e.currentTarget.style.color = '#e4e4e7';
                          }
                        }}
                      >
                        {isActivating ? (
                          <Loader2 size={13} style={{ animation: 'auzaar-spin 1s linear infinite' }} />
                        ) : (
                          <Check size={13} />
                        )}
                        <span>{isActivating ? 'Verifying...' : 'Activate'}</span>
                      </button>
                    </div>
                  )}

                  {/* Feedback Notification with Dismiss */}
                  {activationFeedback && (
                    <div
                      style={{
                        fontSize: 12,
                        padding: '8px 12px',
                        borderRadius: 6,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background:
                          activationFeedback.type === 'success'
                            ? 'rgba(34, 197, 94, 0.1)'
                            : activationFeedback.type === 'info'
                            ? 'rgba(56, 189, 248, 0.1)'
                            : 'rgba(239, 68, 68, 0.1)',
                        color:
                          activationFeedback.type === 'success'
                            ? '#4ade80'
                            : activationFeedback.type === 'info'
                            ? '#38bdf8'
                            : '#f87171',
                        border:
                          activationFeedback.type === 'success'
                            ? '1px solid rgba(34, 197, 94, 0.25)'
                            : activationFeedback.type === 'info'
                            ? '1px solid rgba(56, 189, 248, 0.25)'
                            : '1px solid rgba(239, 68, 68, 0.25)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        {activationFeedback.type === 'success' ? (
                          <Check size={13} strokeWidth={2.5} />
                        ) : (
                          <AlertCircle size={13} strokeWidth={2} />
                        )}
                        <span>{activationFeedback.message}</span>
                      </div>
                      <button
                        onClick={() => setActivationFeedback(null)}
                        aria-label="Dismiss notification"
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'inherit',
                          opacity: 0.7,
                          cursor: 'pointer',
                          padding: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.opacity = '1';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.opacity = '0.7';
                        }}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ================= VIEW: APPEARANCE (Screenshot 2) ================= */}
            {activeTab === 'appearance' && (
              <div
                style={{
                  background: '#212124',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 12,
                  padding: '8px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Row 1: Theme [ Dark | Light ] */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '16px 0',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
                    Theme
                  </div>

                  <div
                    style={{
                      background: 'rgba(0, 0, 0, 0.35)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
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
                            background: isActive ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                            color: isActive ? '#ffffff' : '#71717a',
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
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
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
                              ? `0 0 0 2px #212124, 0 0 0 4px ${color.hex}`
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
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
                    Sidebar position
                  </div>

                  <div
                    style={{
                      background: 'rgba(0, 0, 0, 0.35)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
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
                            background: isActive ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                            color: isActive ? '#ffffff' : '#71717a',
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
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
                    Sidebar icon size
                  </div>

                  <div
                    style={{
                      background: 'rgba(0, 0, 0, 0.35)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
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
                            background: isActive ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                            color: isActive ? '#ffffff' : '#71717a',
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

            {/* ================= VIEW: BACKUP (Screenshot 3) ================= */}
            {activeTab === 'backup' && (
              <div
                style={{
                  background: '#212124',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 12,
                  padding: '8px 20px',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Row 1: Export settings (Screenshot 3: 📥 Export) */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '18px 0',
                    borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                  }}
                >
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
                    Export settings
                  </div>

                  <button
                    onClick={handleExport}
                    style={{
                      height: 32,
                      borderRadius: 9999,
                      background: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      color: '#e4e4e7',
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
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                      e.currentTarget.style.color = '#ffffff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                      e.currentTarget.style.color = '#e4e4e7';
                    }}
                  >
                    <Download size={13} />
                    <span>Export</span>
                  </button>
                </div>

                {/* Row 2: Import settings (Screenshot 3: 📤 Import + Overwrites matching values...) */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '18px 0',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
                      Import settings
                    </div>
                    <div style={{ fontSize: 12.5, color: '#a1a1aa', marginTop: 4 }}>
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
                        background: 'rgba(255, 255, 255, 0.06)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        color: '#e4e4e7',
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
                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                        e.currentTarget.style.color = '#ffffff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                        e.currentTarget.style.color = '#e4e4e7';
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
