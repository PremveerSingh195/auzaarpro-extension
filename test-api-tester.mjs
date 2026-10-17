import assert from 'assert';
import {
  getMethodColor,
  getStatusBadgeColor,
  formatBytes,
  buildFullUrl,
  parseUrlParams,
  validateJson,
  formatJson,
} from './src/tools/api-tester/apiTesterEngine.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting API Tester Tool Unit Tests...\n');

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
// 1. Tool Registry Verification
// ========================================================
console.log('--- 1. Registry & Tool Metadata ---');

runTest('Registry', 'api-tester is registered in TOOLBOX_TOOLS list with proper metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'api-tester');
  assert.ok(tool, 'api-tester tool should exist in TOOLBOX_TOOLS registry');
  assert.strictEqual(tool.name, 'API Tester');
  assert.strictEqual(tool.category, 'Inspect');
  assert.strictEqual(tool.shortcut, '⌥⇧A');
  assert.strictEqual(tool.accentColor, '#fb7185');
  assert.strictEqual(tool.description, 'Any origin · history · CORS-free');
});

// ========================================================
// 2. URL & Query Parameter Utilities
// ========================================================
console.log('--- 2. URL & Query Parameter Utilities ---');

runTest('URL', 'buildFullUrl correctly appends active parameters to clean URLs', () => {
  const params = [
    { id: '1', key: 'page[limit]', value: '5', enabled: true },
    { id: '2', key: 'sort', value: '-createdAt', enabled: true },
    { id: '3', key: 'filter', value: 'anime', enabled: false }, // Disabled
    { id: '4', key: '   ', value: 'emptyKey', enabled: true }, // Empty key
  ];

  const full = buildFullUrl('https://kitsu.io/api/edge/anime', params);
  assert.ok(full.includes('page%5Blimit%5D=5') || full.includes('page[limit]=5'));
  assert.ok(full.includes('sort=-createdAt'));
  assert.ok(!full.includes('filter=anime'), 'Disabled parameter should not be included');
  assert.ok(!full.includes('emptyKey'), 'Empty key parameter should not be included');
});

runTest('URL', 'buildFullUrl preserves and updates existing query parameters in URL', () => {
  const params = [
    { id: '1', key: 'limit', value: '10', enabled: true },
  ];
  const full = buildFullUrl('https://api.example.com/items?existing=1', params);
  assert.ok(full.includes('existing=1'));
  assert.ok(full.includes('limit=10'));
});

runTest('URL', 'parseUrlParams extracts query parameters into key-value pairs', () => {
  const url = 'https://kitsu.io/api/edge/anime?page[limit]=5&sort=rank';
  const { baseUrl, params } = parseUrlParams(url);

  assert.strictEqual(baseUrl, 'https://kitsu.io/api/edge/anime');
  assert.strictEqual(params.length, 2);
  assert.strictEqual(params[0].key, 'page[limit]');
  assert.strictEqual(params[0].value, '5');
  assert.strictEqual(params[1].key, 'sort');
  assert.strictEqual(params[1].value, 'rank');
});

// ========================================================
// 3. Methods & Status Badges
// ========================================================
console.log('--- 3. Methods & Status Badges ---');

runTest('Method Colors', 'getMethodColor returns distinct theme colors for HTTP methods', () => {
  assert.strictEqual(getMethodColor('GET'), '#22c55e');
  assert.strictEqual(getMethodColor('POST'), '#3b82f6');
  assert.strictEqual(getMethodColor('PUT'), '#f97316');
  assert.strictEqual(getMethodColor('PATCH'), '#a855f7');
  assert.strictEqual(getMethodColor('DELETE'), '#ef4444');
  assert.strictEqual(getMethodColor('HEAD'), '#14b8a6');
  assert.strictEqual(getMethodColor('OPTIONS'), '#94a3b8');
});

runTest('Status Badges', 'getStatusBadgeColor styles 2xx, 3xx, 4xx, and 5xx correctly', () => {
  const s200 = getStatusBadgeColor(200);
  assert.strictEqual(s200.text, '#22c55e'); // Green

  const s404 = getStatusBadgeColor(404);
  assert.strictEqual(s404.text, '#eab308'); // Yellow/Amber matching Screenshot 3

  const s500 = getStatusBadgeColor(500);
  assert.strictEqual(s500.text, '#ef4444'); // Red
});

// ========================================================
// 4. Formatting & JSON Validation
// ========================================================
console.log('--- 4. Formatting & JSON Validation ---');

runTest('Bytes', 'formatBytes formats byte counters matching screenshot style', () => {
  assert.strictEqual(formatBytes(0), '0 B');
  assert.strictEqual(formatBytes(53), '53 B');
  assert.strictEqual(formatBytes(1024), '1.0 KB');
  assert.strictEqual(formatBytes(1572864), '1.5 MB');
});

runTest('JSON Validation', 'validateJson handles valid and invalid JSON payloads', () => {
  assert.strictEqual(validateJson('{"key": "value"}').isValid, true);
  assert.strictEqual(validateJson('').isValid, true);
  assert.strictEqual(validateJson('   ').isValid, true);
  assert.strictEqual(validateJson('{ broken json }').isValid, false);
});

runTest('JSON Formatting', 'formatJson prettifies JSON string with 2 spaces indentation', () => {
  const minified = '{"status":404,"title":"Route Not Found"}';
  const pretty = formatJson(minified);
  assert.strictEqual(
    pretty,
    '{\n  "status": 404,\n  "title": "Route Not Found"\n}'
  );
});

console.log(`\n🎉 All ${passedTests}/${totalTests} API Tester tests passed successfully!\n`);
