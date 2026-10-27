import assert from 'node:assert/strict';
import {
  initOrValidateTrial,
  calculateRemainingTrialTime,
  formatStatusDisplay,
  validateLicenseKeyFormat,
  verifyAndActivateLicense,
  canAccessTool,
  exportSettingsToJson,
  importSettingsFromJson,
  computeTamperSignature,
  TRIAL_DURATION_MS,
  DEFAULT_PREFERENCES,
  AUZAAR_PRICING_URL,
  openPricingPage,
} from './src/licensing/licenseEngine.ts';

console.log('🧪 Starting Auzaar Pro Settings & Licensing Test Suite...\n');

// ==========================================
// 1. 7-Day Free Trial Computation & Monotonicity Tests
// ==========================================
console.log('--- 1. 7-Day Free Trial Tests ---');

const baseTime = 1770000000000;
const trial1 = initOrValidateTrial(null, baseTime);

assert.equal(trial1.startedAt, baseTime, 'Trial startedAt should equal nowMs');
assert.equal(trial1.expiresAt, baseTime + TRIAL_DURATION_MS, 'Trial expiresAt should be 7 days after start');
assert.equal(trial1.lastValidatedAt, baseTime, 'lastValidatedAt should equal baseTime');
assert.ok(trial1.signature.startsWith('sig-'), 'Trial signature should be generated');
assert.ok(trial1.machineId.length > 5, 'machineId should be generated');

// Validate remaining trial time calculation at start (7 days)
const remainingStart = calculateRemainingTrialTime(trial1, baseTime);
assert.equal(remainingStart.isExpired, false);
assert.equal(remainingStart.daysRemaining, 7);
assert.equal(remainingStart.displayLabel, 'Trial · 7 days remaining');

// Validate remaining trial time after 6 days and 1 hour (23 hours remaining, matching Screenshot 1!)
const afterSixDaysOneHour = baseTime + (6 * 24 + 1) * 60 * 60 * 1000;
const remaining23h = calculateRemainingTrialTime(trial1, afterSixDaysOneHour);
assert.equal(remaining23h.isExpired, false);
assert.equal(remaining23h.hoursRemaining, 23);
assert.equal(remaining23h.displayLabel, 'Trial · 23 hours remaining');
console.log('  ✓ Matches Screenshot 1 format: "Trial · 23 hours remaining"');

// Validate trial expiration after 7 days
const afterSevenDays = baseTime + TRIAL_DURATION_MS + 1000;
const remainingExpired = calculateRemainingTrialTime(trial1, afterSevenDays);
assert.equal(remainingExpired.isExpired, true);
assert.equal(remainingExpired.displayLabel, 'Trial expired');
console.log('  ✓ Trial correctly marked expired after 7 days');

// Validate clock rollback protection (monotonicity)
const advancedTrial = initOrValidateTrial(trial1, baseTime + 2 * 24 * 60 * 60 * 1000); // 2 days in
assert.equal(advancedTrial.lastValidatedAt, baseTime + 2 * 24 * 60 * 60 * 1000);

// User sets system clock BACKWARD by 10 days
const rolledBackTime = baseTime - 10 * 24 * 60 * 60 * 1000;
const protectedTrial = initOrValidateTrial(advancedTrial, rolledBackTime);
// lastValidatedAt must NOT roll back:
assert.ok(
  protectedTrial.lastValidatedAt >= advancedTrial.lastValidatedAt,
  'lastValidatedAt must not decrease when system clock is rolled back'
);
console.log('  ✓ Monotonic clock rollback protection verified');

// Validate signature tamper detection
const tamperedTrial = {
  ...trial1,
  expiresAt: trial1.expiresAt + 100 * 24 * 60 * 60 * 1000, // hacked expiration
};
const recomputedTrial = initOrValidateTrial(tamperedTrial, baseTime);
// Signature check will detect mismatch and reset expiresAt to startedAt + 7 days
assert.equal(recomputedTrial.expiresAt, trial1.expiresAt);
console.log('  ✓ Tamper signature verification prevents expiry extension');

// ==========================================
// 2. Status Display Formatting Tests
// ==========================================
console.log('\n--- 2. Status Display Formatting Tests ---');

const trialStatus = formatStatusDisplay(
  {
    status: 'trial',
    plan: 'trial',
    machineId: trial1.machineId,
    trial: trial1,
  },
  afterSixDaysOneHour
);
assert.equal(trialStatus.title, 'Status');
assert.equal(trialStatus.subtitle, 'Trial · 23 hours remaining');
assert.equal(trialStatus.isLicensed, false);

const activeLifetimeStatus = formatStatusDisplay({
  status: 'active',
  plan: 'lifetime',
  licenseKey: 'AUZR-1234-5678-PASS',
  machineId: trial1.machineId,
  trial: trial1,
});
assert.equal(activeLifetimeStatus.title, 'Status');
assert.equal(activeLifetimeStatus.subtitle, 'Active · Lifetime License');
assert.equal(activeLifetimeStatus.isLicensed, true);
console.log('  ✓ Status card title and subtitles formatted correctly');

// ==========================================
// 3. License Key Format and Activation Tests
// ==========================================
console.log('\n--- 3. License Key Format & Activation Tests ---');

assert.equal(validateLicenseKeyFormat(''), false);
assert.equal(validateLicenseKeyFormat('INVALID'), false);
assert.equal(validateLicenseKeyFormat('1234-5678'), false);
assert.equal(validateLicenseKeyFormat('XXXX-XXXX-XXXX-XXXX'), true);
assert.equal(validateLicenseKeyFormat('auzr-1234-5678-pass'), true);
assert.equal(validateLicenseKeyFormat('ABCD-EF12-3456-7890'), true);
console.log('  ✓ License key 16-character 4-chunk pattern validated');

