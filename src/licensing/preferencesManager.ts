/**
 * Auzaar Pro - Extension Preferences Manager
 * Manages reactive theme, accent color, sidebar position, and icon size preferences
 * across storage.local, storage.sync, localStorage, and React components.
 */

import { useState, useEffect } from 'react';
import {
  ExtensionPreferences,
  AccentColor,
  ThemePreference,
  SidebarPosition,
  SidebarIconSize,
} from './types';
import { DEFAULT_PREFERENCES, ACCENT_COLOR_MAP } from './licenseEngine';

export const STORAGE_PREFERENCES_KEY = 'auzaar_preferences';
export const LEGACY_TOOLBOX_KEY = 'toolbox_settings';

export function hexToRgba(hex: string, alpha: number): string {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface AppearanceTokens {
  theme: ThemePreference;
  isDark: boolean;
  accentColor: AccentColor;
  accentHex: string;
  accentAlpha: (alpha: number) => string;
  sidebarPosition: SidebarPosition;
  sidebarIconSize: SidebarIconSize;
  dimensions: {
    dockSize: number;
    btnSize: number;
    iconPixels: number;
    itemHeight: number;
    itemIconSize: number;
  };
  colors: {
    bgDock: string;
    bgCard: string;
    bgSubCard: string;
    bgPanel: string;
    bgContent: string;
    searchBg: string;
    border: string;
    borderSubtle: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    hoverBg: string;
    activeBg: string;
    activeBorder: string;
    segmentedTrackBg: string;
    segmentedActiveBg: string;
    segmentedActiveText: string;
    shadow: string;
  };
}

let inMemoryPreferences: ExtensionPreferences = (() => {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_PREFERENCES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return { ...DEFAULT_PREFERENCES, ...parsed };
        }
      }
    }
  } catch {}
  return { ...DEFAULT_PREFERENCES };
})();

const inMemorySubscribers = new Set<(prefs: ExtensionPreferences) => void>();

function notifySubscribers(prefs: ExtensionPreferences) {
  inMemorySubscribers.forEach((cb) => {
    try {
      cb(prefs);
    } catch {}
  });
}

// Listen for external Chrome storage changes
if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if ((area === 'local' || area === 'sync') && (changes[STORAGE_PREFERENCES_KEY]?.newValue || changes[LEGACY_TOOLBOX_KEY]?.newValue)) {
        const updated = changes[STORAGE_PREFERENCES_KEY]?.newValue || changes[LEGACY_TOOLBOX_KEY]?.newValue;
        if (updated && typeof updated === 'object') {
          const merged: ExtensionPreferences = { ...inMemoryPreferences, ...updated };
          inMemoryPreferences = merged;
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(STORAGE_PREFERENCES_KEY, JSON.stringify(merged));
            }
          } catch {}
          notifySubscribers(merged);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('auzaar_preferences_changed', { detail: merged }));
          }
        }
      }
    });
  } catch {}
}

/**
 * Initialize and load preferences from Chrome storage
 */
export async function loadPreferences(): Promise<ExtensionPreferences> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const res = await chrome.storage.local.get([STORAGE_PREFERENCES_KEY, LEGACY_TOOLBOX_KEY]);
      const stored = res[STORAGE_PREFERENCES_KEY] || res[LEGACY_TOOLBOX_KEY];
      if (stored && typeof stored === 'object') {
        inMemoryPreferences = { ...inMemoryPreferences, ...stored };
        try {
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(STORAGE_PREFERENCES_KEY, JSON.stringify(inMemoryPreferences));
          }
        } catch {}
        return inMemoryPreferences;
      }
    }
  } catch {}

  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_PREFERENCES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          inMemoryPreferences = { ...DEFAULT_PREFERENCES, ...parsed };
          return inMemoryPreferences;
        }
      }
    }
  } catch {}

  return inMemoryPreferences;
}

/**
 * Synchronous getter for zero-flicker React component initial state
 */
export function getPreferencesSync(): ExtensionPreferences {
  return { ...inMemoryPreferences };
}

/**
 * Save preferences across all storage layers and notify subscribers
 */
export async function savePreferences(
  prefs: ExtensionPreferences
): Promise<ExtensionPreferences> {
  const merged: ExtensionPreferences = { ...inMemoryPreferences, ...prefs };
  inMemoryPreferences = merged;

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_PREFERENCES_KEY, JSON.stringify(merged));
    }
  } catch {}

  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({
        [STORAGE_PREFERENCES_KEY]: merged,
        [LEGACY_TOOLBOX_KEY]: merged,
      });
    }
    if (typeof chrome !== 'undefined' && chrome.storage?.sync) {
      chrome.storage.sync.set({ [STORAGE_PREFERENCES_KEY]: merged }).catch(() => {});
    }
  } catch {}

  notifySubscribers(merged);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('auzaar_preferences_changed', { detail: merged })
    );
  }

  return merged;
}

