import assert from 'assert';
import {
  cleanPageTitle,
  slugifyFilename,
  resolveUrl,
  calculateMarkdownStats,
  markdownToHtml,
  nodeToMarkdown,
} from './src/tools/webpage-markdown/markdownEngine.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Webpage to Markdown Tool Unit Tests...\n');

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

// ========================================================
// 1. Tool Registry Verification
// ========================================================
console.log('--- 1. Registry & Tool Metadata ---');

runTest('Registry', 'webpage-markdown is registered in TOOLBOX_TOOLS with correct metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'webpage-markdown');
  assert.ok(tool, 'webpage-markdown tool must exist in registry');
  assert.strictEqual(tool.name, 'Webpage → Markdown');
  assert.strictEqual(tool.category, 'Inspect');
  assert.strictEqual(tool.shortcut, '⌥⇧K');
  assert.strictEqual(tool.accentColor, '#38bdf8');
  assert.strictEqual(tool.description, 'Page · main · picked · GitHub-flavored MD');
});

// ========================================================
// 2. Title & Filename Utilities
// ========================================================
console.log('--- 2. Title & Filename Utilities ---');

runTest('Title Cleanup', 'cleanPageTitle removes branding suffixes accurately', () => {
  assert.strictEqual(
    cleanPageTitle('Personal English Coaching | STEP'),
    'Personal English Coaching'
  );
  assert.strictEqual(
    cleanPageTitle('Breaking News — The Hindu'),
    'Breaking News'
  );
  assert.strictEqual(
    cleanPageTitle('Simple Title'),
    'Simple Title'
  );
});

runTest('Filename Slug', 'slugifyFilename generates sanitized .md filenames', () => {
  assert.strictEqual(
    slugifyFilename('Personal English Coaching | STEP'),
    'personal-english-coaching.md'
  );
  assert.strictEqual(
    slugifyFilename('100% Free Developer Tools!'),
    '100-free-developer-tools.md'
  );
});

// ========================================================
// 3. URL Resolution
// ========================================================
console.log('--- 3. URL Resolution ---');

runTest('URL Resolution', 'resolveUrl correctly resolves relative paths to absolute URLs', () => {
  const base = 'https://step.thehindu.com/courses/';
  assert.strictEqual(
    resolveUrl('/everyday-english', base),
    'https://step.thehindu.com/everyday-english'
  );
  assert.strictEqual(
    resolveUrl('faq', base),
    'https://step.thehindu.com/courses/faq'
  );
  assert.strictEqual(
    resolveUrl('https://google.com', base),
    'https://google.com/'
  );
});

// ========================================================
// 4. Statistics Calculation
// ========================================================
console.log('--- 4. Statistics Calculation ---');

runTest('Stats', 'calculateMarkdownStats calculates words, chars, images, and links accurately', () => {
  const sampleMd = `# Personal English Coaching for Everyday, Work and IELTS | STEP

> Source: <https://step.thehindu.com/>

### Everyday English

For everyday conversations, interviews and greater speaking confidence.

- 4 live coach sessions a month
- 40 hours of self-paced lessons

Was ~~₹3,999~~ **₹1,999/month**

[Choose this plan](https://step.thehindu.com/everyday-english)

![STEP Logo](https://step.thehindu.com/logo.png)`;

  const stats = calculateMarkdownStats(sampleMd);
  assert.ok(stats.words > 30, 'Should count words');
  assert.ok(stats.chars > 200, 'Should count characters');
  assert.strictEqual(stats.images, 1, 'Should find 1 image');
  assert.strictEqual(stats.links, 1, 'Should find 1 standalone link');
});

// ========================================================
// 5. Markdown Preview Parser
// ========================================================
console.log('--- 5. Markdown Preview Parser ---');

runTest('Preview', 'markdownToHtml converts headings, bold, strikethrough, blockquotes, and lists', () => {
  const md = `# Title One
> Source: <https://example.com>
### Subhead
Was ~~₹3,999~~ **₹1,999**
- Feature A
- Feature B
[Link Text](https://example.com/test)
![Alt](https://example.com/img.png)`;

  const html = markdownToHtml(md);
  assert.ok(html.includes('<h1'), 'Must include <h1>');
  assert.ok(html.includes('<h3'), 'Must include <h3>');
  assert.ok(html.includes('<blockquote'), 'Must include <blockquote>');
  assert.ok(html.includes('<del'), 'Must include <del> for strikethrough ~~');
  assert.ok(html.includes('<strong'), 'Must include <strong> for bold **');
  assert.ok(html.includes('<ul'), 'Must include <ul>');
  assert.ok(html.includes('<li'), 'Must include <li>');
  assert.ok(html.includes('<a href="https://example.com/test"'), 'Must include <a> link');
  assert.ok(html.includes('<img src="https://example.com/img.png"'), 'Must include <img>');
});

runTest('Preview', 'markdownToHtml converts GitHub-flavored tables into HTML tables', () => {
  const tableMd = `| Name | Price | Status |
| --- | --- | --- |
| Pro Plan | $29 | Active |
| Team Plan | $99 | Active |`;

  const html = markdownToHtml(tableMd);
  assert.ok(html.includes('<table'), 'Must produce <table> tag');
  assert.ok(html.includes('<thead'), 'Must produce <thead> tag');
  assert.ok(html.includes('<tbody'), 'Must produce <tbody> tag');
  assert.ok(html.includes('Pro Plan'), 'Must include table cell content');
});

console.log(`\n🎉 All ${passedTests} tests passed successfully! (${totalTests} total)\n`);
