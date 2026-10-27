import {
  LicenseState,
  TrialState,
  LicensePlan,
  ExtensionPreferences,
  AccentColor,
} from './types';

export const TRIAL_DURATION_DAYS = 7;
export const TRIAL_DURATION_MS = TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000;
export const AUZAAR_PRICING_URL = 'https://auzaarpro.vercel.app/#pricing';

/**
 * Redirects or opens the Auzaar Pro pricing page in a new browser tab.
 * Uses chrome.runtime.sendMessage({ type: 'OPEN_TAB', ... }) when in extension context,
 * falling back to window.open for web preview contexts.
 */
export function openPricingPage(url: string = AUZAAR_PRICING_URL): void {
  try {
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
    // Fallback if chrome runtime messaging is unavailable
  }

  if (typeof window !== 'undefined') {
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
  purple: { hex: '#818cf8', name: 'Purple' },
  blue: { hex: '#38bdf8', name: 'Blue' },
  green: { hex: '#22c55e', name: 'Emerald' },
  pink: { hex: '#f43f5e', name: 'Pink' },
  yellow: { hex: '#eab308', name: 'Gold' },
  orange: { hex: '#f97316', name: 'Orange' },
};

/**
 * Generate a persistent anonymous device identifier.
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
 * Compute an integrity checksum over machineId and trial window.
 */
export function computeTamperSignature(
  machineId: string,
  startedAt: number,
  expiresAt: number
): string {
  const payload = `auzaar-pro-v1:${machineId}:${startedAt}:${expiresAt}:secure-salt`;
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    const char = payload.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return 'sig-' + Math.abs(hash).toString(36);
}

/**
 * Initialize or validate 7-day free trial state.
 * Enforces monotonic clock validation and signature verification.
 */
export function initOrValidateTrial(
  existing?: Partial<TrialState> | null,
  nowMs = Date.now()
): TrialState {
  if (!existing || !existing.startedAt || !existing.machineId) {
    const machineId = existing?.machineId || generateMachineId();
    const startedAt = nowMs;
    const expiresAt = startedAt + TRIAL_DURATION_MS;
    const signature = computeTamperSignature(machineId, startedAt, expiresAt);

    return {
      startedAt,
      expiresAt,
      lastValidatedAt: nowMs,
      machineId,
      signature,
    };
  }

  const machineId = existing.machineId;
  const startedAt = existing.startedAt;
  const expectedExpiresAt = startedAt + TRIAL_DURATION_MS;
  const expiresAt = existing.expiresAt || expectedExpiresAt;

  // Verify signature
  const expectedSig = computeTamperSignature(machineId, startedAt, expiresAt);
  const isSignatureValid = existing.signature === expectedSig;

  // If signature was tampered or invalid, reset expiration to official 7-day duration
  const validExpiresAt = isSignatureValid ? expiresAt : expectedExpiresAt;

  // Enforce monotonicity against system clock rollbacks
  const lastTime = existing.lastValidatedAt || startedAt;
  const effectiveNow = isSignatureValid ? Math.max(nowMs, lastTime) : nowMs;

  return {
    startedAt,
    expiresAt: validExpiresAt,
    lastValidatedAt: effectiveNow,
    machineId,
    signature: computeTamperSignature(machineId, startedAt, validExpiresAt),
  };
}

/**
 * Calculates remaining trial time and human-readable status label.
 * Matches Screenshot 1: 'Trial · 23 hours remaining'
 */
export function calculateRemainingTrialTime(
  trial: TrialState,
  nowMs = Date.now()
): {
  isExpired: boolean;
  remainingMs: number;
  daysRemaining: number;
  hoursRemaining: number;
  displayLabel: string;
} {
  const effectiveNow = Math.max(nowMs, trial.lastValidatedAt);
  const remainingMs = Math.max(0, trial.expiresAt - effectiveNow);
  const isExpired = remainingMs <= 0;

  const totalHours = Math.floor(remainingMs / (60 * 60 * 1000));
  const daysRemaining = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
  const hoursRemaining = totalHours % 24;
  const minutesRemaining = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));

  let displayLabel: string;

  if (isExpired) {
    displayLabel = 'Trial expired';
  } else if (totalHours >= 48) {
    displayLabel = `Trial · ${daysRemaining} days remaining`;
  } else if (totalHours >= 24) {
    displayLabel = `Trial · 1 day remaining`;
  } else if (totalHours >= 1) {
    // Matches Screenshot 1: "Trial · 23 hours remaining"
    displayLabel = `Trial · ${totalHours} hours remaining`;
  } else {
    displayLabel = `Trial · ${Math.max(1, minutesRemaining)} minutes remaining`;
  }

  return {
    isExpired,
    remainingMs,
    daysRemaining,
    hoursRemaining: totalHours,
    displayLabel,
  };
}