/**
 * Update a specific preference key with atomic persistence
 */
export async function updatePreference<K extends keyof ExtensionPreferences>(
  key: K,
  val: ExtensionPreferences[K]
): Promise<ExtensionPreferences> {
  const next = { ...inMemoryPreferences, [key]: val };
  return savePreferences(next);
}

/**
 * Subscribe to real-time preference changes
 */
export function subscribeToPreferences(
  callback: (prefs: ExtensionPreferences) => void
): () => void {
  inMemorySubscribers.add(callback);

  const handler = (e: Event) => {
    const custom = e as CustomEvent<ExtensionPreferences>;
    if (custom.detail && typeof custom.detail === 'object') {
      callback(custom.detail);
    } else {
      callback(getPreferencesSync());
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('auzaar_preferences_changed', handler);
  }

  // Load from chrome.storage on initial subscribe
  loadPreferences().then(callback).catch(() => callback(getPreferencesSync()));

  return () => {
    inMemorySubscribers.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('auzaar_preferences_changed', handler);
    }
  };
}

/**
 * Custom React hook for preferences with instant zero-flicker sync
 */
export function usePreferences() {
  const [preferences, setPreferencesState] = useState<ExtensionPreferences>(getPreferencesSync);

  useEffect(() => {
    return subscribeToPreferences((updated) => {
      setPreferencesState(updated);
    });
  }, []);

  const update = <K extends keyof ExtensionPreferences>(
    key: K,
    val: ExtensionPreferences[K]
  ) => {
    updatePreference(key, val);
  };

  return {
    preferences,
    updatePreference: update,
    savePreferences,
    tokens: getAppearanceTokens(preferences),
  };
}

/**
 * Resolves exact hex color for an accent color key
 */
export function getAccentHex(color?: AccentColor): string {
  if (color && ACCENT_COLOR_MAP[color]) {
    return ACCENT_COLOR_MAP[color].hex;
  }
  return ACCENT_COLOR_MAP.blue.hex;
}

/**
 * Compute reactive UI tokens based on user preferences
 */
export function getAppearanceTokens(prefs?: ExtensionPreferences): AppearanceTokens {
  const preferences = prefs || inMemoryPreferences;
  const isDark = preferences.theme === 'dark';
  const accentHex = getAccentHex(preferences.accentColor);

  const dockSize =
    preferences.sidebarIconSize === 'compact'
      ? 44
      : preferences.sidebarIconSize === 'large'
      ? 62
      : 52;

  const btnSize =
    preferences.sidebarIconSize === 'compact'
      ? 32
      : preferences.sidebarIconSize === 'large'
      ? 46
      : 38;

  const iconPixels =
    preferences.sidebarIconSize === 'compact'
      ? 15
      : preferences.sidebarIconSize === 'large'
      ? 22
      : 18;

  const itemHeight =
    preferences.sidebarIconSize === 'compact'
      ? 28
      : preferences.sidebarIconSize === 'large'
      ? 38
      : 32;

  const itemIconSize =
    preferences.sidebarIconSize === 'compact'
      ? 13.5
      : preferences.sidebarIconSize === 'large'
      ? 18
      : 15;

  return {
    theme: preferences.theme,
    isDark,
    accentColor: preferences.accentColor,
    accentHex,
    accentAlpha: (alpha: number) => hexToRgba(accentHex, alpha),
    sidebarPosition: preferences.sidebarPosition,
    sidebarIconSize: preferences.sidebarIconSize,
    dimensions: {
      dockSize,
      btnSize,
      iconPixels,
      itemHeight,
      itemIconSize,
    },
    colors: {
      bgDock: isDark ? '#121316' : '#ffffff',
      bgCard: isDark ? '#1c1c1f' : '#ffffff',
      bgSubCard: isDark ? '#212124' : '#f8fafc',
      bgPanel: isDark ? '#18181b' : '#ffffff',
      bgContent: isDark ? '#19191c' : '#f1f5f9',
      searchBg: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f8fafc',
      border: isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0',
      borderSubtle: isDark ? 'rgba(255, 255, 255, 0.05)' : '#f1f5f9',
      textPrimary: isDark ? '#f8fafc' : '#0f172a',
      textSecondary: isDark ? '#94a3b8' : '#64748b',
      textMuted: isDark ? '#71717a' : '#94a3b8',
      hoverBg: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
      activeBg: `${accentHex}25`,
      activeBorder: `${accentHex}66`,
      segmentedTrackBg: isDark ? 'rgba(0, 0, 0, 0.35)' : '#f1f5f9',
      segmentedActiveBg: isDark ? 'rgba(255, 255, 255, 0.12)' : '#ffffff',
      segmentedActiveText: isDark ? '#ffffff' : '#0f172a',
      shadow: isDark
        ? '0 20px 48px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.05)'
        : '0 20px 48px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.04)',
    },
  };
}
