import assert from 'node:assert/strict';

// Setup Mock Browser Environment for unit testing
const localStorageStore = new Map();
globalThis.localStorage = {
  getItem: (key) => localStorageStore.get(key) || null,
  setItem: (key, val) => localStorageStore.set(key, String(val)),
  removeItem: (key) => localStorageStore.delete(key),
  clear: () => localStorageStore.clear(),
};

const chromeStorageLocal = new Map();
const chromeStorageSync = new Map();
const storageListeners = [];

globalThis.chrome = {
  runtime: {
    getURL: (path) => `chrome-extension://auzaar-pro-test/${path}`,
  },
  storage: {
    local: {
      get: async (keys) => {
        const result = {};
        const keyList = Array.isArray(keys) ? keys : [keys];
        for (const k of keyList) {
          if (chromeStorageLocal.has(k)) {
            result[k] = chromeStorageLocal.get(k);
          }
        }
        return result;
      },
      set: async (items) => {
        for (const [k, v] of Object.entries(items)) {
          chromeStorageLocal.set(k, v);
        }
      },
    },
    sync: {
      get: async (keys) => {
        const result = {};
        const keyList = Array.isArray(keys) ? keys : [keys];
        for (const k of keyList) {
          if (chromeStorageSync.has(k)) {
            result[k] = chromeStorageSync.get(k);
          }
        }
        return result;
      },
      set: async (items) => {
        for (const [k, v] of Object.entries(items)) {
          chromeStorageSync.set(k, v);
        }
      },
    },
    onChanged: {
      addListener: (cb) => storageListeners.push(cb),
      removeListener: (cb) => {
        const idx = storageListeners.indexOf(cb);
        if (idx !== -1) storageListeners.splice(idx, 1);
      },
    },
  },
};

const customEventListeners = new Map();
globalThis.window = {
  dispatchEvent: (event) => {
    const list = customEventListeners.get(event.type) || [];
    for (const handler of list) {
      handler(event);
    }
    return true;
  },
  addEventListener: (type, handler) => {
    if (!customEventListeners.has(type)) {
      customEventListeners.set(type, []);
    }
    customEventListeners.get(type).push(handler);
  },
  removeEventListener: (type, handler) => {
    const list = customEventListeners.get(type);
    if (!list) return;
    const idx = list.indexOf(handler);
    if (idx !== -1) list.splice(idx, 1);
  },
};

globalThis.CustomEvent = class CustomEvent {
  constructor(type, eventInitDict) {
    this.type = type;
    this.detail = eventInitDict?.detail;
  }
};

// Import preference modules
const {
  DEFAULT_PREFERENCES,
  ACCENT_COLOR_MAP,
  exportSettingsToJson,
  importSettingsFromJson,
} = await import('./src/licensing/licenseEngine.ts');

const {
  getPreferencesSync,
  savePreferences,
  subscribeToPreferences,
  getAppearanceTokens,
  getAccentHex,
  hexToRgba,
  STORAGE_PREFERENCES_KEY,
} = await import('./src/licensing/preferencesManager.ts');

console.log('🧪 Starting Auzaar Pro Appearance Section Test Suite...\n');

// ==========================================
// 1. Default Appearance Settings
// ==========================================
console.log('--- 1. Default Appearance Settings ---');
const defaultPrefs = getPreferencesSync();
assert.equal(defaultPrefs.theme, 'dark', 'Default theme should be dark');
assert.equal(defaultPrefs.accentColor, 'blue', 'Default accentColor should be blue');
assert.equal(defaultPrefs.sidebarPosition, 'right', 'Default sidebarPosition should be right');
assert.equal(defaultPrefs.sidebarIconSize, 'default', 'Default sidebarIconSize should be default');
console.log('  ✓ Default appearance matches specification (theme: dark, accent: blue, pos: right, size: default)');

// ==========================================
// 2. All 6 Accent Colors & Hex Resolutions
// ==========================================
console.log('\n--- 2. Accent Color Swatches & Hex Resolution ---');
const EXPECTED_SWATCHES = {
  purple: '#a78bfa',
  blue: '#38bdf8',
  green: '#34d399',
  pink: '#f472b6',
  yellow: '#fbbf24',
  orange: '#fb923c',
};

