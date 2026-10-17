import assert from 'assert';
import {
  createStickyNote,
  updateStickyNoteText,
  updateStickyNoteColor,
  updateStickyNotePosition,
  updateStickyNoteSize,
  deleteStickyNote,
  clearAllStickyNotes,
  filterStickyNotes,
  formatRelativeTime,
  getStickyNotes,
  subscribeStickyNotes,
  createStickyNoteOnPage,
  updateStickyNoteTextById,
  updateStickyNoteColorById,
  deleteStickyNoteById,
  getStickyNotesVisibility,
  setStickyNotesVisibility,
  subscribeStickyVisibility,
  resetStickyNotesCacheForTesting,
} from './src/tools/sticky-notes/stickyNotesEngine.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Sticky Notes Tool Unit Tests...\n');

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

// Mock localStorage for Node test runner
const storageMap = new Map();
global.localStorage = {
  getItem: (key) => storageMap.get(key) || null,
  setItem: (key, val) => storageMap.set(key, val),
  removeItem: (key) => storageMap.delete(key),
  clear: () => storageMap.clear(),
};
global.window = {
  innerWidth: 1920,
  innerHeight: 1080,
  location: { hostname: 'chatgpt.com', pathname: '/api/edge' },
  dispatchEvent: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
};

// ========================================================
// 1. Tool Registry Verification
// ========================================================
console.log('--- 1. Registry & Tool Metadata ---');

runTest('Registry', 'sticky-notes is registered in TOOLBOX_TOOLS with correct metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'sticky-notes');
  assert.ok(tool, 'sticky-notes tool must exist in registry');
  assert.strictEqual(tool.name, 'Sticky Notes');
  assert.strictEqual(tool.category, 'Productivity');
  assert.strictEqual(tool.shortcut, '⌥⇧N');
  assert.strictEqual(tool.accentColor, '#facc15');
  assert.strictEqual(tool.description, 'Drop notes anywhere · drag · 6 colors · per-site persist');
});

// ========================================================
// 2. Note Creation & Dimensions
// ========================================================
console.log('--- 2. Note Creation & Dimensions ---');

runTest('Create Note', 'createStickyNote initializes note with valid geometry, domain, and color', () => {
  let notes = [];
  notes = createStickyNote(notes, 'chatgpt.com', '/c/123', 'yellow', 150, 150, 240, 200);

  assert.strictEqual(notes.length, 1);
  assert.strictEqual(notes[0].domain, 'chatgpt.com');
  assert.strictEqual(notes[0].pathname, '/c/123');
  assert.strictEqual(notes[0].color, 'yellow');
  assert.strictEqual(notes[0].x, 150);
  assert.strictEqual(notes[0].y, 150);
  assert.strictEqual(notes[0].width, 240);
  assert.strictEqual(notes[0].height, 200);
  assert.strictEqual(notes[0].text, '');
  assert.ok(notes[0].id.startsWith('note-'));
  assert.ok(notes[0].createdAt > 0);
});

// ========================================================
// 3. Edit Text & Colors
// ========================================================
console.log('--- 3. Edit Text & Colors ---');

runTest('Update Note', 'updateStickyNoteText modifies text and updates timestamp', () => {
  let notes = [
    { id: '1', domain: 'chatgpt.com', pathname: '/', text: 'Draft', color: 'yellow', x: 50, y: 50, width: 200, height: 160, createdAt: 1, updatedAt: 1 },
  ];

  notes = updateStickyNoteText(notes, '1', 'Updated Note Content');
  assert.strictEqual(notes[0].text, 'Updated Note Content');
  assert.ok(notes[0].updatedAt > 1);
});

runTest('Update Color', 'updateStickyNoteColor switches to any of the 6 palette colors', () => {
  let notes = [
    { id: '1', domain: 'chatgpt.com', pathname: '/', text: 'Note', color: 'yellow', x: 50, y: 50, width: 200, height: 160, createdAt: 1, updatedAt: 1 },
  ];

  notes = updateStickyNoteColor(notes, '1', 'pink');
  assert.strictEqual(notes[0].color, 'pink');

  notes = updateStickyNoteColor(notes, '1', 'blue');
  assert.strictEqual(notes[0].color, 'blue');
});

