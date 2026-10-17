import assert from 'assert';
import {
  extractPageLinks,
  interpretStatusCode,
  calculateSummary,
  exportLinksToCsv,
  exportLinksToJson,
} from './src/tools/broken-link-checker/linkCheckerEngine.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Broken Link Checker Tool Unit Tests...\n');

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

runTest('Registry', 'broken-link-checker is registered in TOOLBOX_TOOLS list with proper metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'broken-link-checker');
  assert.ok(tool, 'broken-link-checker tool should exist in TOOLBOX_TOOLS registry');
  assert.strictEqual(tool.name, 'Broken Link Checker');
  assert.strictEqual(tool.category, 'Inspect');
  assert.strictEqual(tool.shortcut, '⌥⇧L');
  assert.strictEqual(tool.accentColor, '#fb7185');
  assert.strictEqual(tool.description, 'Parallel HEAD checks · live progress · CSV export');
});

// ========================================================
// 2. DOM Link Extraction
// ========================================================
console.log('--- 2. DOM Link Extraction ---');

runTest('Link Extraction', 'extractPageLinks filters non-http protocols and in-page hashes', () => {
  const dummyAnchors = [
    { href: 'mailto:support@example.com', textContent: 'Email Us', closest: () => null, getAttribute: (k) => k === 'href' ? 'mailto:support@example.com' : null, querySelector: () => null },
    { href: 'tel:+1234567890', textContent: 'Call Us', closest: () => null, getAttribute: (k) => k === 'href' ? 'tel:+1234567890' : null, querySelector: () => null },
    { href: 'javascript:void(0)', textContent: 'Do Void', closest: () => null, getAttribute: (k) => k === 'href' ? 'javascript:void(0)' : null, querySelector: () => null },
    { href: '#section-overview', textContent: 'Jump to Overview', closest: () => null, getAttribute: (k) => k === 'href' ? '#section-overview' : null, querySelector: () => null },
    { href: 'https://example.com/docs', textContent: 'Documentation', closest: () => null, getAttribute: (k) => k === 'href' ? 'https://example.com/docs' : null, querySelector: () => null },
  ];

  const fakeDoc = {
    location: { href: 'https://example.com/page' },
    querySelectorAll: (selector) => {
      if (selector === 'a[href]') return dummyAnchors;
      return [];
    },
  };

  const extracted = extractPageLinks(fakeDoc);
  assert.strictEqual(extracted.length, 1);
  assert.strictEqual(extracted[0].url, 'https://example.com/docs');
  assert.strictEqual(extracted[0].text, 'Documentation');
  assert.strictEqual(extracted[0].isInternal, true);
});

runTest('Link Extraction', 'extractPageLinks resolves relative URLs and identifies external domains', () => {
  const dummyAnchors = [
    { href: '/about-us', textContent: 'About Us', closest: () => null, getAttribute: (k) => k === 'href' ? '/about-us' : null, querySelector: () => null },
    { href: 'https://external-api.org/pricing', textContent: 'Pricing Plans', closest: () => null, getAttribute: (k) => k === 'href' ? 'https://external-api.org/pricing' : null, querySelector: () => null },
  ];

  const fakeDoc = {
    location: { href: 'https://mywebsite.com/home' },
    querySelectorAll: () => dummyAnchors,
  };

  const extracted = extractPageLinks(fakeDoc);
  assert.strictEqual(extracted.length, 2);

  const internalLink = extracted.find((l) => l.text === 'About Us');
  assert.ok(internalLink);
  assert.strictEqual(internalLink.url, 'https://mywebsite.com/about-us');
  assert.strictEqual(internalLink.isInternal, true);

  const externalLink = extracted.find((l) => l.text === 'Pricing Plans');
  assert.ok(externalLink);
  assert.strictEqual(externalLink.url, 'https://external-api.org/pricing');
  assert.strictEqual(externalLink.isInternal, false);
});

runTest('Link Extraction', 'extractPageLinks deduplicates identical URLs and retains anchor text', () => {
  const dummyAnchors = [
    { href: 'https://mywebsite.com/blog', textContent: 'Our Blog', closest: () => null, getAttribute: (k) => k === 'href' ? 'https://mywebsite.com/blog' : null, querySelector: () => null },
    { href: 'https://mywebsite.com/blog', textContent: 'Read Latest Posts', closest: () => null, getAttribute: (k) => k === 'href' ? 'https://mywebsite.com/blog' : null, querySelector: () => null },
  ];

  const fakeDoc = {
    location: { href: 'https://mywebsite.com/' },
    querySelectorAll: () => dummyAnchors,
  };

  const extracted = extractPageLinks(fakeDoc);
  assert.strictEqual(extracted.length, 1);
  assert.strictEqual(extracted[0].url, 'https://mywebsite.com/blog');
  assert.strictEqual(extracted[0].text, 'Our Blog');
});

// ========================================================
// 3. Status Code Interpretation
// ========================================================
console.log('--- 3. Status Code Interpretation ---');

