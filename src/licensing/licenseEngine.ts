import {
  LicenseState,
  TrialState,
  LicensePlan,
  ExtensionPreferences,
  AccentColor,
} from './types';

export const TRIAL_DURATION_DAYS = 7;
export const TRIAL_DURATION_MS = TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000;
export const SPONSOR_URL = 'https://github.com/sponsors/PremveerSingh195';

/**
 * Opens the GitHub Sponsors page in a new browser tab.
 * Works across popup pages (chrome.tabs), content scripts (background OPEN_TAB),
 * and standard web/test environments (window.open).
 */
export function openSponsorPage(url: string = SPONSOR_URL): void {
  if (!url || !url.startsWith('https://')) return;

  try {
    if (typeof chrome !== 'undefined' && chrome.tabs?.create) {
      chrome.tabs.create({ url, active: true }, () => {
        if (chrome.runtime?.lastError && typeof window !== 'undefined') {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      });
      return;
    }

    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'OPEN_TAB', url, active: true }, (res) => {
        if (chrome.runtime?.lastError || res?.error) {
          if (typeof window !== 'undefined') {
            window.open(url, '_blank', 'noopener,noreferrer');
          }
        }
      });
      return;
    }
  } catch {
    // Fall back to window.open if Chrome extension APIs are unavailable
  }

  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export const DEFAULT_PREFERENCES: ExtensionPreferences = {
  theme: 'dark',
  accentColor: 'blue',
  sidebarPosition: 'right',
  sidebarIconSize: 'default',
  autoCopy: true,
  autoDownload: true,
  screenshotFormat: 'png',
  screenshotQuality: 90,
};

export const ACCENT_COLOR_MAP: Record<AccentColor, { hex: string; name: string }> = {
  purple: { hex: '#a78bfa', name: 'Purple' },
  blue: { hex: '#38bdf8', name: 'Blue' },
  green: { hex: '#34d399', name: 'Green' },
  pink: { hex: '#f472b6', name: 'Pink' },
  yellow: { hex: '#fbbf24', name: 'Yellow' },
  orange: { hex: '#fb923c', name: 'Orange' },
};

/**
 * Generate an anonymous device identifier.
 */
export function generateMachineId(): string {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch {}
  return 'mid-' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
}

/**
 * Compute an integrity checksum. Kept for backward compatibility.
 */
export function computeTamperSignature(
  machineId: string,
  startedAt: number,
  expiresAt: number
): string {
  const payload = `auzaar-pro-free:${machineId}:${startedAt}:${expiresAt}:free-salt`;
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    const char = payload.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'sig-' + Math.abs(hash).toString(36);
}

/**
 * State initialization for Auzaar Pro.
 * In the free edition, access never expires and all features are unlocked.
 */
export function initOrValidateTrial(
  existing?: Partial<TrialState> | null,
  nowMs = Date.now()
): TrialState {
  const machineId = existing?.machineId || generateMachineId();
  return {
    startedAt: existing?.startedAt || nowMs,
    expiresAt: Infinity,
    lastValidatedAt: nowMs,
    machineId,
    signature: computeTamperSignature(machineId, existing?.startedAt || nowMs, Infinity),
  };
}

/**
 * Calculates remaining trial time.
 * In the free edition, trial never expires.
 */
export function calculateRemainingTrialTime(
  trial?: TrialState,
  nowMs = Date.now()
): {
  isExpired: boolean;
  remainingMs: number;
  daysRemaining: number;
  hoursRemaining: number;
  displayLabel: string;
} {
  return {
    isExpired: false,
    remainingMs: Infinity,
    daysRemaining: Infinity,
    hoursRemaining: Infinity,
    displayLabel: 'Free Edition · Unrestricted',
  };
}

/**
 * Formats status label for Account view in Settings.
 * Displays that Auzaar Pro is 100% free with all tools unlocked.
 */
export function formatStatusDisplay(
  licenseState?: Partial<LicenseState>,
  nowMs = Date.now()
): { title: string; subtitle: string; isLicensed: boolean; isExpired: boolean } {
  return {
    title: 'Status',
    subtitle: 'Free Edition · All 47 Tools Unlocked',
    isLicensed: true,
    isExpired: false,
  };
}

/**
 * Validates license key string format. Kept for backward compatibility.
 */
export function validateLicenseKeyFormat(key: string): boolean {
  if (!key) return false;
  const trimmed = key.trim().toUpperCase();
  const pattern16 = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
  return pattern16.test(trimmed);
}

/**
 * Verifies license key.
 * All features are unlocked for free without requiring a server or payment.
 */
export async function verifyAndActivateLicense(
  rawKey?: string,
  machineId?: string
): Promise<{
  success: boolean;
  plan: LicensePlan;
  message: string;
  error?: string;
}> {
  return {
    success: true,
    plan: 'free',
    message: 'Auzaar Pro is 100% free for everyone! All tools are unlocked.',
  };
}

/**
 * Deactivates a license key. No-op for free edition.
 */
export async function deactivateLicenseKey(): Promise<{ success: boolean; message: string }> {
  return { success: true, message: 'All features remain free.' };
}

/**
 * Access gatekeeper for extension features.
 * Every tool is 100% free and accessible to every user without restrictions.
 */
export function canAccessTool(
  toolId?: string,
  licenseState?: Partial<LicenseState>,
  nowMs = Date.now()
): {
  allowed: boolean;
  reason?: 'trial_expired' | 'revoked' | 'unlicensed';
  message?: string;
} {
  return { allowed: true };
}

/**
 * Serializes preferences and backup data into formatted JSON.
 */
export function exportSettingsToJson(
  preferences: ExtensionPreferences,
  extraData?: Record<string, any>
): string {
  const exportPayload = {
    version: '1.2.4',
    exportedAt: new Date().toISOString(),
    preferences,
    ...extraData,
  };
  return JSON.stringify(exportPayload, null, 2);
}

/**
 * Parses and validates an uploaded backup file.
 */
export function importSettingsFromJson(
  jsonText: string
): { success: boolean; preferences?: Partial<ExtensionPreferences>; error?: string } {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') {
      return { success: false, error: 'Invalid backup file structure' };
    }

    const preferences = parsed.preferences || parsed;

    // Validate and sanitize supported properties
    const sanitized: Partial<ExtensionPreferences> = {};
    if (['dark', 'light'].includes(preferences.theme)) {
      sanitized.theme = preferences.theme;
    }
    if (['purple', 'blue', 'green', 'pink', 'yellow', 'orange'].includes(preferences.accentColor)) {
      sanitized.accentColor = preferences.accentColor;
    }
    if (['right', 'left', 'top', 'bottom'].includes(preferences.sidebarPosition)) {
      sanitized.sidebarPosition = preferences.sidebarPosition;
    }
    if (['compact', 'default', 'large'].includes(preferences.sidebarIconSize)) {
      sanitized.sidebarIconSize = preferences.sidebarIconSize;
    }

    return { success: true, preferences: sanitized };
  } catch (err: any) {
    return { success: false, error: 'Failed to parse JSON file: ' + err.message };
  }
}