// ========================================================
// 4. Position & Geometry
// ========================================================
console.log('--- 4. Position & Geometry ---');

runTest('Position', 'updateStickyNotePosition updates on-screen coordinates accurately', () => {
  let notes = [
    { id: '1', domain: 'chatgpt.com', pathname: '/', text: 'Note', color: 'yellow', x: 50, y: 50, width: 200, height: 160, createdAt: 1, updatedAt: 1 },
  ];

  notes = updateStickyNotePosition(notes, '1', 320, 450);
  assert.strictEqual(notes[0].x, 320);
  assert.strictEqual(notes[0].y, 450);
});

runTest('Size', 'updateStickyNoteSize updates dimensions while enforcing minimum boundaries', () => {
  let notes = [
    { id: '1', domain: 'chatgpt.com', pathname: '/', text: 'Note', color: 'yellow', x: 50, y: 50, width: 200, height: 160, createdAt: 1, updatedAt: 1 },
  ];

  notes = updateStickyNoteSize(notes, '1', 300, 250);
  assert.strictEqual(notes[0].width, 300);
  assert.strictEqual(notes[0].height, 250);

  // Attempting too small dimensions
  notes = updateStickyNoteSize(notes, '1', 50, 40);
  assert.ok(notes[0].width >= 160, 'Enforces minimum width');
  assert.ok(notes[0].height >= 120, 'Enforces minimum height');
});

// ========================================================
// 5. Deletion & Scoped Clearing
// ========================================================
console.log('--- 5. Deletion & Scoped Clearing ---');

runTest('Delete', 'deleteStickyNote removes targeted note from list', () => {
  let notes = [
    { id: '1', domain: 'chatgpt.com', pathname: '/', text: 'A', color: 'yellow', x: 0, y: 0, width: 200, height: 150, createdAt: 1, updatedAt: 1 },
    { id: '2', domain: 'chatgpt.com', pathname: '/', text: 'B', color: 'pink', x: 0, y: 0, width: 200, height: 150, createdAt: 2, updatedAt: 2 },
  ];

  notes = deleteStickyNote(notes, '1');
  assert.strictEqual(notes.length, 1);
  assert.strictEqual(notes[0].id, '2');
});

runTest('Clear Scoped', 'clearAllStickyNotes clears either page-specific or site-wide notes', () => {
  let notes = [
    { id: '1', domain: 'chatgpt.com', pathname: '/page1', text: 'P1', color: 'yellow', x: 0, y: 0, width: 200, height: 150, createdAt: 1, updatedAt: 1 },
    { id: '2', domain: 'chatgpt.com', pathname: '/page2', text: 'P2', color: 'green', x: 0, y: 0, width: 200, height: 150, createdAt: 2, updatedAt: 2 },
    { id: '3', domain: 'github.com', pathname: '/page1', text: 'GH', color: 'blue', x: 0, y: 0, width: 200, height: 150, createdAt: 3, updatedAt: 3 },
  ];

  // Clear only /page1 on chatgpt.com
  let clearedPage = clearAllStickyNotes(notes, 'chatgpt.com', '/page1', 'page');
  assert.strictEqual(clearedPage.length, 2);
  assert.ok(!clearedPage.some((n) => n.id === '1'));
  assert.ok(clearedPage.some((n) => n.id === '2'));
  assert.ok(clearedPage.some((n) => n.id === '3'));

  // Clear entire chatgpt.com site
  let clearedSite = clearAllStickyNotes(notes, 'chatgpt.com', '/page1', 'site');
  assert.strictEqual(clearedSite.length, 1);
  assert.strictEqual(clearedSite[0].domain, 'github.com');
});

// ========================================================
// 6. Filtering & Relative Time
// ========================================================
console.log('--- 6. Filtering & Relative Time ---');

