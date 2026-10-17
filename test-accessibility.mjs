import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';

// Import our TypeScript modules directly via tsx
import {
  parseCssColor,
  compositeColors,
  getRelativeLuminance,
  getContrastRatio,
  toHex,
  getRecommendedColor,
} from './src/tools/accessibility/colorUtils.ts';

import {
  getAccessibleName,
  getElementSelector,
  runAccessibilityAudit,
} from './src/tools/accessibility/a11yAuditEngine.ts';

import {
  generateMarkdownReport,
  generateJsonReport,
  generateHtmlReport,
} from './src/tools/accessibility/exportUtils.ts';

console.log('🧪 Starting Auzaar Pro Accessibility Audit Engine Unit Tests...\n');

let passCount = 0;
let failCount = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passCount++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failCount++;
  }
}

// ============================================================================
// 1. Color Utilities Tests
// ============================================================================
console.log('--- 1. Color Parsing & Contrast Ratio Math ---');

test('parseCssColor handles 3, 4, 6, 8 hex digits', () => {
  const c3 = parseCssColor('#fff');
  assert.deepEqual(c3, { r: 255, g: 255, b: 255, a: 1 });

  const c4 = parseCssColor('#f008');
  assert.equal(c4.r, 255);
  assert.equal(c4.g, 0);
  assert.equal(c4.b, 0);
  assert.ok(Math.abs(c4.a - 8 / 15) < 0.05);

  const c6 = parseCssColor('#3b82f6');
  assert.deepEqual(c6, { r: 59, g: 130, b: 246, a: 1 });

  const c8 = parseCssColor('#3b82f680');
  assert.equal(c8.r, 59);
  assert.equal(c8.g, 130);
  assert.equal(c8.b, 246);
  assert.ok(Math.abs(c8.a - 0.5) < 0.02);
});

test('parseCssColor handles rgb, rgba, space-separated and transparent', () => {
  const rgb = parseCssColor('rgb(10, 20, 30)');
  assert.deepEqual(rgb, { r: 10, g: 20, b: 30, a: 1 });

  const rgba = parseCssColor('rgba(100, 150, 200, 0.5)');
  assert.deepEqual(rgba, { r: 100, g: 150, b: 200, a: 0.5 });

  const spaceRgb = parseCssColor('rgb(255 128 0 / 50%)');
  assert.deepEqual(spaceRgb, { r: 255, g: 128, b: 0, a: 0.5 });

  const trans = parseCssColor('transparent');
  assert.deepEqual(trans, { r: 0, g: 0, b: 0, a: 0 });
});

test('parseCssColor handles named colors and hsl/hsla', () => {
  const red = parseCssColor('red');
  assert.deepEqual(red, { r: 255, g: 0, b: 0, a: 1 });

  const hsl = parseCssColor('hsl(0, 100%, 50%)');
  assert.deepEqual(hsl, { r: 255, g: 0, b: 0, a: 1 });

  const hsla = parseCssColor('hsla(120, 100%, 50%, 0.8)');
  assert.deepEqual(hsla, { r: 0, g: 255, b: 0, a: 0.8 });
});

test('relative luminance calculation matches official WCAG formula', () => {
  const blackLum = getRelativeLuminance(0, 0, 0);
  assert.equal(blackLum, 0);

  const whiteLum = getRelativeLuminance(255, 255, 255);
  assert.ok(Math.abs(whiteLum - 1.0) < 0.001);

  // Pure red: 0.2126 * ((255/255 + 0.055)/1.055)^2.4 = 0.2126
  const redLum = getRelativeLuminance(255, 0, 0);
  assert.ok(Math.abs(redLum - 0.2126) < 0.001);
});

test('getContrastRatio returns 21:1 for black and white', () => {
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const black = { r: 0, g: 0, b: 0, a: 1 };
  const ratio = getContrastRatio(white, black);
  assert.ok(Math.abs(ratio - 21.0) < 0.01);

  const sameRatio = getContrastRatio(white, white);
  assert.ok(Math.abs(sameRatio - 1.0) < 0.01);
});

test('compositeColors accurately blends semi-transparent foreground over background', () => {
  const semiBlack = { r: 0, g: 0, b: 0, a: 0.5 };
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const blended = compositeColors(semiBlack, white);
  // 50% black over white should be approximately 128
  assert.ok(Math.abs(blended.r - 128) <= 1);
  assert.ok(Math.abs(blended.g - 128) <= 1);
  assert.ok(Math.abs(blended.b - 128) <= 1);
  assert.equal(blended.a, 1);
});

