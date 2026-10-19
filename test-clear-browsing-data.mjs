import assert from 'assert';
import fs from 'fs';
import {
  BROWSING_DATA_CATEGORIES,
  DEFAULT_SELECTED_CATEGORIES,
  TIME_RANGE_OPTIONS,
  getTimeRangeCutoff,
  getTimeRangeLabel,
  partitionCategories,
  formatConfirmationSummary,
} from './src/tools/clear-browsing-data/browsingDataEngine.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Clear Browsing Data Tool Unit Tests...\n');

let totalTests = 0;
let passedTests = 0;

function runTest(suiteName, testName, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ ${testName}`);
    passedTests++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${suiteName} -> ${testName}`);
    console.error(err);
    process.exit(1);
  }
}

// ========================================================
// 1. Tool Registry & Manifest Permissions
// ========================================================
console.log('--- 1. Registry & Manifest Permissions ---');

runTest('Registry', 'clear-browsing-data is registered in TOOLBOX_TOOLS with correct metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'clear-browsing-data');
  assert.ok(tool, 'clear-browsing-data tool must exist in registry');
  assert.strictEqual(tool.name, 'Clear Browsing Data');
  assert.strictEqual(tool.category, 'Productivity');
  assert.strictEqual(tool.accentColor, '#f43f5e');
  assert.strictEqual(
    tool.description,
    'This site or all · time range · 11 categories'
  );
  assert.strictEqual(tool.status, 'active');
  assert.strictEqual(tool.badge, 'New');
  assert.strictEqual(tool.shortcut, '⌥⇧C');
});

runTest('Manifest', 'manifest.json includes browsingData permission', () => {
  const manifest = JSON.parse(fs.readFileSync('./public/manifest.json', 'utf8'));
  assert.ok(
    manifest.permissions.includes('browsingData'),
    'manifest.json must contain browsingData permission'
  );
});

// ========================================================
// 2. Categories & Default Selections
// ========================================================
console.log('--- 2. Categories & Default Selections ---');

runTest('Categories', 'defines exactly 11 browsing data categories matching screenshot', () => {
  assert.strictEqual(BROWSING_DATA_CATEGORIES.length, 11);
  const expectedKeys = [
    'cache',
    'cookies',
    'localStorage',
    'indexedDB',
    'cacheStorage',
    'serviceWorkers',
    'history',
    'downloads',
    'formData',
    'passwords',
    'fileSystems',
  ];
  assert.deepStrictEqual(
    BROWSING_DATA_CATEGORIES.map((c) => c.key),
    expectedKeys
  );
});

runTest('Categories', 'Cache is marked as isGlobalOnly', () => {
  const cacheCat = BROWSING_DATA_CATEGORIES.find((c) => c.key === 'cache');
  assert.ok(cacheCat);
  assert.strictEqual(cacheCat.isGlobalOnly, true);
});

runTest('Defaults', 'defaults top 6 developer categories to true, rest to false', () => {
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.cache, true);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.cookies, true);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.localStorage, true);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.indexedDB, true);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.cacheStorage, true);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.serviceWorkers, true);

  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.history, false);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.downloads, false);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.formData, false);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.passwords, false);
  assert.strictEqual(DEFAULT_SELECTED_CATEGORIES.fileSystems, false);
});

// ========================================================
// 3. Time Range Cutoff Calculations
// ========================================================
console.log('--- 3. Time Range Cutoffs ---');

