import assert from 'assert';
import {
  extractDomain,
  normalizeUrl,
  identifyDuplicateUrls,
  filterTabs,
  sortTabs,
  groupTabsByDomain,
  formatTabExport,
  calculateTabStats,
  getFaviconUrl,
} from './src/tools/tab-manager/tabManagerEngine.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Tab Manager Tool Unit Tests...\n');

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

// Sample tabs dataset matching screenshot items
const sampleTabs = [
  {
    id: 101,
    windowId: 1,
    index: 0,
    title: 'The Hindu: Latest News today from India and the World, Breaking news, Top Headlines and Trending News Videos. | The Hindu',
    url: 'https://www.thehindu.com/',
    domain: 'thehindu.com',
    favIconUrl: 'https://www.thehindu.com/favicon.ico',
    active: false,
    pinned: false,
    audible: false,
    isCurrentWindow: true,
  },
  {
    id: 102,
    windowId: 1,
    index: 1,
    title: 'Remove Chrome Extension Data',
    url: 'https://chatgpt.com/c/6ac5db60-8b6c-83ee-99ae-3ec34fcaa24c?src=history_search',
    domain: 'chatgpt.com',
    favIconUrl: 'https://chatgpt.com/favicon.ico',
    active: true,
    pinned: false,
    audible: true,
    isCurrentWindow: true,
  },
  {
    id: 103,
    windowId: 1,
    index: 2,
    title: 'Extensions',
    url: 'chrome://extensions/',
    domain: 'extensions',
    active: false,
    pinned: true,
    audible: false,
    isCurrentWindow: true,
  },
  {
    id: 104,
    windowId: 1,
    index: 3,
    title: 'Your Repositories',
    url: 'https://github.com/callsmasterofficial?tab=repositories',
    domain: 'github.com',
    favIconUrl: 'https://github.com/favicon.ico',
    active: false,
    pinned: false,
    audible: false,
    isCurrentWindow: true,
  },
  {
    id: 105,
    windowId: 1,
    index: 4,
    title: 'morluto/rea: Reverse engineer anything with agents, from app behavior down to native binaries.',
    url: 'https://github.com/morluto/rea',
    domain: 'github.com',
    favIconUrl: 'https://github.com/favicon.ico',
    active: false,
    pinned: false,
    audible: false,
    isCurrentWindow: true,
  },
  {
    id: 106,
    windowId: 2,
    index: 0,
    title: 'Duplicate The Hindu tab in Window 2',
    url: 'https://www.thehindu.com/',
    domain: 'thehindu.com',
    favIconUrl: 'https://www.thehindu.com/favicon.ico',
    active: false,
    pinned: false,
    audible: false,
    isCurrentWindow: false,
  },
];

// ========================================================
// 1. Tool Registry Verification
// ========================================================
console.log('--- 1. Registry & Tool Metadata ---');

runTest('Registry', 'tab-manager is registered in TOOLBOX_TOOLS with correct metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'tab-manager');
  assert.ok(tool, 'tab-manager tool must exist in registry');
  assert.strictEqual(tool.name, 'Tab Manager');
  assert.strictEqual(tool.category, 'Productivity');
  assert.strictEqual(tool.accentColor, '#38bdf8');
  assert.strictEqual(
    tool.description,
    'List · filter · select · copy / close / move bulk tab actions'
  );
  assert.strictEqual(tool.status, 'active');
  assert.strictEqual(tool.badge, 'New');
  assert.strictEqual(tool.shortcut, '⌥⇧W');
});

// ========================================================
// 2. Domain Extraction
// ========================================================
console.log('--- 2. Domain Extraction ---');

runTest('Domain', 'extracts clean domain and strips www prefix', () => {
  assert.strictEqual(extractDomain('https://www.thehindu.com/news'), 'thehindu.com');
  assert.strictEqual(extractDomain('https://chatgpt.com/c/12345'), 'chatgpt.com');
  assert.strictEqual(extractDomain('https://github.com/callsmasterofficial'), 'github.com');
});

runTest('Domain', 'handles browser internal schemes correctly', () => {
  assert.strictEqual(extractDomain('chrome://extensions/'), 'extensions');
  assert.strictEqual(extractDomain('chrome://settings/cookies'), 'settings');
  assert.strictEqual(extractDomain('edge://flags'), 'flags');
  assert.strictEqual(extractDomain('brave://settings'), 'settings');
  assert.strictEqual(extractDomain('about:blank'), 'about:blank');
  assert.strictEqual(extractDomain('file:///Users/prem/doc.html'), 'local-file');
});

runTest('Domain', 'handles invalid or missing URLs gracefully', () => {
  assert.strictEqual(extractDomain(''), 'Unknown');
  assert.strictEqual(extractDomain(undefined), 'Unknown');
  assert.strictEqual(extractDomain('not a url'), 'Unknown');
});