test('getRecommendedColor generates color that passes target contrast ratio', () => {
  const lightGray = { r: 200, g: 200, b: 200, a: 1 };
  const white = { r: 255, g: 255, b: 255, a: 1 };
  const recommendedHex = getRecommendedColor(lightGray, white, 4.5);
  const recommendedRgb = parseCssColor(recommendedHex);
  const newRatio = getContrastRatio(recommendedRgb, white);
  assert.ok(newRatio >= 4.5, `Expected ratio >= 4.5, got ${newRatio}`);
});

// ============================================================================
// 2. Accessible Name & Selector Utilities
// ============================================================================
console.log('\n--- 2. Accessible Name Resolution & Selectors ---');

test('getAccessibleName respects AccName 1.2 priority', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html>
      <body>
        <div id="label-source">Referenced Label</div>
        <button id="b1" aria-labelledby="label-source" aria-label="Aria Label">Visible Text</button>
        <button id="b2" aria-label="Explicit Aria">Visible Text</button>
        <button id="b3">Only Visible Text</button>
        <button id="b4"><img src="icon.png" alt="Icon Description"></button>
        <button id="b5"><svg><title>SVG Title</title></svg></button>
        <input id="inp1" placeholder="Type here">
        <label for="inp1">Username Field</label>
        <label>Password Field <input id="inp2"></label>
      </body>
    </html>
  `);

  global.document = dom.window.document;
  global.window = dom.window;
  global.HTMLImageElement = dom.window.HTMLImageElement;
  global.HTMLInputElement = dom.window.HTMLInputElement;
  global.HTMLSelectElement = dom.window.HTMLSelectElement;
  global.HTMLTextAreaElement = dom.window.HTMLTextAreaElement;

  const b1 = document.getElementById('b1');
  assert.equal(getAccessibleName(b1), 'Referenced Label');

  const b2 = document.getElementById('b2');
  assert.equal(getAccessibleName(b2), 'Explicit Aria');

  const b3 = document.getElementById('b3');
  assert.equal(getAccessibleName(b3), 'Only Visible Text');

  const b4 = document.getElementById('b4');
  assert.equal(getAccessibleName(b4), 'Icon Description');

  const b5 = document.getElementById('b5');
  assert.equal(getAccessibleName(b5), 'SVG Title');

  const inp1 = document.getElementById('inp1');
  assert.equal(getAccessibleName(inp1), 'Username Field');

  const inp2 = document.getElementById('inp2');
  assert.equal(getAccessibleName(inp2), 'Password Field');
});

test('getElementSelector generates concise selector and ignores extension classes', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html>
      <body>
        <div id="target-id" class="tool-box-root my-class">Content</div>
        <button class="auzaar-pro-btn btn-primary primary">Action</button>
        <span>No id or class</span>
      </body>
    </html>
  `);

  const div = dom.window.document.getElementById('target-id');
  assert.equal(getElementSelector(div), 'div#target-id');

  const btn = dom.window.document.querySelector('button');
  assert.equal(getElementSelector(btn), 'button.btn-primary.primary');

  const span = dom.window.document.querySelector('span');
  assert.equal(getElementSelector(span), 'span');
});

// ============================================================================
// 3. Full Audit Engine Integration Tests
// ============================================================================
console.log('\n--- 3. Audit Engine Rule Detection & Scoring ---');

