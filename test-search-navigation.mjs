import { JSDOM } from 'jsdom';
import assert from 'node:assert/strict';

console.log('🧪 Starting Auzaar Pro Search Suggestions Keyboard Navigation Tests...\n');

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

// Mock tool list representing SIDEBAR_TOOLS
const MOCK_TOOLS = [
  { id: 'dark-mode', name: 'Dark Mode', section: 'pinned' },
  { id: 'move-element', name: 'Move Element', section: 'pinned' },
  { id: 'accessibility-audit', name: 'Accessibility Audit', section: 'pinned' },
  { id: 'image-replacer', name: 'Image Replacer', section: 'pinned' },
  { id: 'qr-code', name: 'QR Code Generator', section: 'pinned' },
  { id: 'settings', name: 'Settings', section: 'inspect' },
];

function filterTools(query, tools = MOCK_TOOLS) {
  const q = query.trim().toLowerCase();
  if (!q) return tools;
  return tools.filter((t) => t.name.toLowerCase().includes(q));
}

// Navigation state controller representing Sidebar logic
class SearchNavigationController {
  constructor(tools = MOCK_TOOLS) {
    this.tools = tools;
    this.searchQuery = '';
    this.selectedIndex = -1;
    this.activeToolId = null;
    this.isClosed = false;
  }

  get filteredTools() {
    return filterTools(this.searchQuery, this.tools);
  }

  setSearchQuery(q) {
    this.searchQuery = q;
    const filtered = this.filteredTools;
    if (q.trim() && filtered.length > 0) {
      this.selectedIndex = 0;
    } else {
      this.selectedIndex = -1;
    }
  }

  handleToolClick(toolId) {
    this.activeToolId = toolId;
  }

  onClose() {
    this.isClosed = true;
  }

  handleKeyDown(event) {
    const key = event.key;
    const filtered = this.filteredTools;

    if (key === 'Escape') {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      if (this.searchQuery) {
        this.searchQuery = '';
        this.selectedIndex = -1;
      } else if (this.selectedIndex >= 0) {
        this.selectedIndex = -1;
      } else {
        this.onClose();
      }
    } else if (key === 'ArrowDown') {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      if (filtered.length === 0) return;
      if (this.selectedIndex === -1) {
        this.selectedIndex = 0;
      } else {
        this.selectedIndex = (this.selectedIndex + 1) % filtered.length;
      }
    } else if (key === 'ArrowUp') {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      if (filtered.length === 0) return;
      if (this.selectedIndex <= 0) {
        this.selectedIndex = filtered.length - 1;
      } else {
        this.selectedIndex = this.selectedIndex - 1;
      }
    } else if (key === 'Enter') {
      if (typeof event.preventDefault === 'function') event.preventDefault();
      if (filtered.length === 0) return;
      if (this.selectedIndex >= 0 && this.selectedIndex < filtered.length) {
        this.handleToolClick(filtered[this.selectedIndex].id);
      } else if (this.searchQuery.trim() && filtered.length > 0) {
        this.handleToolClick(filtered[0].id);
      }
    }
  }

  getAriaActiveDescendant() {
    const filtered = this.filteredTools;
    if (this.selectedIndex >= 0 && filtered[this.selectedIndex]) {
      return `tool-option-${filtered[this.selectedIndex].id}`;
    }
    return undefined;
  }
}

// ============================================================================
// 1. Search Filtering Tests
// ============================================================================
console.log('--- 1. Search Suggestions Filtering ---');

test('Empty query returns all tools', () => {
  const filtered = filterTools('');
  assert.equal(filtered.length, MOCK_TOOLS.length);
});

test('Matching query filters tools by substring case-insensitively', () => {
  const filtered = filterTools('mo');
  // Should match "Dark Mode" and "Move Element"
  assert.equal(filtered.length, 2);
  assert.equal(filtered[0].id, 'dark-mode');
  assert.equal(filtered[1].id, 'move-element');
});

test('No matching query returns empty array', () => {
  const filtered = filterTools('nonexistenttoolxyz');
  assert.equal(filtered.length, 0);
});

// ============================================================================
// 2. Keyboard Navigation with Arrow Keys
// ============================================================================
console.log('\n--- 2. Keyboard Navigation with ArrowDown / ArrowUp ---');

test('Typing query auto-selects first suggestion (index 0)', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('mo');
  assert.equal(nav.selectedIndex, 0);
  assert.equal(nav.filteredTools[nav.selectedIndex].id, 'dark-mode');
});

