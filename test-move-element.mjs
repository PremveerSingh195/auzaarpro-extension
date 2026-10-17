import { JSDOM } from 'jsdom';
import assert from 'node:assert';

// Set up mock DOM environment
const dom = new JSDOM(
  `<!DOCTYPE html>
<html>
  <head><title>Test Move Element Page</title></head>
  <body>
    <header id="site-header">
      <a id="nav-brand" class="brand-link" href="/">ToolBox App</a>
      <span id="badge" style="display: inline;">New</span>
    </header>
    <main id="main-content">
      <div id="hero-card" class="card primary" style="transform: rotate(10deg);">
        <h1 class="hero-title">A contested UNSC seat for India</h1>
        <p class="hero-desc">Testing dynamic drag and repositioning.</p>
        <button id="cta-button" class="btn btn-primary">Learn More</button>
      </div>
      <div id="nested-container">
        <ul class="item-list">
          <li class="item">Item 1</li>
          <li class="item">Item 2</li>
        </ul>
      </div>
    </main>
  </body>
</html>`,
  { url: 'https://mysite.com/article' }
);

global.window = dom.window;
global.document = dom.window.document;
global.Element = dom.window.Element;
global.HTMLElement = dom.window.HTMLElement;
global.localStorage = dom.window.localStorage;
global.MutationObserver = dom.window.MutationObserver;
global.requestAnimationFrame = (cb) => setTimeout(cb, 0);
global.CSS = { escape: (s) => s.replace(/([ #;?%&,.+*~\':"!^$[\]()=>|/@])/g, '\\$1') };

// Import the Move Element engine
const {
  getDomainKey,
  getStorageKey,
  generateElementSelector,
  generateDisplaySelector,
  getElementDisplayText,
  stripToolboxTranslate,
  applyElementMove,
  restoreSingleElementMove,
  restoreAllElementMoves,
  loadSavedMovedElements,
  saveMovedElementsToStorage,
} = await import('./src/tools/move-element/moveElementEngine.ts');

console.log('🧪 Starting Move Element Engine Unit Tests...\n');

// Test 1: Domain & Storage Keys
console.log('--- 1. Domain & Storage Keys ---');
assert.strictEqual(getDomainKey(), 'mysite.com');
assert.strictEqual(getStorageKey(), 'toolbox_moved_elements_mysite.com');
console.log('  ✓ getDomainKey and getStorageKey return accurate keys');

// Test 2: Selectors & Text Extraction
console.log('--- 2. Element Selectors & Text Extraction ---');
const navBrand = document.getElementById('nav-brand');
const brandSelector = generateElementSelector(navBrand);
assert.strictEqual(brandSelector, '#nav-brand');

const brandDisplay = generateDisplaySelector(navBrand);
assert.strictEqual(brandDisplay, 'a#nav-brand');

const brandText = getElementDisplayText(navBrand);
assert.strictEqual(brandText, 'ToolBox App');

const heroTitle = document.querySelector('.hero-title');
const heroText = getElementDisplayText(heroTitle);
assert.strictEqual(heroText, 'A contested UNSC seat ...'); // Truncated to 25 chars + ...
console.log('  ✓ generateElementSelector, generateDisplaySelector, and getElementDisplayText work accurately');

// Test 3: Strip Toolbox Translate
console.log('--- 3. Strip Toolbox Translate ---');
const stripped = stripToolboxTranslate('translate(100px, -50px) rotate(45deg) scale(1.2)');
assert.strictEqual(stripped, 'rotate(45deg) scale(1.2)');
assert.strictEqual(stripToolboxTranslate('translate3d(10px, 20px, 0px)'), '');
console.log('  ✓ stripToolboxTranslate cleanly removes translation while preserving base transforms');

// Test 4: Apply Move to an Element (including inline display adjustment)
console.log('--- 4. Apply Element Move & Inline Handling ---');
const badgeSpan = document.getElementById('badge');
const moveItem1 = {
  id: 'move_1',
  selector: '#badge',
  displaySelector: 'span#badge',
  displayText: 'New',
  tagName: 'span',
  x: 50,
  y: -25,
  originalTransform: '',
  timestamp: Date.now(),
};

const applied1 = applyElementMove(moveItem1);
assert.strictEqual(applied1, true);
assert.strictEqual(badgeSpan.style.transform, 'translate(50px, -25px)');
assert.strictEqual(badgeSpan.style.display, 'inline-block'); // Converted from inline so transform applies
assert.strictEqual(badgeSpan.getAttribute('data-toolbox-move-id'), 'move_1');
assert.strictEqual(badgeSpan.getAttribute('data-toolbox-move-x'), '50');
assert.strictEqual(badgeSpan.getAttribute('data-toolbox-move-y'), '-25');
console.log('  ✓ applyElementMove translates element, adjusts inline display, and sets tracking attributes');

// Test 5: Preserve Existing CSS Transforms
console.log('--- 5. Compose with Existing CSS Transforms ---');
const heroCard = document.getElementById('hero-card');
const moveItem2 = {
  id: 'move_2',
  selector: '#hero-card',
  displaySelector: 'div#hero-card',
  displayText: 'Hero Card',
  tagName: 'div',
  x: -120,
  y: 80,
  originalTransform: 'rotate(10deg)',
  timestamp: Date.now(),
};

applyElementMove(moveItem2);
assert.strictEqual(heroCard.style.transform, 'translate(-120px, 80px) rotate(10deg)');
assert.strictEqual(heroCard.getAttribute('data-toolbox-orig-transform'), 'rotate(10deg)');
console.log('  ✓ Existing transforms (rotate, scale, etc.) are preserved alongside translate');

// Test 6: Restore Single Element
console.log('--- 6. Restore Single Element Move ---');
const restored1 = restoreSingleElementMove(moveItem1);
assert.strictEqual(restored1, true);
assert.strictEqual(badgeSpan.style.transform, '');
assert.strictEqual(badgeSpan.style.display, 'inline'); // Restored back to inline
assert.strictEqual(badgeSpan.hasAttribute('data-toolbox-move-id'), false);
assert.strictEqual(badgeSpan.hasAttribute('data-toolbox-move-x'), false);
assert.strictEqual(badgeSpan.hasAttribute('data-toolbox-move-y'), false);
console.log('  ✓ restoreSingleElementMove cleanly restores original transform, display, and removes tracking');

// Test 7: Restore All Moved Elements
console.log('--- 7. Restore All Moved Elements ---');
applyElementMove(moveItem1);
assert.strictEqual(badgeSpan.getAttribute('data-toolbox-move-id'), 'move_1');
assert.strictEqual(heroCard.getAttribute('data-toolbox-move-id'), 'move_2');

restoreAllElementMoves([moveItem1, moveItem2]);
assert.strictEqual(badgeSpan.style.transform, '');
assert.strictEqual(heroCard.style.transform, 'rotate(10deg)');
assert.strictEqual(badgeSpan.hasAttribute('data-toolbox-move-id'), false);
assert.strictEqual(heroCard.hasAttribute('data-toolbox-move-id'), false);
console.log('  ✓ restoreAllElementMoves restores all elements to original positions and styles');

// Test 8: Storage Persistence
console.log('--- 8. Storage Persistence ---');
await saveMovedElementsToStorage([moveItem1, moveItem2]);
const loaded = await loadSavedMovedElements();
assert.strictEqual(loaded.length, 2);
assert.strictEqual(loaded[0].id, 'move_1');
assert.strictEqual(loaded[1].id, 'move_2');
console.log('  ✓ saveMovedElementsToStorage and loadSavedMovedElements persist and retrieve moved elements');

console.log('\n============================================================');
console.log('🎉 Move Element Tests Passed: 8/8 Test Suites Succeeded!');
console.log('============================================================\n');