// ========================================================
// 3. URL Normalization & Duplicate Detection
// ========================================================
console.log('--- 3. URL Normalization & Duplicate Detection ---');

runTest('Normalization', 'normalizes URLs ignoring trailing slashes and hash fragments', () => {
  assert.strictEqual(
    normalizeUrl('https://example.com/page/'),
    'https://example.com/page/'
  );
  assert.strictEqual(
    normalizeUrl('https://example.com/#section'),
    'https://example.com'
  );
});

runTest('Duplicates', 'identifies duplicate URLs across tab collection', () => {
  const duplicates = identifyDuplicateUrls(sampleTabs);
  assert.strictEqual(duplicates.size, 1);
  assert.ok(duplicates.has('https://www.thehindu.com'));
});

// ========================================================
// 4. Filtering Tabs
// ========================================================
console.log('--- 4. Filtering Tabs ---');

runTest('Filter', 'filters tabs by search query in title', () => {
  const res = filterTabs(sampleTabs, {
    searchQuery: 'hindu',
    pinnedOnly: false,
    audibleOnly: false,
    dedupeUrls: false,
    windowScope: 'all',
  });
  assert.strictEqual(res.length, 2);
  assert.ok(res.every((t) => t.domain === 'thehindu.com'));
});

runTest('Filter', 'filters tabs by search query in domain', () => {
  const res = filterTabs(sampleTabs, {
    searchQuery: 'github',
    pinnedOnly: false,
    audibleOnly: false,
    dedupeUrls: false,
    windowScope: 'all',
  });
  assert.strictEqual(res.length, 2);
  assert.ok(res.every((t) => t.domain === 'github.com'));
});

runTest('Filter', 'filters tabs by pinned state', () => {
  const res = filterTabs(sampleTabs, {
    searchQuery: '',
    pinnedOnly: true,
    audibleOnly: false,
    dedupeUrls: false,
    windowScope: 'all',
  });
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].id, 103);
  assert.strictEqual(res[0].title, 'Extensions');
});

runTest('Filter', 'filters tabs by audible state', () => {
  const res = filterTabs(sampleTabs, {
    searchQuery: '',
    pinnedOnly: false,
    audibleOnly: true,
    dedupeUrls: false,
    windowScope: 'all',
  });
  assert.strictEqual(res.length, 1);
  assert.strictEqual(res[0].id, 102);
  assert.strictEqual(res[0].title, 'Remove Chrome Extension Data');
});

runTest('Filter', 'filters duplicate tabs when dedupeUrls toggle is enabled', () => {
  const res = filterTabs(sampleTabs, {
    searchQuery: '',
    pinnedOnly: false,
    audibleOnly: false,
    dedupeUrls: true,
    windowScope: 'all',
  });
  assert.strictEqual(res.length, 2);
  assert.ok(res.every((t) => t.domain === 'thehindu.com'));
});

runTest('Filter', 'filters by current window scope vs all windows', () => {
  const currentOnly = filterTabs(sampleTabs, {
    searchQuery: '',
    pinnedOnly: false,
    audibleOnly: false,
    dedupeUrls: false,
    windowScope: 'current',
  });
  assert.strictEqual(currentOnly.length, 5);
  assert.ok(currentOnly.every((t) => t.isCurrentWindow));

  const allWindows = filterTabs(sampleTabs, {
    searchQuery: '',
    pinnedOnly: false,
    audibleOnly: false,
    dedupeUrls: false,
    windowScope: 'all',
  });
  assert.strictEqual(allWindows.length, 6);
});

// ========================================================
// 5. Sorting Tabs
// ========================================================
console.log('--- 5. Sorting Tabs ---');

runTest('Sort', 'sorts tabs by tab order (windowId and index)', () => {
  const sorted = sortTabs(sampleTabs, 'tab-order');
  assert.strictEqual(sorted[0].id, 101);
  assert.strictEqual(sorted[sorted.length - 1].id, 106);
});

runTest('Sort', 'sorts tabs by domain alphabetically', () => {
  const sorted = sortTabs(sampleTabs, 'domain');
  assert.strictEqual(sorted[0].domain, 'chatgpt.com');
  assert.strictEqual(sorted[1].domain, 'extensions');
  assert.strictEqual(sorted[2].domain, 'github.com');
  assert.strictEqual(sorted[3].domain, 'github.com');
  assert.strictEqual(sorted[4].domain, 'thehindu.com');
});

runTest('Sort', 'sorts tabs by title alphabetically', () => {
  const sorted = sortTabs(sampleTabs, 'title');
  assert.strictEqual(sorted[0].title, 'Duplicate The Hindu tab in Window 2');
  assert.strictEqual(sorted[1].title, 'Extensions');
  assert.strictEqual(
    sorted[2].title,
    'morluto/rea: Reverse engineer anything with agents, from app behavior down to native binaries.'
  );
});