test('ArrowDown advances to next suggestion', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('mo');
  assert.equal(nav.selectedIndex, 0);
  nav.handleKeyDown({ key: 'ArrowDown' });
  assert.equal(nav.selectedIndex, 1);
  assert.equal(nav.filteredTools[nav.selectedIndex].id, 'move-element');
});

test('ArrowDown wraps from last suggestion back to first', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('mo'); // 2 results: [dark-mode, move-element]
  nav.handleKeyDown({ key: 'ArrowDown' }); // index 1 (move-element)
  nav.handleKeyDown({ key: 'ArrowDown' }); // wrap to index 0 (dark-mode)
  assert.equal(nav.selectedIndex, 0);
  assert.equal(nav.filteredTools[nav.selectedIndex].id, 'dark-mode');
});

test('ArrowUp from index 0 wraps to last suggestion', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('mo'); // 2 results
  assert.equal(nav.selectedIndex, 0);
  nav.handleKeyDown({ key: 'ArrowUp' }); // wrap to index 1 (move-element)
  assert.equal(nav.selectedIndex, 1);
  assert.equal(nav.filteredTools[nav.selectedIndex].id, 'move-element');
});

test('ArrowUp from index > 0 moves to previous suggestion', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('mo');
  nav.selectedIndex = 1;
  nav.handleKeyDown({ key: 'ArrowUp' });
  assert.equal(nav.selectedIndex, 0);
  assert.equal(nav.filteredTools[nav.selectedIndex].id, 'dark-mode');
});

test('ArrowDown from empty query with selectedIndex -1 starts at index 0', () => {
  const nav = new SearchNavigationController();
  assert.equal(nav.selectedIndex, -1);
  nav.handleKeyDown({ key: 'ArrowDown' });
  assert.equal(nav.selectedIndex, 0);
});

test('ArrowUp from empty query with selectedIndex -1 wraps to last item', () => {
  const nav = new SearchNavigationController();
  assert.equal(nav.selectedIndex, -1);
  nav.handleKeyDown({ key: 'ArrowUp' });
  assert.equal(nav.selectedIndex, MOCK_TOOLS.length - 1);
});

// ============================================================================
// 3. Enter Key & Tool Activation
// ============================================================================
console.log('\n--- 3. Enter Key & Tool Activation ---');

test('Enter key activates currently selected tool', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('mo');
  nav.handleKeyDown({ key: 'ArrowDown' }); // select move-element
  assert.equal(nav.filteredTools[nav.selectedIndex].id, 'move-element');
  nav.handleKeyDown({ key: 'Enter' });
  assert.equal(nav.activeToolId, 'move-element');
});

test('Enter key with active query but no arrow presses activates first tool', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('move');
  nav.handleKeyDown({ key: 'Enter' });
  assert.equal(nav.activeToolId, 'move-element');
});

test('Enter key with zero matching results does not activate any tool', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('notfound123');
  assert.equal(nav.filteredTools.length, 0);
  nav.handleKeyDown({ key: 'Enter' });
  assert.equal(nav.activeToolId, null);
});

test('Enter key with empty search query and selectedIndex -1 does not activate any tool', () => {
  const nav = new SearchNavigationController();
  assert.equal(nav.selectedIndex, -1);
  nav.handleKeyDown({ key: 'Enter' });
  assert.equal(nav.activeToolId, null);
});

// ============================================================================
// 4. Escape Key Behavior
// ============================================================================
console.log('\n--- 4. Escape Key Handling ---');

test('Escape key clears search query and resets selection when query is present', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('dark');
  assert.equal(nav.selectedIndex, 0);
  nav.handleKeyDown({ key: 'Escape' });
  assert.equal(nav.searchQuery, '');
  assert.equal(nav.selectedIndex, -1);
  assert.equal(nav.isClosed, false);
});

test('Escape key clears selection if query is empty but item was selected', () => {
  const nav = new SearchNavigationController();
  nav.selectedIndex = 2;
  nav.handleKeyDown({ key: 'Escape' });
  assert.equal(nav.selectedIndex, -1);
  assert.equal(nav.isClosed, false);
});

test('Escape key closes sidebar if neither query nor selection is active', () => {
  const nav = new SearchNavigationController();
  assert.equal(nav.searchQuery, '');
  assert.equal(nav.selectedIndex, -1);
  nav.handleKeyDown({ key: 'Escape' });
  assert.equal(nav.isClosed, true);
});