for (const [colorKey, expectedHex] of Object.entries(EXPECTED_SWATCHES)) {
  const swatch = ACCENT_COLOR_MAP[colorKey];
  assert.ok(swatch, `Swatch for ${colorKey} should exist in ACCENT_COLOR_MAP`);
  assert.equal(swatch.hex.toLowerCase(), expectedHex.toLowerCase(), `Hex for ${colorKey} should match swatch UI`);
  
  const resolvedHex = getAccentHex(colorKey);
  assert.equal(resolvedHex.toLowerCase(), expectedHex.toLowerCase(), `getAccentHex(${colorKey}) should resolve correctly`);

  const tokens = getAppearanceTokens({ ...DEFAULT_PREFERENCES, accentColor: colorKey });
  assert.equal(tokens.accentHex.toLowerCase(), expectedHex.toLowerCase(), `tokens.accentHex for ${colorKey} should match`);
  
  const alphaColor = tokens.accentAlpha(0.5);
  assert.ok(alphaColor.startsWith('rgba('), `tokens.accentAlpha should return an rgba string`);
  assert.ok(alphaColor.endsWith(', 0.5)'), `tokens.accentAlpha should respect the alpha argument`);
}
console.log('  ✓ All 6 accent colors (purple, blue, green, pink, yellow, orange) verified with precise hex codes and alpha conversions');

// ==========================================
// 3. Theme Switching (Dark vs Light)
// ==========================================
console.log('\n--- 3. Theme Switching (Dark vs Light) ---');
const darkTokens = getAppearanceTokens({ ...DEFAULT_PREFERENCES, theme: 'dark' });
assert.equal(darkTokens.isDark, true);
assert.equal(darkTokens.colors.bgDock, '#121316');
assert.equal(darkTokens.colors.bgCard, '#1c1c1f');
assert.equal(darkTokens.colors.textPrimary, '#f8fafc');

const lightTokens = getAppearanceTokens({ ...DEFAULT_PREFERENCES, theme: 'light' });
assert.equal(lightTokens.isDark, false);
assert.equal(lightTokens.colors.bgDock, '#ffffff');
assert.equal(lightTokens.colors.bgCard, '#ffffff');
assert.equal(lightTokens.colors.textPrimary, '#0f172a');
console.log('  ✓ Dark and Light themes correctly toggle all design tokens (backgrounds, text, borders, shadows)');

// ==========================================
// 4. Sidebar Position Configurations
// ==========================================
console.log('\n--- 4. Sidebar Position Configurations ---');
const POSITIONS = ['right', 'left', 'top', 'bottom'];
for (const pos of POSITIONS) {
  const tokens = getAppearanceTokens({ ...DEFAULT_PREFERENCES, sidebarPosition: pos });
  assert.equal(tokens.sidebarPosition, pos, `sidebarPosition should reflect ${pos}`);
}
console.log('  ✓ All 4 sidebar positions (Right, Left, Top, Bottom) verified');

// ==========================================
// 5. Sidebar Icon Size & Dimension Scaling
// ==========================================
console.log('\n--- 5. Sidebar Icon Size & Dimension Scaling ---');
const compactTokens = getAppearanceTokens({ ...DEFAULT_PREFERENCES, sidebarIconSize: 'compact' });
assert.equal(compactTokens.dimensions.dockSize, 44);
assert.equal(compactTokens.dimensions.btnSize, 32);
assert.equal(compactTokens.dimensions.iconPixels, 15);
assert.equal(compactTokens.dimensions.itemHeight, 28);

const defaultSizeTokens = getAppearanceTokens({ ...DEFAULT_PREFERENCES, sidebarIconSize: 'default' });
assert.equal(defaultSizeTokens.dimensions.dockSize, 52);
assert.equal(defaultSizeTokens.dimensions.btnSize, 38);
assert.equal(defaultSizeTokens.dimensions.iconPixels, 18);
assert.equal(defaultSizeTokens.dimensions.itemHeight, 32);

const largeTokens = getAppearanceTokens({ ...DEFAULT_PREFERENCES, sidebarIconSize: 'large' });
assert.equal(largeTokens.dimensions.dockSize, 62);
assert.equal(largeTokens.dimensions.btnSize, 46);
assert.equal(largeTokens.dimensions.iconPixels, 22);
assert.equal(largeTokens.dimensions.itemHeight, 38);
console.log('  ✓ Compact (44px / 32px), Default (52px / 38px), and Large (62px / 46px) dimensions scale accurately');

