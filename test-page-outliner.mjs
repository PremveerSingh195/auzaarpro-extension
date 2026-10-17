import { JSDOM } from 'jsdom';
import assert from 'node:assert';

// Set up mock DOM environment
const dom = new JSDOM(
  `<!DOCTYPE html>
<html>
  <head><title>Test Page Outliner Page</title></head>
  <body>
    <header id="site-header" role="banner">
      <nav id="main-nav" aria-label="Main Navigation">
        <a href="/">Home</a>
        <a href="/about">About</a>
      </nav>
    </header>
    <main id="main-content">
      <h1 class="page-title">Auzaar Pro Developer Suite</h1>
      <p class="intro-paragraph">All-in-one developer toolbar for Chrome.</p>
      
      <!-- Intentionally skipping H2 to test accessibility warning -->
      <h3 class="feature-heading">Features List</h3>
      <p>Skipped heading level demonstration.</p>

      <h4>Sub-Feature 1</h4>
      <p>Nested detail paragraph.</p>

      <h2>Proper H2 Section</h2>
      <p>Regular section content.</p>

      <form id="contact-form">
        <label for="name">Name</label>
        <input id="name" type="text" />
        <button type="submit">Submit</button>
      </form>

      <table id="data-table">
        <thead><tr><th>Col 1</th></tr></thead>
        <tbody><tr><td>Data 1</td></tr></tbody>
      </table>

      <img src="logo.png" alt="Auzaar Pro Logo" />
      <svg><circle cx="5" cy="5" r="5" /></svg>
    </main>
    <aside id="sidebar-info" role="complementary">
      <h5>Sidebar Heading</h5>
    </aside>
    <footer id="site-footer" role="contentinfo">
      <p>Copyright 2026</p>
    </footer>
  </body>
</html>`,
  { url: 'https://mysite.com/page' }
);

global.window = dom.window;
global.document = dom.window.document;
global.Element = dom.window.Element;
global.HTMLElement = dom.window.HTMLElement;
global.HTMLStyleElement = dom.window.HTMLStyleElement;

// Import the Page Outliner engine
const {
  TARGET_OPTIONS,
  PRESET_COLORS,
  OUTLINE_STYLE_ID,
  FLASH_HIGHLIGHT_ID,
  colorToRgba,
  resolveSelector,
  generateOutlineCss,
  applyOutlines,
  clearOutlines,
  analyzePageStructure,
  scrollToAndHighlightElement,
} = await import('./src/tools/page-outliner/pageOutlinerEngine.ts');

console.log('🧪 Starting Page Outliner Engine Unit Tests...\n');

// Test 1: Color to RGBA conversion
console.log('--- 1. Color to RGBA Conversion ---');
const redRgba = colorToRgba('#ef4444', 60);
assert.strictEqual(redRgba, 'rgba(239, 68, 68, 0.60)');

const blueRgba = colorToRgba('#3b82f6', 100);
assert.strictEqual(blueRgba, 'rgba(59, 130, 246, 1.00)');

const shortHex = colorToRgba('#fff', 50);
assert.strictEqual(shortHex, 'rgba(255, 255, 255, 0.50)');

const rgbStr = colorToRgba('rgb(34, 197, 94)', 80);
assert.strictEqual(rgbStr, 'rgba(34, 197, 94, 0.80)');
console.log('  ✓ colorToRgba correctly parses 3-hex, 6-hex, rgb strings with fractional alpha');

// Test 2: Target Options & Selectors
console.log('--- 2. Target Presets & Selector Resolution ---');
assert.strictEqual(TARGET_OPTIONS.length, 8);
const headingOpt = TARGET_OPTIONS.find((t) => t.id === 'headings');
assert.ok(headingOpt);
assert.strictEqual(headingOpt.selector, 'h1, h2, h3, h4, h5, h6');

const resolvedHeadings = resolveSelector({
  target: 'headings',
  customSelector: '',
  color: '#ef4444',
  opacity: 60,
  width: 1,
  isActive: true,
});
assert.strictEqual(resolvedHeadings, 'h1, h2, h3, h4, h5, h6');

const customResolved = resolveSelector({
  target: 'custom',
  customSelector: '.card.primary > div',
  color: '#3b82f6',
  opacity: 80,
  width: 2,
  isActive: true,
});
assert.strictEqual(customResolved, '.card.primary > div');
console.log('  ✓ Target options and custom selector resolution operate accurately');

// Test 3: Outline CSS Generation
console.log('--- 3. Outline CSS Rule Generation ---');
const generatedCss = generateOutlineCss({
  target: 'headings',
  customSelector: '',
  color: '#ef4444',
  opacity: 60,
  width: 2,
  isActive: true,
});
assert.ok(generatedCss.includes('h1, h2, h3, h4, h5, h6'));
assert.ok(generatedCss.includes('outline: 2px solid rgba(239, 68, 68, 0.60) !important;'));
assert.ok(generatedCss.includes('outline-offset: -1px !important;'));
console.log('  ✓ generateOutlineCss outputs valid CSS matching target, width, color, and opacity');