test('Fully accessible page receives 100 score with 0 issues', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <title>Fully Accessible Page</title>
      </head>
      <body>
        <header role="banner">
          <nav aria-label="Main Navigation">
            <a href="/">Home</a>
            <a href="/about">About Us</a>
          </nav>
        </header>
        <main id="main-content">
          <h1>Main Page Title</h1>
          <p>Welcome to our accessible website.</p>
          <h2>Features Section</h2>
          <img src="photo.jpg" alt="Team members collaborating at whiteboard">
          <img src="divider.png" alt="">
          <button aria-label="Search site">Search</button>
          <form>
            <label for="name">Your Name</label>
            <input id="name" type="text">
          </form>
          <table>
            <tr><th scope="col">Product</th><th scope="col">Price</th></tr>
            <tr><td>Widget</td><td>$10</td></tr>
          </table>
          <iframe src="map.html" title="Office Location Map"></iframe>
        </main>
        <footer>
          <p>&copy; 2026 Company</p>
        </footer>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;
  global.Element = dom.window.Element;
  global.HTMLElement = dom.window.HTMLElement;
  global.HTMLImageElement = dom.window.HTMLImageElement;
  global.HTMLButtonElement = dom.window.HTMLButtonElement;
  global.HTMLAnchorElement = dom.window.HTMLAnchorElement;
  global.HTMLInputElement = dom.window.HTMLInputElement;
  global.HTMLSelectElement = dom.window.HTMLSelectElement;
  global.HTMLTextAreaElement = dom.window.HTMLTextAreaElement;
  global.HTMLIFrameElement = dom.window.HTMLIFrameElement;
  global.HTMLTableElement = dom.window.HTMLTableElement;
  global.SVGElement = dom.window.SVGElement;

  const result = runAccessibilityAudit('wcag21-aa');
  assert.equal(result.score, 100, `Expected 100, got ${result.score}`);
  assert.equal(result.errorsCount, 0);
  assert.equal(result.warningsCount, 0);
  assert.equal(result.issues.length, 0);
});

test('Detects missing title and missing lang attribute', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html>
      <head></head>
      <body>
        <main><h1>Page</h1></main>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;

  const result = runAccessibilityAudit('wcag21-aa');
  const titleIssue = result.issues.find((i) => i.ruleId === 'page-title');
  const langIssue = result.issues.find((i) => i.ruleId === 'html-lang');

  assert.ok(titleIssue, 'Should flag missing title');
  assert.equal(titleIssue.severity, 'error');
  assert.equal(titleIssue.wcagCriterion.id, '2.4.2');

  assert.ok(langIssue, 'Should flag missing html lang');
  assert.equal(langIssue.severity, 'error');
  assert.equal(langIssue.wcagCriterion.id, '3.1.1');
});

test('Detects skipped heading levels and empty headings', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html lang="en">
      <head><title>Test</title></head>
      <body>
        <main>
          <h1>Top Level</h1>
          <h3>Skipped Level</h3>
          <h2></h2>
        </main>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;

  const result = runAccessibilityAudit('wcag21-aa');
  const skipped = result.issues.find((i) => i.ruleId === 'heading-skipped');
  const empty = result.issues.find((i) => i.ruleId === 'heading-empty');

  assert.ok(skipped, 'Should flag skipped heading');
  assert.equal(skipped.badge, 'h1 → h3');

  assert.ok(empty, 'Should flag empty heading');
  assert.equal(empty.severity, 'error');
});

test('Distinguishes decorative images from meaningful and unhelpful alt text', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html lang="en">
      <head><title>Test</title></head>
      <body>
        <main>
          <h1>Image Test</h1>
          <!-- Missing alt: ERROR -->
          <img src="product.jpg">
          <!-- Decorative alt="": VALID (NOT an issue) -->
          <img src="decorative.svg" alt="">
          <!-- Decorative alt="" inside unlabelled button: ERROR -->
          <button><img src="cart-icon.png" alt=""></button>
          <!-- Uninformative alt (filename or generic word): WARNING -->
          <img src="hero.png" alt="photo.jpg">
          <img src="logo.png" alt="image">
        </main>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;

  const result = runAccessibilityAudit('wcag21-aa');
  const missingAlt = result.issues.filter((i) => i.ruleId === 'image-missing-alt');
  const emptyAltInteractive = result.issues.filter((i) => i.ruleId === 'image-empty-alt-interactive');
  const unhelpfulAlt = result.issues.filter((i) => i.ruleId === 'image-unhelpful-alt');

  assert.equal(missingAlt.length, 1, 'Should find 1 missing alt');
  assert.equal(emptyAltInteractive.length, 1, 'Should find 1 empty alt in interactive element');
  assert.equal(unhelpfulAlt.length, 2, 'Should find 2 uninformative alt texts');
});