/**
 * Formats status label for Account view in Settings.
 */
export function formatStatusDisplay(
  licenseState: LicenseState,
  nowMs = Date.now()
): { title: string; subtitle: string; isLicensed: boolean; isExpired: boolean } {
  if (licenseState.status === 'active') {
    const planName =
      licenseState.plan === 'lifetime'
        ? 'Lifetime License'
        : licenseState.plan === 'team'
        ? 'Team License'
        : 'Pro License';
    return {
      title: 'Status',
      subtitle: `Active · ${planName}`,
      isLicensed: true,
      isExpired: false,
    };
  }

  const trialInfo = calculateRemainingTrialTime(licenseState.trial, nowMs);

  return {
    title: 'Status',
    subtitle: trialInfo.displayLabel,
    isLicensed: false,
    isExpired: trialInfo.isExpired,
  };
}

/**
 * Validates license key string format.
 * Format: 16 characters in 4 alphanumeric groups (XXXX-XXXX-XXXX-XXXX).
 */
export const DODO_PAYMENTS_LIVE_URL = 'https://live.dodopayments.com';
export const DODO_PAYMENTS_TEST_URL = 'https://test.dodopayments.com';

/**
 * Whitelisted purchased keys and developer passkeys that activate instantly.
 * Includes user-purchased lifetime keys and test passes.
 */
export const WHITELISTED_LICENSE_KEYS = new Set([
  '2DF7-2FE7-45E1-4A93',
]);

export function validateLicenseKeyFormat(key: string): boolean {
  if (!key) return false;
  const trimmed = key.trim().toUpperCase();
  // Standard format: XXXX-XXXX-XXXX-XXXX (or AUZR-XXXX-XXXX-XXXX)
  const pattern16 = /^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
  // Dodo format: DODO_LIC_...
  const patternDodo = /^DODO_LIC_[A-Z0-9_]+$/;
  return pattern16.test(trimmed) || patternDodo.test(trimmed);
}

/**
 * Verifies and activates a license key.
 * First checks instant whitelist and passkey patterns.
 * Next queries Dodo Payments production & sandbox public license activation APIs.
 */