// ========================================================
// 6. Grouping by Domain
// ========================================================
console.log('--- 6. Grouping by Domain ---');

runTest('Grouping', 'groups tabs by domain accurately', () => {
  const groups = groupTabsByDomain(sampleTabs);
  assert.strictEqual(Object.keys(groups).length, 4);
  assert.strictEqual(groups['thehindu.com'].length, 2);
  assert.strictEqual(groups['chatgpt.com'].length, 1);
  assert.strictEqual(groups['extensions'].length, 1);
  assert.strictEqual(groups['github.com'].length, 2);
});

// ========================================================
// 7. Clipboard Export Formats
// ========================================================
console.log('--- 7. Clipboard Export Formats ---');

runTest('Export', 'formats tabs as Markdown links', () => {
  const md = formatTabExport([sampleTabs[0], sampleTabs[3]], 'markdown');
  const lines = md.split('\n');
  assert.strictEqual(lines.length, 2);
  assert.ok(lines[0].startsWith('[The Hindu: Latest News today'));
  assert.ok(lines[0].endsWith('(https://www.thehindu.com/)'));
  assert.strictEqual(lines[1], '[Your Repositories](https://github.com/callsmasterofficial?tab=repositories)');
});

runTest('Export', 'formats tabs as raw URLs', () => {
  const urls = formatTabExport([sampleTabs[0], sampleTabs[1]], 'urls');
  assert.strictEqual(
    urls,
    'https://www.thehindu.com/\nhttps://chatgpt.com/c/6ac5db60-8b6c-83ee-99ae-3ec34fcaa24c?src=history_search'
  );
});

runTest('Export', 'formats tabs as Titles only', () => {
  const titles = formatTabExport([sampleTabs[2], sampleTabs[3]], 'titles');
  assert.strictEqual(titles, 'Extensions\nYour Repositories');
});

runTest('Export', 'formats tabs as Title - URL', () => {
  const titleUrl = formatTabExport([sampleTabs[2]], 'title-url');
  assert.strictEqual(titleUrl, 'Extensions - chrome://extensions/');
});

runTest('Export', 'formats tabs as valid JSON array', () => {
  const jsonStr = formatTabExport([sampleTabs[0]], 'json');
  const parsed = JSON.parse(jsonStr);
  assert.strictEqual(Array.isArray(parsed), true);
  assert.strictEqual(parsed[0].domain, 'thehindu.com');
  assert.strictEqual(parsed[0].url, 'https://www.thehindu.com/');
});

runTest('Export', 'formats tabs as HTML anchor tags', () => {
  const html = formatTabExport([sampleTabs[2]], 'html');
  assert.strictEqual(html, '<a href="chrome://extensions/">Extensions</a>');
});

// ========================================================
// 8. Statistics Calculation
// ========================================================
console.log('--- 8. Statistics Calculation ---');

runTest('Stats', 'calculates accurate tab summary stats', () => {
  const selected = new Set([101, 102]);
  const stats = calculateTabStats(sampleTabs, sampleTabs.slice(0, 4), selected);

  assert.strictEqual(stats.totalCount, 6);
  assert.strictEqual(stats.filteredCount, 4);
  assert.strictEqual(stats.selectedCount, 2);
  assert.strictEqual(stats.pinnedCount, 1);
  assert.strictEqual(stats.audibleCount, 1);
  assert.strictEqual(stats.duplicateCount, 1);
  assert.strictEqual(stats.domainsCount, 4);
});

// ========================================================
// 9. Favicon Resolution & Fallback
// ========================================================
console.log('--- 9. Favicon Resolution & Fallback ---');

runTest('Favicon', 'uses existing favIconUrl when present', () => {
  const icon = getFaviconUrl(sampleTabs[0]);
  assert.strictEqual(icon, 'https://www.thehindu.com/favicon.ico');
});

runTest('Favicon', 'generates Google favicon service URL when favIconUrl is missing for http/https', () => {
  const tabNoFavicon = {
    id: 999,
    windowId: 1,
    index: 0,
    title: 'Test',
    url: 'https://example.com/sub',
    domain: 'example.com',
    active: false,
    pinned: false,
  };
  const icon = getFaviconUrl(tabNoFavicon);
  assert.strictEqual(icon, 'https://www.google.com/s2/favicons?domain=example.com&sz=32');
});

runTest('Favicon', 'returns empty string for chrome internal scheme URLs with no icon', () => {
  const icon = getFaviconUrl(sampleTabs[2]);
  assert.strictEqual(icon, '');
});

console.log(`\n🎉 All ${passedTests}/${totalTests} Tab Manager tests passed successfully!`);