test('Detects missing labels and warns on placeholder-only form inputs', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html lang="en">
      <head><title>Test</title></head>
      <body>
        <main>
          <h1>Form Test</h1>
          <!-- Missing label entirely: ERROR -->
          <input type="text" id="unlabelled">
          <!-- Placeholder only: WARNING -->
          <input type="email" placeholder="you@domain.com">
          <!-- Valid label: NO ISSUE -->
          <label for="valid-inp">Valid Label</label>
          <input type="text" id="valid-inp">
        </main>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;

  const result = runAccessibilityAudit('wcag21-aa');
  const missingLabel = result.issues.find((i) => i.ruleId === 'form-missing-label');
  const placeholderOnly = result.issues.find((i) => i.ruleId === 'form-placeholder-only');

  assert.ok(missingLabel, 'Should find missing label error');
  assert.equal(missingLabel.severity, 'error');

  assert.ok(placeholderOnly, 'Should find placeholder-only warning');
  assert.equal(placeholderOnly.severity, 'warning');
});

test('Detects broken ARIA references, duplicate IDs, and positive tabindex', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html lang="en">
      <head><title>Test</title></head>
      <body>
        <main>
          <h1>ARIA Test</h1>
          <button aria-labelledby="non-existent-id">Action</button>
          <div id="duplicate-id">Card 1</div>
          <div id="duplicate-id">Card 2</div>
          <a href="#" tabindex="5">Positive tab link</a>
        </main>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;

  const result = runAccessibilityAudit('wcag21-aa');
  const brokenAria = result.issues.find((i) => i.ruleId === 'aria-broken-ref');
  const dupId = result.issues.find((i) => i.ruleId === 'id-duplicate');
  const posTab = result.issues.find((i) => i.ruleId === 'tabindex-positive');

  assert.ok(brokenAria, 'Should find broken ARIA reference');
  assert.equal(brokenAria.severity, 'error');

  assert.ok(dupId, 'Should find duplicate ID');
  assert.equal(dupId.severity, 'error');

  assert.ok(posTab, 'Should find positive tabindex');
  assert.equal(posTab.severity, 'warning');
});

test('Detects missing iframes titles and missing table headers', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html lang="en">
      <head><title>Test</title></head>
      <body>
        <main>
          <h1>Frames & Tables</h1>
          <iframe src="video.html"></iframe>
          <table>
            <tr><td>Cell A</td><td>Cell B</td></tr>
          </table>
        </main>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;

  const result = runAccessibilityAudit('wcag21-aa');
  const iframeIssue = result.issues.find((i) => i.ruleId === 'iframe-missing-title');
  const tableIssue = result.issues.find((i) => i.ruleId === 'table-missing-headers');

  assert.ok(iframeIssue, 'Should flag iframe without title');
  assert.equal(iframeIssue.severity, 'error');

  assert.ok(tableIssue, 'Should flag table without th headers');
  assert.equal(tableIssue.severity, 'warning');
});

test('Scoring model has diminishing penalty for repeated violations of same rule', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html lang="en">
      <head><title>Test</title></head>
      <body>
        <main>
          <h1>Buttons</h1>
          <button id="b1"></button>
          <button id="b2"></button>
          <button id="b3"></button>
          <button id="b4"></button>
          <button id="b5"></button>
          <button id="b6"></button>
          <button id="b7"></button>
          <button id="b8"></button>
        </main>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;

  const result = runAccessibilityAudit('wcag21-aa');
  // First error = 6 pts, subsequent 7 errors = +7 pts, capped at max 12 pts for rule
  const rulePenalty = result.scoreBreakdown.deductionsByCategory.labels;
  assert.ok(rulePenalty <= 12, `Penalty was ${rulePenalty}, should be capped at 12`);
  assert.equal(result.score, 88); // 100 - 12 = 88
});