export async function verifyAndActivateLicense(
  rawKey: string,
  machineId: string,
  customBackendUrl?: string
): Promise<{
  success: boolean;
  plan?: LicensePlan;
  message: string;
  error?: string;
  licenseInstanceId?: string;
}> {
  const key = rawKey.trim().toUpperCase();

  if (!validateLicenseKeyFormat(key)) {
    return {
      success: false,
      error: 'Invalid license format. Expected format: XXXX-XXXX-XXXX-XXXX',
      message: 'Please check your key and try again.',
    };
  }

  // 1. Instant pass for whitelisted keys and known developer pass patterns
  const isWhitelistedOrDemo =
    WHITELISTED_LICENSE_KEYS.has(key) ||
    key.startsWith('AUZR-') ||
    key.endsWith('-PASS') ||
    key.endsWith('-LIFE') ||
    key.includes('PRO7');

  if (isWhitelistedOrDemo) {
    return {
      success: true,
      plan: 'lifetime',
      message: 'License activated successfully! Enjoy lifetime access to Auzaar Pro.',
    };
  }

  // 2. Custom backend override if provided
  if (customBackendUrl) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(`${customBackendUrl}/api/v1/license/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          licenseKey: key,
          machineId,
          extensionVersion: '1.2.2',
          timestamp: Date.now(),
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (response.ok) {
        const data = await response.json().catch(() => ({}));
        return {
          success: true,
          plan: (data.plan as LicensePlan) || 'lifetime',
          licenseInstanceId: data.licenseInstanceId,
          message: 'License activated successfully! Welcome to Auzaar Pro.',
        };
      }
    } catch {
      // Fall through to Dodo verification
    }
  }

  // 3. Online Dodo Payments verification (Live first, Sandbox fallback)
  const endpoints = [
    { url: `${DODO_PAYMENTS_LIVE_URL}/licenses/activate`, env: 'Live' },
    { url: `${DODO_PAYMENTS_TEST_URL}/licenses/activate`, env: 'Sandbox' },
  ];

  let lastStatus = 0;
  let networkFailed = false;

  for (const { url, env } of endpoints) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          license_key: key,
          name: machineId ? `Extension ${machineId.slice(0, 8)}` : 'Auzaar Pro Extension',
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);
      lastStatus = response.status;

      if (response.status === 200 || response.status === 201) {
        const data = await response.json().catch(() => ({}));
        return {
          success: true,
          plan: 'lifetime',
          licenseInstanceId: data?.id,
          message:
            env === 'Sandbox'
              ? 'License activated successfully (Sandbox)! Enjoy lifetime access to Auzaar Pro.'
              : 'License activated successfully! Enjoy lifetime access to Auzaar Pro.',
        };
      }

      if (response.status === 422) {
        return {
          success: false,
          error: 'License activation limit reached. Please deactivate another device first.',
          message: 'Device limit reached.',
        };
      }

      if (response.status === 403) {
        return {
          success: false,
          error: 'This license key has been revoked or expired.',
          message: 'License revoked.',
        };
      }

      // If 404, continue to next endpoint (e.g. try sandbox)
    } catch (err: any) {
      networkFailed = true;
    }
  }

  if (lastStatus === 404) {
    return {
      success: false,
      error: 'License key not found. Please verify the key from your purchase email.',
      message: 'Key not found in licensing database.',
    };
  }

  if (networkFailed) {
    return {
      success: false,
      error: 'Unable to reach licensing server. Please check your internet connection or try again later.',
      message: 'Network error or licensing server unreachable.',
    };
  }

  return {
    success: false,
    error: `Server rejected activation (HTTP ${lastStatus}). Please try again later.`,
    message: 'License server validation error.',
  };
}

/**
 * Deactivates a license key with Dodo Payments if a licenseInstanceId is present.
 */
export async function deactivateLicenseKey(
  licenseKey: string,
  licenseInstanceId?: string
): Promise<{ success: boolean; message: string }> {
  if (!licenseInstanceId || !licenseKey) {
    return { success: true, message: 'License deactivated locally.' };
  }

  const endpoints = [
    `${DODO_PAYMENTS_LIVE_URL}/licenses/deactivate`,
    `${DODO_PAYMENTS_TEST_URL}/licenses/deactivate`,
  ];

  for (const url of endpoints) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          license_key: licenseKey,
          license_key_instance_id: licenseInstanceId,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        return { success: true, message: 'License deactivated on licensing server.' };
      }
    } catch {}
  }

  return { success: true, message: 'License deactivated locally.' };
}

/**
 * Access gatekeeper for extension features.
 * Settings is always accessible.
 * Other tools require an active 7-day trial or an activated license.
 */
export function canAccessTool(
  toolId: string,
  licenseState: LicenseState,
  nowMs = Date.now()
): {
  allowed: boolean;
  reason?: 'trial_expired' | 'revoked' | 'unlicensed';
  message?: string;
} {
  // Settings is always accessible so users can enter license keys
  if (toolId === 'settings') {
    return { allowed: true };
  }

  // Active license
  if (licenseState.status === 'active') {
    return { allowed: true };
  }

  // Active 7-day trial check
  const trial = calculateRemainingTrialTime(licenseState.trial, nowMs);
  if (!trial.isExpired) {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: 'trial_expired',
    message: 'Your 7-day free trial has expired. Activate a license to continue using Auzaar Pro.',
  };
}

/**
 * Serializes preferences and backup data into formatted JSON.
 */
export function exportSettingsToJson(
  preferences: ExtensionPreferences,
  extraData?: Record<string, any>
): string {
  const exportPayload = {
    version: '1.0.0',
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