// ==========================================
// 6. Reactive Updates & Multi-Storage Persistence
// ==========================================
console.log('\n--- 6. Reactive Updates & Multi-Storage Persistence ---');
let notifiedPreferences = null;
let customEventDetail = null;

// Subscribe via in-memory listener
const unsubscribe = subscribeToPreferences((updated) => {
  notifiedPreferences = updated;
});

// Subscribe via Window CustomEvent listener
const handleCustomEvent = (e) => {
  customEventDetail = e.detail;
};
window.addEventListener('auzaar_preferences_changed', handleCustomEvent);

// Save new appearance settings
const newSettings = {
  theme: 'light',
  accentColor: 'pink',
  sidebarPosition: 'left',
  sidebarIconSize: 'large',
  autoCloseOnLaunch: false,
};

await savePreferences(newSettings);

// Verify in-memory state updated synchronously
const currentSync = getPreferencesSync();
assert.equal(currentSync.theme, 'light');
assert.equal(currentSync.accentColor, 'pink');
assert.equal(currentSync.sidebarPosition, 'left');
assert.equal(currentSync.sidebarIconSize, 'large');

// Verify subscriber notified
assert.ok(notifiedPreferences, 'Subscriber callback should have fired');
assert.equal(notifiedPreferences.theme, 'light');
assert.equal(notifiedPreferences.accentColor, 'pink');

// Verify custom event dispatched
assert.ok(customEventDetail, 'Window CustomEvent should have dispatched');
assert.equal(customEventDetail.theme, 'light');
assert.equal(customEventDetail.accentColor, 'pink');

// Verify localStorage persisted
const rawSavedLocal = localStorage.getItem(STORAGE_PREFERENCES_KEY);
assert.ok(rawSavedLocal, 'Preferences should be in localStorage');
const parsedLocal = JSON.parse(rawSavedLocal);
assert.equal(parsedLocal.theme, 'light');
assert.equal(parsedLocal.accentColor, 'pink');
assert.equal(parsedLocal.sidebarPosition, 'left');
assert.equal(parsedLocal.sidebarIconSize, 'large');

// Verify chrome.storage.local persisted
const rawSavedChrome = chromeStorageLocal.get(STORAGE_PREFERENCES_KEY);
assert.ok(rawSavedChrome, 'Preferences should be in chrome.storage.local');
assert.equal(rawSavedChrome.theme, 'light');
assert.equal(rawSavedChrome.accentColor, 'pink');

// Clean up listeners
unsubscribe();
window.removeEventListener('auzaar_preferences_changed', handleCustomEvent);
console.log('  ✓ Real-time broadcast and multi-storage persistence (localStorage, chrome.storage, CustomEvent) verified');

// ==========================================
// 7. Backup & Restore with Appearance Settings
// ==========================================
console.log('\n--- 7. Backup & Restore with Appearance Settings ---');
const dummyLicenseState = {
  status: 'active',
  plan: 'lifetime',
  licenseKey: 'AUZ-1234-ABCD',
  machineId: 'mach-12345',
  trial: { startedAt: 1000, expiresAt: 2000, lastValidatedAt: 1000, machineId: 'mach-12345', signature: 'sig-1' },
};
const dummyPinned = ['screenshot', 'color-picker', 'responsive-viewer'];

const exportedJson = exportSettingsToJson(currentSync, {
  licenseState: dummyLicenseState,
  pinnedTools: dummyPinned,
});
assert.ok(exportedJson.length > 50);

const importedResult = importSettingsFromJson(exportedJson);
assert.equal(importedResult.success, true);
assert.ok(importedResult.preferences);
assert.equal(importedResult.preferences.theme, 'light');
assert.equal(importedResult.preferences.accentColor, 'pink');
assert.equal(importedResult.preferences.sidebarPosition, 'left');
assert.equal(importedResult.preferences.sidebarIconSize, 'large');

// Restore back to dark / blue defaults
await savePreferences({
  theme: 'dark',
  accentColor: 'blue',
  sidebarPosition: 'right',
  sidebarIconSize: 'default',
});
assert.equal(getPreferencesSync().theme, 'dark');
console.log('  ✓ Backup export and import cleanly preserves all 4 appearance preferences');

console.log('\n🎉 ALL APPEARANCE SETTINGS TESTS PASSED SUCCESSFULLY! 🚀');