test('Fixing an issue removes it and improves score upon rescan', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html lang="en">
      <head><title>Test</title></head>
      <body>
        <main>
          <h1>Rescan Test</h1>
          <button id="test-btn"></button>
        </main>
      </body>
    </html>
  `);

  global.window = dom.window;
  global.document = dom.window.document;

  const initial = runAccessibilityAudit('wcag21-aa');
  assert.equal(initial.errorsCount, 1);
  assert.equal(initial.score, 94); // 100 - 6 = 94

  // Fix the issue: give button an accessible name
  const btn = dom.window.document.getElementById('test-btn');
  btn.textContent = 'Submit Form';

  const rescanned = runAccessibilityAudit('wcag21-aa');
  assert.equal(rescanned.errorsCount, 0);
  assert.equal(rescanned.score, 100);
});

// ============================================================================
// 4. Report Generators (Markdown, JSON, HTML)
// ============================================================================
console.log('\n--- 4. Multi-format Report Exports ---');

test('generateMarkdownReport produces formatted markdown with tables and code blocks', () => {
  const dummyResult = {
    score: 85,
    standard: 'wcag21-aa',
    timestamp: Date.now(),
    pageUrl: 'https://example.com',
    pageTitle: 'Example Site',
    errorsCount: 1,
    warningsCount: 2,
    infoCount: 0,
    categoryCounts: { labels: 1, structure: 2 },
    severityCounts: { error: 1, warning: 2, info: 0 },
    rulesEvaluatedCount: 10,
    scoreBreakdown: { deductionsByCategory: { labels: 6, structure: 9 }, totalPenalty: 15, formulaDescription: 'desc' },
    issues: [
      {
        id: '1',
        ruleId: 'button-empty',
        category: 'labels',
        severity: 'error',
        title: 'Empty Button',
        details: 'Button has no label',
        selector: 'button#btn',
        wcagCriterion: { id: '4.1.2', title: 'Name, Role, Value', level: 'A', principle: 'Robust', url: 'https://w3.org' },
        fixSuggestion: {
          summary: 'Add text',
          whyItMatters: 'Screen readers need it',
          whoIsAffected: 'All blind users',
          beforeCode: '<button></button>',
          afterCode: '<button>Save</button>',
        },
      },
    ],
  };

  const md = generateMarkdownReport(dummyResult);
  assert.ok(md.includes('# Accessibility Audit Report — Auzaar Pro'));
  assert.ok(md.includes('**Score:** 85/100'));
  assert.ok(md.includes('| **Errors** | 1 |'));
  assert.ok(md.includes('🔴 ERROR'));
  assert.ok(md.includes('```html'));
  assert.ok(md.includes('<button>Save</button>'));
  assert.ok(md.includes('## Disclaimer'));
});

test('generateJsonReport produces valid parseable JSON with all fields', () => {
  const dummyResult = {
    score: 90,
    standard: 'wcag22-aa',
    timestamp: 1700000000000,
    pageUrl: 'https://mysite.org',
    pageTitle: 'My Site',
    errorsCount: 0,
    warningsCount: 1,
    infoCount: 0,
    categoryCounts: { contrast: 1 },
    severityCounts: { error: 0, warning: 1, info: 0 },
    rulesEvaluatedCount: 10,
    scoreBreakdown: { deductionsByCategory: { contrast: 2.5 }, totalPenalty: 2.5, formulaDescription: 'desc' },
    issues: [],
  };

  const jsonStr = generateJsonReport(dummyResult);
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.generator, 'Auzaar Pro Chrome Extension — Accessibility Audit');
  assert.equal(parsed.audit.score, 90);
  assert.equal(parsed.audit.standard, 'wcag22-aa');
  assert.equal(parsed.page.url, 'https://mysite.org');
});

test('generateHtmlReport produces valid self-contained HTML document', () => {
  const dummyResult = {
    score: 95,
    standard: 'wcag22-aaa',
    timestamp: Date.now(),
    pageUrl: 'https://test.dev',
    pageTitle: 'Test App',
    errorsCount: 0,
    warningsCount: 1,
    infoCount: 0,
    categoryCounts: { contrast: 1 },
    severityCounts: { error: 0, warning: 1, info: 0 },
    rulesEvaluatedCount: 10,
    scoreBreakdown: { deductionsByCategory: { contrast: 2.5 }, totalPenalty: 2.5, formulaDescription: 'desc' },
    issues: [
      {
        id: 'c1',
        ruleId: 'contrast-aaa',
        category: 'contrast',
        severity: 'warning',
        title: 'Contrast (Enhanced)',
        details: '3.8:1 text',
        contrastData: {
          fgColorHex: '#777777',
          bgColorHex: '#FFFFFF',
          contrastRatio: 3.8,
          requiredRatio: 7.0,
          isLargeText: false,
          fontSize: '14px',
          fontWeight: 'Regular',
          suggestedFgHex: '#595959',
        },
      },
    ],
  };

  const html = generateHtmlReport(dummyResult);
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('Accessibility Report — Test App'));
  assert.ok(html.includes('WCAG 2.2 AAA'));
  assert.ok(html.includes('95'));
  assert.ok(html.includes('#595959'));
});

// ============================================================================
// Summary
// ============================================================================
console.log('\n============================================================');
console.log(`🎉 Test Execution Complete: ${passCount} Passed, ${failCount} Failed.`);
console.log('============================================================\n');

if (failCount > 0) {
  process.exit(1);
}