runTest('Status Interpretation', 'interpretStatusCode maps 200 series to ok', () => {
  const res200 = interpretStatusCode(200, 'OK', 120);
  assert.strictEqual(res200.status, 'ok');
  assert.strictEqual(res200.statusCode, 200);

  const res204 = interpretStatusCode(204, 'No Content', 90);
  assert.strictEqual(res204.status, 'ok');
});

runTest('Status Interpretation', 'interpretStatusCode maps 300 series to redirect', () => {
  const res301 = interpretStatusCode(301, 'Moved Permanently', 150);
  assert.strictEqual(res301.status, 'redirect');

  const res302 = interpretStatusCode(302, 'Found', 140);
  assert.strictEqual(res302.status, 'redirect');
});

runTest('Status Interpretation', 'interpretStatusCode maps 401, 403, and 429 to restricted', () => {
  const res401 = interpretStatusCode(401, 'Unauthorized', 80);
  assert.strictEqual(res401.status, 'restricted');

  const res403 = interpretStatusCode(403, 'Forbidden', 85);
  assert.strictEqual(res403.status, 'restricted');

  const res429 = interpretStatusCode(429, 'Too Many Requests', 110);
  assert.strictEqual(res429.status, 'restricted');
});

runTest('Status Interpretation', 'interpretStatusCode maps 404 and 500 series to broken', () => {
  const res404 = interpretStatusCode(404, 'Not Found', 200);
  assert.strictEqual(res404.status, 'broken');

  const res410 = interpretStatusCode(410, 'Gone', 210);
  assert.strictEqual(res410.status, 'broken');

  const res500 = interpretStatusCode(500, 'Internal Server Error', 300);
  assert.strictEqual(res500.status, 'broken');

  const res503 = interpretStatusCode(503, 'Service Unavailable', 320);
  assert.strictEqual(res503.status, 'broken');
});

// ========================================================
// 4. Summary Calculation
// ========================================================
console.log('--- 4. Summary Calculation ---');

runTest('Summary Calculation', 'calculateSummary calculates accurate counts for all categories', () => {
  const links = [
    { id: '1', url: 'https://example.com/1', text: 'Link 1', isInternal: true, status: 'ok', statusCode: 200 },
    { id: '2', url: 'https://example.com/2', text: 'Link 2', isInternal: true, status: 'ok', statusCode: 200 },
    { id: '3', url: 'https://other.com/3', text: 'Link 3', isInternal: false, status: 'broken', statusCode: 404 },
    { id: '4', url: 'https://example.com/4', text: 'Link 4', isInternal: true, status: 'restricted', statusCode: 403 },
    { id: '5', url: 'https://example.com/5', text: 'Link 5', isInternal: true, status: 'pending' },
    { id: '6', url: 'https://other.com/6', text: 'Link 6', isInternal: false, status: 'checking' },
  ];

  const summary = calculateSummary(links);
  assert.strictEqual(summary.total, 6);
  assert.strictEqual(summary.checked, 4); // 200, 200, 404, 403
  assert.strictEqual(summary.issues, 2); // 404 broken, 403 restricted
  assert.strictEqual(summary.okCount, 2);
  assert.strictEqual(summary.brokenCount, 1);
  assert.strictEqual(summary.pendingCount, 2);
  assert.strictEqual(summary.internalCount, 4);
  assert.strictEqual(summary.externalCount, 2);
});

// ========================================================
// 5. CSV and JSON Export
// ========================================================
console.log('--- 5. CSV & JSON Export ---');

runTest('Export', 'exportLinksToCsv generates standard CSV with escaped values', () => {
  const links = [
    { id: '1', url: 'https://example.com/item,1', text: 'Comma, Text', isInternal: true, status: 'ok', statusCode: 200, timeMs: 145 },
    { id: '2', url: 'https://example.com/item"2', text: 'Quote "Text"', isInternal: false, status: 'broken', statusCode: 404, error: 'Not found' },
  ];

  const csv = exportLinksToCsv(links);
  assert.ok(csv.startsWith('URL,Anchor Text,Scope,Status,HTTP Code,Response Time (ms),Error'));
  assert.ok(csv.includes('"https://example.com/item,1"'));
  assert.ok(csv.includes('"Comma, Text"'));
  assert.ok(csv.includes('"Quote ""Text"""'));
  assert.ok(csv.includes('145'));
  assert.ok(csv.includes('404'));
});

runTest('Export', 'exportLinksToJson generates valid formatted JSON array', () => {
  const links = [
    { id: '1', url: 'https://example.com/1', text: 'Link 1', isInternal: true, status: 'ok', statusCode: 200, timeMs: 95 },
  ];

  const jsonStr = exportLinksToJson(links);
  const parsed = JSON.parse(jsonStr);
  assert.strictEqual(Array.isArray(parsed), true);
  assert.strictEqual(parsed.length, 1);
  assert.strictEqual(parsed[0].url, 'https://example.com/1');
  assert.strictEqual(parsed[0].status, 'ok');
  assert.strictEqual(parsed[0].statusCode, 200);
});

console.log(`\n🎉 All ${passedTests} tests passed successfully! (${totalTests} total)\n`);
