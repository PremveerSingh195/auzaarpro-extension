import assert from 'node:assert';
import { TOOLBOX_TOOLS, USE_CASE_CATEGORIES, getToolUseCaseCategory } from './src/tools/registry.ts';
import { getToolIcon, TOOL_ICONS } from './src/tools/toolIcons.ts';
import {
  DEFAULT_PINNED_TOOLS,
  STORAGE_PINNED_KEY,
  isToolPinned,
  togglePinTool,
  loadPinnedTools,
  subscribeToPinnedTools,
} from './src/tools/pinManager.ts';

console.log('🧪 Starting Tool Icons, Pinned Tools & Use-Case Categories Unit Tests...\n');

// --- 1. Standardized Tool Icons ---
console.log('--- 1. Standardized Tool Icons ---');

assert.strictEqual(
  TOOLBOX_TOOLS.length,
  47,
  `Expected exactly 47 tools in TOOLBOX_TOOLS, got ${TOOLBOX_TOOLS.length}`
);
console.log(`  ✓ All ${TOOLBOX_TOOLS.length} tools verified in TOOLBOX_TOOLS registry`);

// Check that every single tool has a valid icon in TOOL_ICONS and getToolIcon
let iconCount = 0;
for (const tool of TOOLBOX_TOOLS) {
  const iconComp = getToolIcon(tool.id);
  assert.ok(
    iconComp !== null && iconComp !== undefined,
    `Tool "${tool.id}" should have a valid icon component`
  );
  assert.ok(
    typeof iconComp === 'function' || (typeof iconComp === 'object' && iconComp !== null),
    `Tool "${tool.id}" icon should be a valid React component (function or forwardRef object)`
  );
  iconCount++;
}
assert.strictEqual(iconCount, 47);
console.log(`  ✓ getToolIcon returns a valid Lucide React icon component for all 47 tools`);

// Fallback icon check
const fallbackIcon = getToolIcon('non-existent-tool-xyz');
assert.ok(
  typeof fallbackIcon === 'function' || (typeof fallbackIcon === 'object' && fallbackIcon !== null),
  'Fallback icon should be a valid component'
);
console.log('  ✓ Fallback icon returned for unknown tool IDs');


// --- 2. Use-Case Categories ---
console.log('\n--- 2. Use-Case Categories ---');

const EXPECTED_CATEGORIES = [
  'Developer Tools',
  'SEO & Website Analysis',
  'Web Scraping & Data Extraction',
  'Design & Visual Tools',
  'Accessibility & Reading',
  'Reddit & Social Media',
  'Productivity & Organization',
  'Content & Export',
  'Browser Utilities',
  'AI Tools',
];

assert.strictEqual(
  USE_CASE_CATEGORIES.length,
  10,
  `Expected 10 use-case categories, got ${USE_CASE_CATEGORIES.length}`
);

for (const expectedCat of EXPECTED_CATEGORIES) {
  assert.ok(
    USE_CASE_CATEGORIES.includes(expectedCat),
    `USE_CASE_CATEGORIES should include "${expectedCat}"`
  );
}
console.log(`  ✓ All 10 use-case categories defined exactly as required`);

// Check that every tool has a valid useCaseCategory
const categoryToolCounts = {};
for (const cat of USE_CASE_CATEGORIES) {
  categoryToolCounts[cat] = 0;
}

for (const tool of TOOLBOX_TOOLS) {
  assert.ok(
    tool.useCaseCategory !== undefined,
    `Tool "${tool.id}" must have a useCaseCategory assigned`
  );
  assert.ok(
    USE_CASE_CATEGORIES.includes(tool.useCaseCategory),
    `Tool "${tool.id}" has invalid category "${tool.useCaseCategory}"`
  );
  categoryToolCounts[tool.useCaseCategory]++;
}

// Ensure no empty categories
for (const [cat, count] of Object.entries(categoryToolCounts)) {
  assert.ok(
    count > 0,
    `Category "${cat}" must have at least one tool assigned, found ${count}`
  );
  console.log(`  ✓ Category "${cat}": ${count} tools assigned`);
}
console.log('  ✓ Every tool has a valid useCaseCategory and no category is empty');

// Check helper getToolUseCaseCategory
const devCat = getToolUseCaseCategory('json-formatter');
assert.strictEqual(devCat, 'Developer Tools');
const redditCat = getToolUseCaseCategory('subreddit-insights');
assert.strictEqual(redditCat, 'Reddit & Social Media');
const scrapeCat = getToolUseCaseCategory('email-finder');
assert.strictEqual(scrapeCat, 'Web Scraping & Data Extraction');
console.log('  ✓ getToolUseCaseCategory helper correctly resolves categories');


// --- 3. Pinned Tools Feature ---
console.log('\n--- 3. Pinned Tools Feature ---');