runTest('Filtering', 'filterStickyNotes correctly partitions notes by site vs page', () => {
  const sample = [
    { id: '1', domain: 'chatgpt.com', pathname: '/chat', text: 'A', color: 'yellow', x: 0, y: 0, width: 200, height: 150, createdAt: 1, updatedAt: 1 },
    { id: '2', domain: 'chatgpt.com', pathname: '/settings', text: 'B', color: 'yellow', x: 0, y: 0, width: 200, height: 150, createdAt: 2, updatedAt: 2 },
    { id: '3', domain: 'google.com', pathname: '/chat', text: 'C', color: 'yellow', x: 0, y: 0, width: 200, height: 150, createdAt: 3, updatedAt: 3 },
  ];

  const siteNotes = filterStickyNotes(sample, 'chatgpt.com', '/chat', 'site');
  assert.strictEqual(siteNotes.length, 2);

  const pageNotes = filterStickyNotes(sample, 'chatgpt.com', '/chat', 'page');
  assert.strictEqual(pageNotes.length, 1);
  assert.strictEqual(pageNotes[0].id, '1');
});

runTest('Relative Time', 'formatRelativeTime returns readable human relative time', () => {
  const now = Date.now();
  assert.strictEqual(formatRelativeTime(now - 10000), 'just now');
  assert.strictEqual(formatRelativeTime(now - 120000), '2m ago');
  assert.strictEqual(formatRelativeTime(now - 7200000), '2h ago');
});

// ========================================================
// 7. Lifecycle Decoupling & Reactive Store Subscriptions
// ========================================================
console.log('--- 7. Lifecycle Decoupling & Reactive Store ---');

runTest('Decoupled Lifecycle', 'notes persist in storage and overlay store when tool panel unmounts', () => {
  storageMap.clear();
  resetStickyNotesCacheForTesting();

  let overlayReceivedNotes = [];
  const unsubscribeOverlay = subscribeStickyNotes((notes) => {
    overlayReceivedNotes = notes;
  });

  // 1. Tool is opened, user creates a note
  let toolReceivedNotes = [];
  const unsubscribeTool = subscribeStickyNotes((notes) => {
    toolReceivedNotes = notes;
  });

  createStickyNoteOnPage('chatgpt.com', '/api/edge', 'yellow', 100, 100);
  assert.strictEqual(overlayReceivedNotes.length, 1);
  assert.strictEqual(toolReceivedNotes.length, 1);
  const noteId = overlayReceivedNotes[0].id;

  // 2. User edits text on the on-page note
  updateStickyNoteTextById(noteId, 'Persistent content');
  assert.strictEqual(overlayReceivedNotes[0].text, 'Persistent content');
  assert.strictEqual(toolReceivedNotes[0].text, 'Persistent content');

  // 3. User closes the tool (tool unmounts and cleans up its own listener)
  unsubscribeTool();

  // 4. Verification: The note remains visible and active in the overlay store
  assert.strictEqual(overlayReceivedNotes.length, 1);
  assert.strictEqual(overlayReceivedNotes[0].text, 'Persistent content');

  // 5. User changes color or position while tool is closed
  updateStickyNoteColorById(noteId, 'pink');
  assert.strictEqual(overlayReceivedNotes[0].color, 'pink');

  // 6. User reopens the tool panel later
  let reopenedToolNotes = [];
  const unsubscribeReopenedTool = subscribeStickyNotes((notes) => {
    reopenedToolNotes = notes;
  });

  // Reopened tool immediately sees existing note, NO duplicates created
  assert.strictEqual(reopenedToolNotes.length, 1);
  assert.strictEqual(reopenedToolNotes[0].id, noteId);
  assert.strictEqual(reopenedToolNotes[0].color, 'pink');
  assert.strictEqual(reopenedToolNotes[0].text, 'Persistent content');

  // Clean up
  unsubscribeReopenedTool();
  unsubscribeOverlay();
});

runTest('Visibility Subscription', 'visibility state persists and notifies subscribers without deleting notes', () => {
  let currentVisibility = true;
  const unsub = subscribeStickyVisibility((vis) => {
    currentVisibility = vis;
  });

  assert.strictEqual(currentVisibility, true);
  setStickyNotesVisibility(false);
  assert.strictEqual(currentVisibility, false);
  assert.strictEqual(getStickyNotesVisibility(), false);

  setStickyNotesVisibility(true);
  assert.strictEqual(currentVisibility, true);

  unsub();
});

console.log(`\n🎉 All ${passedTests} tests passed successfully! (${totalTests} total)\n`);