// Test 4: Live Outline Injection & Cleanup
console.log('--- 4. Live Outline Injection & DOM Cleanup ---');
applyOutlines({
  target: 'headings',
  customSelector: '',
  color: '#ef4444',
  opacity: 60,
  width: 1,
  isActive: true,
});

let styleEl = document.getElementById(OUTLINE_STYLE_ID);
assert.ok(styleEl, 'Style element must exist in document head');
assert.ok(styleEl.textContent.includes('outline: 1px solid rgba(239, 68, 68, 0.60) !important;'));

// Updating config dynamically updates the style element
applyOutlines({
  target: 'paragraphs',
  customSelector: '',
  color: '#3b82f6',
  opacity: 80,
  width: 3,
  isActive: true,
});
styleEl = document.getElementById(OUTLINE_STYLE_ID);
assert.ok(styleEl.textContent.includes('outline: 3px solid rgba(59, 130, 246, 0.80) !important;'));

// Calling clearOutlines removes it
clearOutlines();
assert.strictEqual(document.getElementById(OUTLINE_STYLE_ID), null);

// Setting isActive: false removes it
applyOutlines({
  target: 'headings',
  customSelector: '',
  color: '#ef4444',
  opacity: 60,
  width: 1,
  isActive: false,
});
assert.strictEqual(document.getElementById(OUTLINE_STYLE_ID), null);
console.log('  ✓ applyOutlines and clearOutlines cleanly manage style element in DOM');

// Test 5: Page Structure & Heading Hierarchy Analysis
console.log('--- 5. Page Structure & Headings Hierarchy Analysis ---');
const report = analyzePageStructure();

// Total headings
assert.strictEqual(report.totalHeadings, 5); // h1, h3, h4, h2, h5
assert.strictEqual(report.missingH1, false);
assert.strictEqual(report.multipleH1, false);
assert.strictEqual(report.headingCountByLevel[1], 1);
assert.strictEqual(report.headingCountByLevel[2], 1);
assert.strictEqual(report.headingCountByLevel[3], 1);
assert.strictEqual(report.headingCountByLevel[4], 1);
assert.strictEqual(report.headingCountByLevel[5], 1);

// Skipped level check (H1 -> H3 should flag skipped, and H2 -> H5 should flag skipped)
const h3 = report.headings.find((h) => h.level === 3);
assert.ok(h3);
assert.strictEqual(h3.isSkipped, true, 'H3 following H1 must be flagged as skipped level');
assert.strictEqual(h3.skippedFrom, 1);

const h5 = report.headings.find((h) => h.level === 5);
assert.ok(h5);
assert.strictEqual(h5.isSkipped, true, 'H5 following H2 must be flagged as skipped level');
assert.strictEqual(h5.skippedFrom, 2);
assert.strictEqual(report.skippedLevelCount, 2);

console.log('  ✓ Heading hierarchy correctly identifies levels, counts, and skipped level violations');

// Test 6: Landmarks & Element Statistics
console.log('--- 6. Landmarks & Elements Statistics ---');
assert.ok(report.totalLandmarks >= 4); // header, nav, main, aside, footer
const mainLandmark = report.landmarks.find((l) => l.tag === 'main');
assert.ok(mainLandmark);
const navLandmark = report.landmarks.find((l) => l.tag === 'nav');
assert.ok(navLandmark);

assert.strictEqual(report.totalImages, 2); // img + svg
assert.strictEqual(report.totalLinks, 2); // 2 nav links
assert.ok(report.totalForms >= 1); // form + input + button
assert.strictEqual(report.totalTables, 1); // table

console.log('  ✓ Landmarks and page element statistics correctly extracted');

// Test 7: Scroll & Flash Highlight Element
console.log('--- 7. Scroll & Flash Highlight Element ---');
const targetHeading = document.querySelector('.page-title');
let scrolled = false;
targetHeading.scrollIntoView = () => {
  scrolled = true;
};

scrollToAndHighlightElement(targetHeading, '#10b981');
assert.strictEqual(scrolled, true, 'scrollIntoView must be called on target element');
const flashOverlay = document.getElementById(FLASH_HIGHLIGHT_ID);
assert.ok(flashOverlay, 'Flash highlight overlay must be attached to document');
assert.ok(flashOverlay.style.border.includes('3px solid'));

flashOverlay.remove();
console.log('  ✓ scrollToAndHighlightElement scrolls into view and renders pulsing highlight');

console.log('\n============================================================');
console.log('🎉 Page Outliner Tests Passed: 7/7 Test Suites Succeeded!');
console.log('============================================================\n');