runTest('TimeRange', 'calculates accurate millisecond cutoffs', () => {
  const fixedNow = 1700000000000;

  // Last hour (1 hour = 3600000 ms)
  const hourCutoff = getTimeRangeCutoff('last-hour', fixedNow);
  assert.strictEqual(hourCutoff, fixedNow - 3600000);

  // Last 24 hours (24 * 3600000 = 86400000 ms)
  const dayCutoff = getTimeRangeCutoff('last-24h', fixedNow);
  assert.strictEqual(dayCutoff, fixedNow - 86400000);

  // Last 7 days (7 * 86400000 = 604800000 ms)
  const weekCutoff = getTimeRangeCutoff('last-7d', fixedNow);
  assert.strictEqual(weekCutoff, fixedNow - 604800000);

  // Last 30 days (30 * 86400000 = 2592000000 ms)
  const monthCutoff = getTimeRangeCutoff('last-30d', fixedNow);
  assert.strictEqual(monthCutoff, fixedNow - 2592000000);

  // All time (0)
  const allCutoff = getTimeRangeCutoff('all-time', fixedNow);
  assert.strictEqual(allCutoff, 0);
});

runTest('TimeRange', 'returns correct human readable labels', () => {
  assert.strictEqual(getTimeRangeLabel('last-hour'), 'Last hour');
  assert.strictEqual(getTimeRangeLabel('last-24h'), 'Last 24 hours');
  assert.strictEqual(getTimeRangeLabel('last-7d'), 'Last 7 days');
  assert.strictEqual(getTimeRangeLabel('last-30d'), 'Last 30 days');
  assert.strictEqual(getTimeRangeLabel('all-time'), 'All time');
});

// ========================================================
// 4. API Category Partitioning
// ========================================================
console.log('--- 4. API Category Partitioning ---');

runTest('Partition', 'partitions origin-supported vs global-only categories for Chrome API compliance', () => {
  const sampleSelection = {
    cache: true,
    cookies: true,
    localStorage: true,
    indexedDB: false,
    cacheStorage: false,
    serviceWorkers: false,
    history: true,
    downloads: false,
    formData: false,
    passwords: false,
    fileSystems: true,
  };

  const { originSupported, globalOnly } = partitionCategories(sampleSelection);

  // Origin supported: cookies, localStorage, fileSystems
  assert.strictEqual(originSupported.cookies, true);
  assert.strictEqual(originSupported.localStorage, true);
  assert.strictEqual(originSupported.fileSystems, true);
  assert.strictEqual(originSupported.cache, undefined);
  assert.strictEqual(originSupported.history, undefined);

  // Global only: cache, history
  assert.strictEqual(globalOnly.cache, true);
  assert.strictEqual(globalOnly.history, true);
  assert.strictEqual(globalOnly.cookies, undefined);
  assert.strictEqual(globalOnly.localStorage, undefined);
});

// ========================================================
// 5. Confirmation Summary Generator
// ========================================================
console.log('--- 5. Confirmation Summary Generator ---');

runTest('Summary', 'formats clean confirmation summary for this-site scope', () => {
  const summary = formatConfirmationSummary(
    'this-site',
    'www.thehindu.com',
    'last-hour',
    DEFAULT_SELECTED_CATEGORIES
  );

  assert.strictEqual(summary.selectedCount, 6);
  assert.strictEqual(summary.scopeLabel, 'www.thehindu.com');
  assert.strictEqual(summary.timeRangeLabel, 'Last hour');
  assert.deepStrictEqual(summary.labels, [
    'Cache',
    'Cookies',
    'Local storage',
    'IndexedDB',
    'Cache Storage',
    'Service workers',
  ]);
});

runTest('Summary', 'formats clean confirmation summary for all-sites scope', () => {
  const customSelection = {
    ...DEFAULT_SELECTED_CATEGORIES,
    history: true,
  };
  const summary = formatConfirmationSummary(
    'all-sites',
    'www.thehindu.com',
    'all-time',
    customSelection
  );

  assert.strictEqual(summary.selectedCount, 7);
  assert.strictEqual(summary.scopeLabel, 'All Websites');
  assert.strictEqual(summary.timeRangeLabel, 'All time');
  assert.ok(summary.labels.includes('History'));
});

console.log(`\n🎉 All ${passedTests}/${totalTests} Clear Browsing Data tests passed successfully!`);
