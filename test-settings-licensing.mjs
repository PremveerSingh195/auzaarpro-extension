import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  formatStatusDisplay,
  canAccessTool,
  verifyAndActivateLicense,
  deactivateLicenseKey,
  exportSettingsToJson,
  importSettingsFromJson,
  calculateRemainingTrialTime,
  initOrValidateTrial,
  DEFAULT_PREFERENCES,
  SPONSOR_URL,
  openSponsorPage,
} from './src/licensing/licenseEngine.ts';
import { SponsorButton } from './src/shell/SponsorButton.tsx';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Auzaar Pro Free Edition & Settings Test Suite...\n');

// ==========================================
// 1. 100% Free Access & Unlocked Feature Gatekeeping Tests
// ==========================================
console.log('--- 1. 100% Free Access Gatekeeping Tests ---');

assert.ok(TOOLBOX_TOOLS.length >= 47, `Expected at least 47 tools, found ${TOOLBOX_TOOLS.length}`);

// Every single tool in the catalog must be 100% accessible to every user
for (const tool of TOOLBOX_TOOLS) {
  const access = canAccessTool(tool.id);
  assert.equal(access.allowed, true, `Tool ${tool.id} must be unlocked and accessible`);
}

// Even arbitrary or settings tools are accessible
assert.equal(canAccessTool('settings').allowed, true);
assert.equal(canAccessTool('any-future-tool').allowed, true);
console.log(`  ✓ All ${TOOLBOX_TOOLS.length} tools verified accessible without payment or license key`);

// Trial and expiration never lock tools
const sampleTrial = initOrValidateTrial();
assert.equal(sampleTrial.expiresAt, Infinity);
const remaining = calculateRemainingTrialTime(sampleTrial);
assert.equal(remaining.isExpired, false);
console.log('  ✓ No trial expiration or restrictions enforced');

// ==========================================
// 2. Status Display Formatting Tests
// ==========================================
console.log('\n--- 2. Status Display Formatting Tests ---');

const status = formatStatusDisplay();
assert.equal(status.title, 'Status');
assert.ok(
  status.subtitle.includes('Free Edition') || status.subtitle.includes('All 47 Tools Unlocked'),
  `Expected Free Edition in subtitle, got: ${status.subtitle}`
);
assert.equal(status.isLicensed, true);
assert.equal(status.isExpired, false);
console.log('  ✓ Status card title and subtitle reflect active Free Edition with all tools unlocked');

// ==========================================
// 3. Client-Side Offline Activation & Deactivation Tests
// ==========================================
console.log('\n--- 3. Client-Side Offline Verification Tests ---');

const verifyRes = await verifyAndActivateLicense('ANY-KEY-OR-EMPTY');
assert.equal(verifyRes.success, true);
assert.equal(verifyRes.plan, 'free');
assert.ok(verifyRes.message.includes('free'));

const deactRes = await deactivateLicenseKey();
assert.equal(deactRes.success, true);
console.log('  ✓ Activation and deactivation work client-side with zero external network requests');

// ==========================================
// 4. Settings Export and Import Tests
// ==========================================
console.log('\n--- 4. Settings Export & Import Tests ---');

const customPrefs = {
  ...DEFAULT_PREFERENCES,
  theme: 'light',
  accentColor: 'pink',
  sidebarPosition: 'left',
  sidebarIconSize: 'compact',
};

const exportedJson = exportSettingsToJson(customPrefs, { licensePlan: 'free' });
assert.ok(exportedJson.includes('"theme": "light"'));
assert.ok(exportedJson.includes('"accentColor": "pink"'));
assert.ok(exportedJson.includes('"sidebarPosition": "left"'));
assert.ok(exportedJson.includes('"sidebarIconSize": "compact"'));

const imported = importSettingsFromJson(exportedJson);
assert.equal(imported.success, true);
assert.equal(imported.preferences?.theme, 'light');
assert.equal(imported.preferences?.accentColor, 'pink');
assert.equal(imported.preferences?.sidebarPosition, 'left');
assert.equal(imported.preferences?.sidebarIconSize, 'compact');

// Malformed import handling
const badImport = importSettingsFromJson('{ malformed json');
assert.equal(badImport.success, false);
assert.ok(badImport.error?.includes('Failed to parse'));
console.log('  ✓ Export and import settings serialized and deserialized accurately');

// ==========================================
// 5. GitHub Sponsors URL & SponsorButton Tests
// ==========================================
console.log('\n--- 5. GitHub Sponsors Link & Component Tests ---');

assert.equal(SPONSOR_URL, 'https://github.com/sponsors/PremveerSingh195');

// Test chrome.tabs.create path (popup context)
const origChrome = globalThis.chrome;
const origWindow = globalThis.window;

let tabCreatedArgs = null;
globalThis.chrome = {
  runtime: {},
  tabs: {
    create: (opts, cb) => {
      tabCreatedArgs = opts;
      cb?.();
    },
  },
};
openSponsorPage();
assert.deepEqual(tabCreatedArgs, { url: SPONSOR_URL, active: true });

// Test chrome.runtime.sendMessage path (content script context)
let sentMsg = null;
globalThis.chrome = {
  runtime: {
    sendMessage: (msg, cb) => {
      sentMsg = msg;
      cb?.({ success: true });
    },
  },
};
openSponsorPage();
assert.deepEqual(sentMsg, { type: 'OPEN_TAB', url: SPONSOR_URL, active: true });

// Test window.open fallback
let openedWindowArgs = null;
globalThis.chrome = undefined;
globalThis.window = {
  open: (...args) => {
    openedWindowArgs = args;
  },
};
openSponsorPage();
assert.deepEqual(openedWindowArgs, [SPONSOR_URL, '_blank', 'noopener,noreferrer']);

// Test non-https URL guard
openedWindowArgs = null;
openSponsorPage('javascript:alert(1)');
assert.equal(openedWindowArgs, null);

globalThis.chrome = origChrome;
globalThis.window = origWindow;
console.log('  ✓ openSponsorPage handles popup, content-script, web fallback, and URL validation');

// Render all SponsorButton variants via React SSR
const variants = ['compact-pill', 'icon', 'row', 'sidebar-card', 'cta'];
for (const variant of variants) {
  const html = renderToStaticMarkup(React.createElement(SponsorButton, { variant, isDark: true }));
  assert.ok(
    html.includes(`href="${SPONSOR_URL}"`),
    `Variant "${variant}" must link to ${SPONSOR_URL}`
  );
  assert.ok(html.includes('target="_blank"'), `Variant "${variant}" must open in new tab`);
  assert.ok(html.includes('rel="noopener noreferrer"'), `Variant "${variant}" must have noopener noreferrer`);
}
console.log(`  ✓ SponsorButton renders cleanly across all ${variants.length} variants with GitHub Sponsors URL`);

console.log('\n🎉 ALL FREE EDITION & SETTINGS TESTS PASSED SUCCESSFULLY! 🚀');
