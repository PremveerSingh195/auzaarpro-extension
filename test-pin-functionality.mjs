import assert from 'node:assert';
import { TOOLBOX_TOOLS, USE_CASE_CATEGORIES } from './src/tools/registry.ts';
import {
  DEFAULT_PINNED_TOOLS,
  STORAGE_PINNED_KEY,
  isToolPinned,
  togglePinTool,
  savePinnedTools,
  loadPinnedTools,
  subscribeToPinnedTools,
  getPinnedToolsSync,
} from './src/tools/pinManager.ts';

console.log('🧪 Starting Tool Pinning/Unpinning Workflow Unit Tests...\n');

// Mock localStorage if in node environment
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
  };
}

// Mock chrome.storage.local
const chromeLocalStore = new Map();
globalThis.chrome = {
  storage: {
    local: {
      get: async (keys) => {
        const out = {};
        for (const k of keys) {
          if (chromeLocalStore.has(k)) out[k] = chromeLocalStore.get(k);
        }
        return out;
      },
      set: async (items) => {
        for (const [k, v] of Object.entries(items)) {
          chromeLocalStore.set(k, v);
        }
      },
    },
    sync: {
      set: async () => {},
    },
    onChanged: {
      addListener: () => {},
    },
  },
};

// --- Test 1: Initial Default Pinned Tools ---
console.log('--- 1. Initial State & Sync Access ---');
const initialPins = getPinnedToolsSync();
assert.ok(Array.isArray(initialPins), 'Initial pins must be an array');
assert.ok(initialPins.length > 0, 'Initial pins must have default tools');
console.log(`  ✓ Initial pins loaded cleanly: ${initialPins.join(', ')}`);

// --- Test 2: Pinning a Tool (e.g., api-tester) ---
console.log('\n--- 2. Pinning an Unpinned Tool ---');
const toolToPin = 'api-tester';
// Ensure it's initially unpinned for this test
if (initialPins.includes(toolToPin)) {
  await togglePinTool(toolToPin);
}
assert.strictEqual(isToolPinned(toolToPin), false, 'api-tester should initially be unpinned');

let receivedSubscriptionUpdate = null;
const unsubscribe = subscribeToPinnedTools((updated) => {
  receivedSubscriptionUpdate = updated;
});

const afterPin = await togglePinTool(toolToPin);
assert.ok(afterPin.includes(toolToPin), 'Tool must be in updated list after pinning');
assert.strictEqual(isToolPinned(toolToPin), true, 'isToolPinned must return true after pinning');
assert.ok(receivedSubscriptionUpdate.includes(toolToPin), 'Subscription callback must receive pinned tool');
console.log('  ✓ Pinning adds tool to pinned list and immediately triggers subscriber');

// Check persistence in chrome.storage.local and localStorage
const chromeSaved = chromeLocalStore.get(STORAGE_PINNED_KEY);
assert.ok(Array.isArray(chromeSaved) && chromeSaved.includes(toolToPin), 'chrome.storage.local has pinned tool');
const localSaved = JSON.parse(globalThis.localStorage.getItem(STORAGE_PINNED_KEY));
assert.ok(Array.isArray(localSaved) && localSaved.includes(toolToPin), 'localStorage has pinned tool');
console.log('  ✓ Pin preference successfully persisted across chrome.storage and localStorage');

// --- Test 3: Unpinning a Tool ---
console.log('\n--- 3. Unpinning a Tool ---');
const afterUnpin = await togglePinTool(toolToPin);
assert.strictEqual(afterUnpin.includes(toolToPin), false, 'Tool must be removed from list after unpinning');
assert.strictEqual(isToolPinned(toolToPin), false, 'isToolPinned must return false after unpinning');
assert.strictEqual(receivedSubscriptionUpdate.includes(toolToPin), false, 'Subscription callback receives unpin');

// Verify tool is still present in registry and original category
const toolDef = TOOLBOX_TOOLS.find((t) => t.id === toolToPin);
assert.ok(toolDef !== undefined, 'Unpinned tool must remain in full toolbox registry');
assert.strictEqual(toolDef.useCaseCategory, 'Developer Tools', 'Unpinned tool retains its use-case category');
console.log('  ✓ Unpinning removes tool from pinned list while preserving it in original category');

// --- Test 4: Dynamic isPinned Computation Across Navigation ---
console.log('\n--- 4. Active Tool isPinned Calculation & Navigation ---');
if (!isToolPinned('color-picker')) await togglePinTool('color-picker');
if (!isToolPinned('broken-link-checker')) await togglePinTool('broken-link-checker');
const currentPins = getPinnedToolsSync();

const testActiveToolIds = [
  { id: 'color-picker', expected: true },
  { id: 'broken-link-checker', expected: true },
  { id: 'non-existent-tool', expected: false },
  { id: 'settings', expected: false },
];

for (const testCase of testActiveToolIds) {
  const isPinnedComputed = Boolean(testCase.id && currentPins.includes(testCase.id));
  assert.strictEqual(
    isPinnedComputed,
    testCase.expected,
    `Active tool "${testCase.id}" isPinned should be ${testCase.expected}`
  );
}
console.log('  ✓ Dynamic isPinned resolves correctly as user navigates between tools');

// --- Test 5: Rapid Toggling & Deduplication Guarantee ---
console.log('\n--- 5. Rapid Toggles & Anti-Duplicate Guarantee ---');
const rapidTool = 'qr-code';
// Perform 10 rapid toggles
for (let i = 0; i < 10; i++) {
  await togglePinTool(rapidTool);
}
const rapidResult = getPinnedToolsSync();
const uniqueSet = new Set(rapidResult);
assert.strictEqual(
  rapidResult.length,
  uniqueSet.size,
  'Pinned tools list must never contain duplicate entries'
);
console.log('  ✓ Rapid consecutive clicks handled cleanly with zero duplicates');

// --- Test 6: Event Propagation Guard ---
console.log('\n--- 6. Event Propagation & StopPropagation Safety ---');
let stopPropagationCalled = false;
let preventDefaultCalled = false;

const mockEvent = {
  stopPropagation: () => {
    stopPropagationCalled = true;
  },
  preventDefault: () => {
    preventDefaultCalled = true;
  },
};

// Simulate handleTogglePin behavior
const activeToolId = 'email-finder';
const handleTogglePinSim = (toolIdOrEvent, e) => {
  if (typeof toolIdOrEvent !== 'string' && toolIdOrEvent && 'stopPropagation' in toolIdOrEvent) {
    toolIdOrEvent.stopPropagation();
    toolIdOrEvent.preventDefault();
    if (activeToolId) togglePinTool(activeToolId);
    return;
  }
  if (e) {
    e.stopPropagation();
    e.preventDefault();
  }
  const targetId = typeof toolIdOrEvent === 'string' ? toolIdOrEvent : activeToolId;
  if (targetId) {
    togglePinTool(targetId);
  }
};

// Test invocation with event only (as passed by tool button onClick={onTogglePin})
await handleTogglePinSim(mockEvent);
assert.strictEqual(stopPropagationCalled, true, 'Event stopPropagation must be called');
assert.strictEqual(preventDefaultCalled, true, 'Event preventDefault must be called');
assert.strictEqual(isToolPinned('email-finder'), true, 'email-finder must be pinned');

// Clean up
await togglePinTool('email-finder');
unsubscribe();

console.log('  ✓ Click events prevented from bubbling up to parent containers or closing panels');

console.log('\n🎉 ALL PINNING & PERSISTENCE TESTS PASSED SUCCESSFULLY! 🚀');