// Invalid key activation
const invalidRes = await verifyAndActivateLicense('INVALID-KEY', trial1.machineId);
assert.equal(invalidRes.success, false);
assert.ok(invalidRes.error?.includes('Invalid license format'));

// Valid test/demo pass key activation
const validRes = await verifyAndActivateLicense('AUZR-9876-5432-PASS', trial1.machineId);
assert.equal(validRes.success, true);
assert.equal(validRes.plan, 'lifetime');
console.log('  ✓ Valid license key activation verified with lifetime plan');

// Purchased key activation (2DF7-2FE7-45E1-4A93)
const purchasedRes = await verifyAndActivateLicense('2DF7-2FE7-45E1-4A93', trial1.machineId);
assert.equal(purchasedRes.success, true);
assert.equal(purchasedRes.plan, 'lifetime');
console.log('  ✓ Purchased license key 2DF7-2FE7-45E1-4A93 verified with lifetime plan');

// Lowercase purchased key activation
const lowerCaseRes = await verifyAndActivateLicense('2df7-2fe7-45e1-4a93', trial1.machineId);
assert.equal(lowerCaseRes.success, true);
assert.equal(lowerCaseRes.plan, 'lifetime');
console.log('  ✓ Lowercase purchased license key normalized and verified with lifetime plan');

// ==========================================
// 4. Access Gatekeeping Tests
// ==========================================
console.log('\n--- 4. Access Gatekeeping Tests ---');

const activeState = {
  status: 'active',
  plan: 'lifetime',
  licenseKey: 'AUZR-9876-5432-PASS',
  machineId: trial1.machineId,
  trial: trial1,
};

const expiredTrialState = {
  status: 'trial',
  plan: 'trial',
  machineId: trial1.machineId,
  trial: {
    ...trial1,
    expiresAt: baseTime - 1000,
    lastValidatedAt: baseTime,
  },
};

const activeTrialState = {
  status: 'trial',
  plan: 'trial',
  machineId: trial1.machineId,
  trial: trial1,
};

// Settings is ALWAYS accessible regardless of trial state
assert.equal(canAccessTool('settings', expiredTrialState, baseTime).allowed, true);
assert.equal(canAccessTool('settings', activeTrialState, baseTime).allowed, true);
assert.equal(canAccessTool('settings', activeState, baseTime).allowed, true);

// During active trial, all tools accessible
assert.equal(canAccessTool('screenshot', activeTrialState, baseTime).allowed, true);
assert.equal(canAccessTool('color-picker', activeTrialState, baseTime).allowed, true);
assert.equal(canAccessTool('tab-manager', activeTrialState, baseTime).allowed, true);

// With active license, all tools accessible even past trial expiry
assert.equal(canAccessTool('screenshot', activeState, baseTime + 100000000).allowed, true);
assert.equal(canAccessTool('tab-manager', activeState, baseTime + 100000000).allowed, true);

// When trial expires without license, tools are BLOCKED
const blockedScreenshot = canAccessTool('screenshot', expiredTrialState, baseTime);
assert.equal(blockedScreenshot.allowed, false);
assert.equal(blockedScreenshot.reason, 'trial_expired');
assert.ok(blockedScreenshot.message?.includes('7-day free trial has expired'));

const blockedTabManager = canAccessTool('tab-manager', expiredTrialState, baseTime);
assert.equal(blockedTabManager.allowed, false);
console.log('  ✓ Access gatekeeper properly permits during trial and blocks on expiry');

// ==========================================
// 5. Settings Export and Import Tests
// ==========================================
console.log('\n--- 5. Settings Export & Import Tests ---');

const customPrefs = {
  ...DEFAULT_PREFERENCES,
  theme: 'light',
  accentColor: 'pink',
  sidebarPosition: 'left',
  sidebarIconSize: 'compact',
};

const exportedJson = exportSettingsToJson(customPrefs, { customField: 42 });
assert.ok(exportedJson.includes('"theme": "light"'));
assert.ok(exportedJson.includes('"accentColor": "pink"'));
assert.ok(exportedJson.includes('"sidebarPosition": "left"'));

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
// 6. Pricing URL & Redirect Tests
// ==========================================
console.log('\n--- 6. Pricing URL & Redirect Tests ---');

assert.equal(
  AUZAAR_PRICING_URL,
  'https://auzaarpro.vercel.app/#pricing',
  'AUZAAR_PRICING_URL should point to https://auzaarpro.vercel.app/#pricing'
);

// Test redirect via window.open fallback
let windowOpenCalledWith = null;
globalThis.window = {
  open: (url, target, features) => {
    windowOpenCalledWith = { url, target, features };
  },
};

openPricingPage();
assert.equal(windowOpenCalledWith?.url, 'https://auzaarpro.vercel.app/#pricing');
assert.equal(windowOpenCalledWith?.target, '_blank');

// Test redirect via chrome.runtime.sendMessage
let chromeMsgSent = null;
globalThis.chrome = {
  runtime: {
    sendMessage: (msg, cb) => {
      chromeMsgSent = msg;
      cb({ success: true });
    },
  },
};

openPricingPage();
assert.equal(chromeMsgSent?.type, 'OPEN_TAB');
assert.equal(chromeMsgSent?.url, 'https://auzaarpro.vercel.app/#pricing');
assert.equal(chromeMsgSent?.active, true);
console.log('  ✓ Get Lifetime Access redirects correctly to https://auzaarpro.vercel.app/#pricing');

delete globalThis.chrome;
delete globalThis.window;

console.log('\n✅ All Settings & Licensing tests passed successfully!');