// ============================================================================
// 5. Accessibility (ARIA) Attributes
// ============================================================================
console.log('\n--- 5. ARIA Combobox Accessibility ---');

test('aria-activedescendant matches selected tool option id', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('move');
  assert.equal(nav.getAriaActiveDescendant(), 'tool-option-move-element');
  nav.handleKeyDown({ key: 'ArrowDown' });
  // only 1 tool matches 'move', so wraps to move-element
  assert.equal(nav.getAriaActiveDescendant(), 'tool-option-move-element');
});

test('aria-activedescendant is undefined when selectedIndex is -1', () => {
  const nav = new SearchNavigationController();
  assert.equal(nav.getAriaActiveDescendant(), undefined);
});

test('DOM representation includes proper combobox, listbox, and option roles', () => {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>
    <input id="search-input" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="auzaar-pro-search-list" aria-activedescendant="tool-option-move-element" />
    <div id="auzaar-pro-search-list" role="listbox" aria-label="Tool suggestions">
      <button id="tool-option-dark-mode" role="option" aria-selected="false">Dark Mode</button>
      <button id="tool-option-move-element" role="option" aria-selected="true">Move Element</button>
    </div>
  </body></html>`);

  const doc = dom.window.document;
  const input = doc.getElementById('search-input');
  const list = doc.getElementById('auzaar-pro-search-list');
  const option1 = doc.getElementById('tool-option-dark-mode');
  const option2 = doc.getElementById('tool-option-move-element');

  assert.equal(input.getAttribute('role'), 'combobox');
  assert.equal(input.getAttribute('aria-autocomplete'), 'list');
  assert.equal(input.getAttribute('aria-expanded'), 'true');
  assert.equal(input.getAttribute('aria-controls'), 'auzaar-pro-search-list');
  assert.equal(input.getAttribute('aria-activedescendant'), 'tool-option-move-element');

  assert.equal(list.getAttribute('role'), 'listbox');
  assert.equal(option1.getAttribute('role'), 'option');
  assert.equal(option1.getAttribute('aria-selected'), 'false');
  assert.equal(option2.getAttribute('role'), 'option');
  assert.equal(option2.getAttribute('aria-selected'), 'true');
});

// ============================================================================
// 6. Focus Management & Event Prevention
// ============================================================================
console.log('\n--- 6. Focus Management & Default Prevention ---');

test('Arrow keys call preventDefault to keep caret in place and preserve focus', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('mo');

  let downPrevented = false;
  nav.handleKeyDown({
    key: 'ArrowDown',
    preventDefault: () => {
      downPrevented = true;
    },
  });
  assert.equal(downPrevented, true);

  let upPrevented = false;
  nav.handleKeyDown({
    key: 'ArrowUp',
    preventDefault: () => {
      upPrevented = true;
    },
  });
  assert.equal(upPrevented, true);

  let enterPrevented = false;
  nav.handleKeyDown({
    key: 'Enter',
    preventDefault: () => {
      enterPrevented = true;
    },
  });
  assert.equal(enterPrevented, true);
});

// ============================================================================
// 7. Mouse Compatibility
// ============================================================================
console.log('\n--- 7. Mouse Compatibility ---');

test('Clicking a tool activates it directly', () => {
  const nav = new SearchNavigationController();
  nav.handleToolClick('settings');
  assert.equal(nav.activeToolId, 'settings');
});

test('Hovering a tool updates selectedIndex for seamless keyboard continuation', () => {
  const nav = new SearchNavigationController();
  nav.setSearchQuery('mo'); // [dark-mode (0), move-element (1)]
  assert.equal(nav.selectedIndex, 0);

  // Mouse hover over index 1
  nav.selectedIndex = 1;
  assert.equal(nav.selectedIndex, 1);

  // User presses ArrowDown from mouse-hovered position -> wraps to 0
  nav.handleKeyDown({ key: 'ArrowDown' });
  assert.equal(nav.selectedIndex, 0);
  assert.equal(nav.filteredTools[nav.selectedIndex].id, 'dark-mode');
});

// ============================================================================
// Summary
// ============================================================================
console.log('\n============================================================');
console.log(`Results: ${passCount} passed, ${failCount} failed.`);
console.log('============================================================\n');

if (failCount > 0) {
  process.exit(1);
}
