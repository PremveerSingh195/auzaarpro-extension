import { JSDOM } from 'jsdom';
import assert from 'node:assert';

// Set up mock DOM environment
const dom = new JSDOM(`<!DOCTYPE html>
<html>
  <head><title>Test Page</title></head>
  <body>
    <div id="content">
      <img id="hero-img" class="media-object adaptive" src="https://example.com/original-hero.jpg" srcset="https://example.com/original-hero-2x.jpg 2x" />
      <picture id="picture-wrapper">
        <source srcset="https://example.com/art-directed.webp" type="image/webp" />
        <img class="pic-img" src="https://example.com/fallback.jpg" />
      </picture>
      <div id="bg-banner" style="background-image: url('https://example.com/banner.png');"></div>
    </div>
  </body>
</html>`, { url: 'https://mysite.com/article' });

global.window = dom.window;
global.document = dom.window.document;
global.Element = dom.window.Element;
global.HTMLElement = dom.window.HTMLElement;
global.HTMLImageElement = dom.window.HTMLImageElement;
global.MutationObserver = dom.window.MutationObserver;
global.CSS = { escape: (s) => s.replace(/([ #;?%&,.+*~\':"!^$[\]()=>|/@])/g, '\\$1') };

// Import the engine
const {
  getDomainKey,
  getStorageKey,
  generateElementSelector,
  generateDisplaySelector,
  applyImageReplacement,
  restoreSingleImageReplacement,
  restoreAllImageReplacements,
} = await import('./src/tools/image-replacer/imageReplacerEngine.ts');

console.log('🧪 Starting Image Replacer Engine Unit Tests...\n');

// Test 1: Domain & Storage Keys
console.log('--- 1. Domain & Storage Keys ---');
assert.strictEqual(getDomainKey(), 'mysite.com');
assert.strictEqual(getStorageKey(), 'toolbox_image_replacements_mysite.com');
console.log('  ✓ getDomainKey and getStorageKey return accurate keys');

// Test 2: Selectors
console.log('--- 2. Element & Display Selectors ---');
const heroImg = document.getElementById('hero-img');
const heroSelector = generateElementSelector(heroImg);
assert.strictEqual(heroSelector, '#hero-img');

const heroDisplay = generateDisplaySelector(heroImg);
assert.strictEqual(heroDisplay, 'img#hero-img');

const picImg = document.querySelector('.pic-img');
const picDisplay = generateDisplaySelector(picImg);
assert.strictEqual(picDisplay, 'img.pic-img');
console.log('  ✓ generateElementSelector & generateDisplaySelector output expected selectors');

// Test 3: Apply Replacement to Standard <img> with srcset
console.log('--- 3. Apply Replacement to <img> with srcset ---');
const replacement1 = {
  id: 'rep_1',
  selector: '#hero-img',
  displaySelector: 'img#hero-img',
  originalSrc: 'https://example.com/original-hero.jpg',
  replacementSrc: 'data:image/png;base64,REPLACED_HERO_DATA',
  sourceType: 'local',
  label: 'Local file',
  timestamp: Date.now(),
};

const applied1 = applyImageReplacement(replacement1);
assert.strictEqual(applied1, true);
assert.strictEqual(heroImg.src, 'data:image/png;base64,REPLACED_HERO_DATA');
assert.strictEqual(heroImg.hasAttribute('srcset'), false); // Removed to avoid browser override
assert.strictEqual(heroImg.getAttribute('data-toolbox-orig-src'), 'https://example.com/original-hero.jpg');
assert.strictEqual(heroImg.getAttribute('data-toolbox-orig-srcset'), 'https://example.com/original-hero-2x.jpg 2x');
assert.strictEqual(heroImg.getAttribute('data-toolbox-replaced-id'), 'rep_1');
console.log('  ✓ applyImageReplacement successfully swaps src, stores/clears srcset and sets tracking attributes');

// Test 4: Restore <img> back to original
console.log('--- 4. Restore <img> ---');
const restored1 = restoreSingleImageReplacement(replacement1);
assert.strictEqual(restored1, true);
assert.strictEqual(heroImg.src, 'https://example.com/original-hero.jpg');
assert.strictEqual(heroImg.getAttribute('srcset'), 'https://example.com/original-hero-2x.jpg 2x');
assert.strictEqual(heroImg.hasAttribute('data-toolbox-replaced-id'), false);
assert.strictEqual(heroImg.hasAttribute('data-toolbox-orig-src'), false);
assert.strictEqual(heroImg.hasAttribute('data-toolbox-orig-srcset'), false);
console.log('  ✓ restoreSingleImageReplacement cleanly restores original src, srcset and removes tags');

// Test 5: <picture> element replacement and <source> handling
console.log('--- 5. Picture <source> Replacement & Restoration ---');
const picReplacement = {
  id: 'rep_pic',
  selector: '.pic-img',
  displaySelector: 'img.pic-img',
  originalSrc: 'https://example.com/fallback.jpg',
  replacementSrc: 'https://cdn.example.com/new-pic.jpg',
  sourceType: 'url',
  label: 'cdn.example.com',
  timestamp: Date.now(),
};

applyImageReplacement(picReplacement);
const sourceTag = document.querySelector('#picture-wrapper source');
assert.strictEqual(sourceTag.srcset, 'https://cdn.example.com/new-pic.jpg');
assert.strictEqual(sourceTag.getAttribute('data-toolbox-orig-srcset'), 'https://example.com/art-directed.webp');
assert.strictEqual(picImg.src, 'https://cdn.example.com/new-pic.jpg');
console.log('  ✓ Picture sources updated to replacement URL to prevent layout overrides');

restoreSingleImageReplacement(picReplacement);
assert.strictEqual(sourceTag.srcset, 'https://example.com/art-directed.webp');
assert.strictEqual(sourceTag.hasAttribute('data-toolbox-orig-srcset'), false);
assert.strictEqual(picImg.src, 'https://example.com/fallback.jpg');
console.log('  ✓ Picture sources cleanly restored to original art direction');

// Test 6: Restore All
console.log('--- 6. Restore All Replacements ---');
applyImageReplacement(replacement1);
applyImageReplacement(picReplacement);
assert.strictEqual(heroImg.src, 'data:image/png;base64,REPLACED_HERO_DATA');
assert.strictEqual(picImg.src, 'https://cdn.example.com/new-pic.jpg');

restoreAllImageReplacements([replacement1, picReplacement]);
assert.strictEqual(heroImg.src, 'https://example.com/original-hero.jpg');
assert.strictEqual(picImg.src, 'https://example.com/fallback.jpg');
console.log('  ✓ restoreAllImageReplacements restores all DOM elements simultaneously');

console.log('\n============================================================');
console.log('🎉 Image Replacer Tests Passed: 6/6 Suites Succeeded!');
console.log('============================================================\n');
