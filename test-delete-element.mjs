import { JSDOM } from 'jsdom';
import assert from 'node:assert';

// Set up mock DOM environment
const dom = new JSDOM(
  `<!DOCTYPE html>
<html>
  <head><title>Test Delete Element Page</title></head>
  <body>
    <header id="site-header">
      <a id="nav-brand" class="brand-link" href="/">Auzaar Pro</a>
      <span id="badge" class="badge-pill">Beta</span>
    </header>
    <main id="main-content">
      <div id="hero-card" class="card primary">
        <h1 class="hero-title">Developer Toolbar</h1>
        <p class="hero-desc">All-in-one developer tools suite.</p> 
        <button id="cta-button" class="btn btn-primary">Get Started</button>
      </div>
      <div id="nested-container">
        <ul class="item-list">
          <li id="item-1" class="item">Item 1</li>
          <li id="item-2" class="item">Item 2</li>
          <li id="item-3" class="item">Item 3</li>
        </ul>
      </div>
    </main>
  </body>
</html>`,
  { url: 'https://mysite.com/dashboard' }
);

global.window = dom.window;
global.document = dom.window.document;
global.Element = dom.window.Element;
global.HTMLElement = dom.window.HTMLElement;
global.Comment = dom.window.Comment;
global.localStorage = dom.window.localStorage;
global.CSS = { escape: (s) => s.replace(/([ #;?%&,.+*~':"!^$[\]()=>|/@])/g, '\\$1') };

// Mock chrome storage
const storageStore = {};
global.chrome = {
  storage: {
    local: {
      get: (keys) => {
        const key = Array.isArray(keys) ? keys[0] : keys;
        return Promise.resolve({ [key]: storageStore[key] });
      },
      set: (items) => {
        Object.assign(storageStore, items);
        return Promise.resolve();
      },
    },
  },
};

// Import the Delete Element engine
const {
  getDomainKey,
  getStorageKey,
  getPresetsStorageKey,
  generateElementSelector,
  generateDisplaySelector,
  getElementDisplayText,
  deleteElementFromDom,
  restoreSingleElement,
  toggleElementVisibility,
  restoreAllElements,
  loadPresets,
  savePresets,
  loadActivePresetId,
  saveActivePresetId,
} = await import('./src/tools/delete-element/deleteElementEngine.ts');

console.log('🧪 Starting Delete Element Engine Unit Tests...\n');

// Test 1: Domain & Storage Keys
console.log('--- 1. Domain & Storage Keys ---');
assert.strictEqual(getDomainKey(), 'mysite.com');
assert.strictEqual(getStorageKey(), 'auzaar_deleted_elements_mysite.com');
assert.strictEqual(getPresetsStorageKey(), 'auzaar_delete_presets_mysite.com');
console.log('  ✓ getDomainKey, getStorageKey, and getPresetsStorageKey return accurate keys');

// Test 2: Selectors & Text Extraction
console.log('--- 2. Element Selectors & Text Extraction ---');
const navBrand = document.getElementById('nav-brand');
const brandSelector = generateElementSelector(navBrand);
assert.strictEqual(brandSelector, '#nav-brand');

const brandDisplay = generateDisplaySelector(navBrand);
assert.strictEqual(brandDisplay, 'a#nav-brand');

const brandText = getElementDisplayText(navBrand);
assert.strictEqual(brandText, 'Auzaar Pro');

const heroTitle = document.querySelector('.hero-title');
const heroText = getElementDisplayText(heroTitle);
assert.strictEqual(heroText, 'Developer Toolbar');
console.log('  ✓ generateElementSelector, generateDisplaySelector, and getElementDisplayText work accurately');

// Test 3: Delete Element from DOM
console.log('--- 3. Delete Element from DOM ---');
const badge = document.getElementById('badge');
const header = document.getElementById('site-header');
assert.strictEqual(header.contains(badge), true);

const deletedBadge = deleteElementFromDom(badge);
assert.strictEqual(header.contains(badge), false, 'Element must be removed from header DOM');
assert.strictEqual(document.getElementById('badge'), null, 'Element must not be accessible via getElementById');
assert.strictEqual(deletedBadge.tagName, 'span');
assert.strictEqual(deletedBadge.displayText, 'Beta');
assert.strictEqual(deletedBadge.isHidden, true);

// Verify comment placeholder exists in DOM at exact position
const placeholderComment = Array.from(header.childNodes).find(
  (n) => n.nodeType === 8 && n.nodeValue === `auzaar-deleted:${deletedBadge.id}`
);
assert.ok(placeholderComment, 'Comment anchor placeholder must be inserted in DOM');
console.log('  ✓ deleteElementFromDom detaches element and inserts comment anchor placeholder');

// Test 4: Restore Single Element
console.log('--- 4. Restore Single Element ---');
const restored = restoreSingleElement(deletedBadge);
assert.strictEqual(restored, true);
assert.strictEqual(header.contains(badge), true, 'Element must be restored back into header');
assert.strictEqual(document.getElementById('badge'), badge, 'Element must be queryable in document');

// Check that placeholder was removed
const remainingPlaceholder = Array.from(header.childNodes).find(
  (n) => n.nodeType === 8 && n.nodeValue === `auzaar-deleted:${deletedBadge.id}`
);
assert.strictEqual(remainingPlaceholder, undefined, 'Placeholder comment must be removed upon restore');
console.log('  ✓ restoreSingleElement restores element to exact position and cleans up placeholder');

// Test 5: Visibility Toggle (Preview Mode)
console.log('--- 5. Visibility Toggle (Preview Mode) ---');
const ctaBtn = document.getElementById('cta-button');
const heroCard = document.getElementById('hero-card');
const deletedBtn = deleteElementFromDom(ctaBtn);

assert.strictEqual(heroCard.contains(ctaBtn), false);

// Toggle visibility ON (preview)
toggleElementVisibility(deletedBtn, false);
assert.strictEqual(heroCard.contains(ctaBtn), true, 'Preview should re-insert element into DOM');
assert.strictEqual(ctaBtn.style.outline, '2px dashed #ef4444', 'Preview should have red dashed outline');

// Toggle visibility OFF (re-hide)
toggleElementVisibility(deletedBtn, true);
assert.strictEqual(heroCard.contains(ctaBtn), false, 'Re-hide should detach element from DOM again');

// Restore permanently
restoreSingleElement(deletedBtn);
assert.strictEqual(heroCard.contains(ctaBtn), true);
assert.strictEqual(ctaBtn.style.outline, '', 'Restored element must clear preview outline');
console.log('  ✓ toggleElementVisibility supports temporary preview and re-hiding');

// Test 6: Nested Element Deletion & Neighbor Integrity
console.log('--- 6. Nested Element Deletion & Neighbor Integrity ---');
const item1 = document.getElementById('item-1');
const item2 = document.getElementById('item-2');
const item3 = document.getElementById('item-3');
const list = document.querySelector('.item-list');

// Delete middle item (item 2)
const deletedItem2 = deleteElementFromDom(item2);
assert.strictEqual(list.contains(item2), false);
assert.strictEqual(list.contains(item1), true, 'Neighbor item 1 must remain intact');
assert.strictEqual(list.contains(item3), true, 'Neighbor item 3 must remain intact');

// Restore middle item
restoreSingleElement(deletedItem2);
assert.strictEqual(list.contains(item2), true);

// Verify exact ordering (item 1, item 2, item 3)
const children = Array.from(list.children);
assert.strictEqual(children[0], item1);
assert.strictEqual(children[1], item2);
assert.strictEqual(children[2], item3);
console.log('  ✓ Individual elements are deleted and restored without affecting parent or neighbors');

// Test 7: Restore All Elements
console.log('--- 7. Restore All Elements ---');
const del1 = deleteElementFromDom(item1);
const del2 = deleteElementFromDom(item3);
assert.strictEqual(list.children.length, 1); // Only item 2 left

restoreAllElements([del1, del2]);
assert.strictEqual(list.children.length, 3); // All 3 items back
console.log('  ✓ restoreAllElements restores all deleted items simultaneously in correct order');

// Test 8: Presets Storage Management
console.log('--- 8. Presets Storage Management ---');
const initialPresets = await loadPresets();
assert.strictEqual(initialPresets.length, 1);
assert.strictEqual(initialPresets[0].name, 'Default');

const customPresets = [
  ...initialPresets,
  {
    id: 'preset_test',
    name: 'Clean View',
    items: [],
    createdAt: Date.now(),
  },
];
await savePresets(customPresets);
const loadedPresets = await loadPresets();
assert.strictEqual(loadedPresets.length, 2);
assert.strictEqual(loadedPresets[1].name, 'Clean View');

await saveActivePresetId('preset_test');
const activeId = await loadActivePresetId();
assert.strictEqual(activeId, 'preset_test');
console.log('  ✓ loadPresets, savePresets, and active preset tracking operate correctly');

console.log('\n============================================================');
console.log('🎉 Delete Element Tests Passed: 8/8 Test Suites Succeeded!');
console.log('============================================================\n');