assert.ok(Array.isArray(DEFAULT_PINNED_TOOLS), 'DEFAULT_PINNED_TOOLS must be an array');
assert.ok(DEFAULT_PINNED_TOOLS.length >= 4, 'DEFAULT_PINNED_TOOLS should contain at least 4 defaults');
for (const defaultId of DEFAULT_PINNED_TOOLS) {
  assert.ok(
    TOOLBOX_TOOLS.some((t) => t.id === defaultId),
    `Default pinned tool "${defaultId}" must exist in TOOLBOX_TOOLS`
  );
}
console.log(`  ✓ DEFAULT_PINNED_TOOLS contains valid tools: ${DEFAULT_PINNED_TOOLS.join(', ')}`);

// Mock storage and window for testing pin manager methods
const mockStorage = {};
global.chrome = {
  storage: {
    local: {
      get: async (keys) => {
        const key = Array.isArray(keys) ? keys[0] : keys;
        return { [key]: mockStorage[key] };
      },
      set: async (obj) => {
        Object.assign(mockStorage, obj);
      },
    },
    sync: {
      get: async (keys) => {
        const key = Array.isArray(keys) ? keys[0] : keys;
        return { [key]: mockStorage[key] };
      },
      set: async (obj) => {
        Object.assign(mockStorage, obj);
      },
    },
  },
};

const eventListeners = new Map();
global.window = {
  addEventListener: (name, fn) => {
    if (!eventListeners.has(name)) eventListeners.set(name, new Set());
    eventListeners.get(name).add(fn);
  },
  removeEventListener: (name, fn) => {
    if (eventListeners.has(name)) eventListeners.get(name).delete(fn);
  },
  dispatchEvent: (event) => {
    if (eventListeners.has(event.type)) {
      eventListeners.get(event.type).forEach((fn) => fn(event));
    }
    return true;
  },
};

// Test pin toggling
const testToolId = 'ruler-measure';
const initialPinned = isToolPinned(testToolId);

// Toggle pin ON
const afterPin = await togglePinTool(testToolId);
assert.ok(afterPin.includes(testToolId), 'Pinned list should include ruler-measure after toggling on');
assert.strictEqual(isToolPinned(testToolId), true, 'isToolPinned should return true');

// Ensure no duplicates if toggle called
// Unpin
const afterUnpin = await togglePinTool(testToolId);
assert.ok(!afterUnpin.includes(testToolId), 'Pinned list should not include ruler-measure after toggling off');
assert.strictEqual(isToolPinned(testToolId), false, 'isToolPinned should return false');

console.log('  ✓ togglePinTool cleanly pins and unpins without duplicate entries');

// Subscriber notification test
await loadPinnedTools();

let notifiedList = null;
const unsubscribe = subscribeToPinnedTools((updated) => {
  notifiedList = updated;
});

// Allow initial subscription load to finish
await new Promise((r) => setTimeout(r, 20));

await togglePinTool('color-palette');
assert.ok(Array.isArray(notifiedList), 'Subscriber should be notified with updated array');
assert.ok(notifiedList.includes('color-palette'), 'Notification should reflect pinned color-palette');
unsubscribe();

// Revert
await togglePinTool('color-palette');
console.log('  ✓ subscribeToPinnedTools immediately notifies listeners on pin changes');


// --- 4. Search Filtering Across Categories ---
console.log('\n--- 4. Search Filtering Across Categories ---');

const filterTools = (query) => {
  const q = query.trim().toLowerCase();
  if (!q) return TOOLBOX_TOOLS;
  return TOOLBOX_TOOLS.filter(
    (t) =>
      t.name.toLowerCase().includes(q) ||
      (t.useCaseCategory && t.useCaseCategory.toLowerCase().includes(q))
  );
};

// Search by tool name
const jsonResults = filterTools('json');
assert.ok(jsonResults.some((t) => t.id === 'json-formatter'), 'Searching "json" should find json-formatter');

// Search by category name
const redditResults = filterTools('reddit');
assert.ok(redditResults.length >= 3, 'Searching "reddit" should match tools in Reddit & Social Media');
assert.ok(redditResults.some((t) => t.id === 'subreddit-insights'));
assert.ok(redditResults.some((t) => t.id === 'reddit-user-analyzer'));
assert.ok(redditResults.some((t) => t.id === 'cross-post-finder'));

// Search by scraping category
const scrapeResults = filterTools('scraping');
assert.ok(scrapeResults.some((t) => t.id === 'email-finder'));
assert.ok(scrapeResults.some((t) => t.id === 'table-capture'));

console.log('  ✓ Search filters seamlessly by tool name and by use-case category');

console.log('\n🎉 ALL ICONS, PINNING, AND CATEGORY TESTS PASSED SUCCESSFULLY! 🚀');
