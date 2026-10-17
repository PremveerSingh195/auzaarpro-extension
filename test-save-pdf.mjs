import { JSDOM } from 'jsdom';
import assert from 'assert';
import {
  generateFilename,
  formatCurrentTimestamp,
  extractPdfContent,
  generatePrintHtml,
} from './src/tools/save-pdf/pdfEngine.ts';
import { DEFAULT_PDF_CONFIG } from './src/tools/save-pdf/types.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Save as PDF Tool Unit Tests...\n');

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

runTest('Registry', 'save-pdf is registered in TOOLS list with proper metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'save-pdf');
  assert.ok(tool, 'save-pdf tool should exist in TOOLS registry');
  assert.strictEqual(tool.name, 'Save as PDF');
  assert.strictEqual(tool.category, 'Inspect');
  assert.strictEqual(tool.shortcut, '⌥⇧P');
  assert.ok(tool.description.includes('Live preview'), 'Description should match reference');
});

// ========================================================
// 2. Filename Generation
// ========================================================
console.log('--- 2. Filename Generation ---');

runTest('Filename', 'generates clean slugged filenames with .pdf extension', () => {
  assert.strictEqual(
    generateFilename('Rewrite Rename Prompt'),
    'rewrite-rename-prompt.pdf'
  );
  assert.strictEqual(
    generateFilename('Getting Started with React 19 — Dev Portal'),
    'getting-started-with-react-19.pdf'
  );
  assert.strictEqual(
    generateFilename('Hello @ World & Special % Chars!'),
    'hello-world-special-chars.pdf'
  );
  assert.strictEqual(generateFilename(''), 'document.pdf');
  assert.strictEqual(generateFilename('   '), 'document.pdf');
});

// ========================================================
// 3. Timestamp Formatting
// ========================================================
console.log('--- 3. Timestamp Formatting ---');

runTest('Timestamp', 'formats timestamps matching DD/MM/YYYY, HH:mm:ss format', () => {
  const fixedDate = new Date(2026, 9, 17, 16, 22, 50); // Oct 17 2026, 16:22:50
  const formatted = formatCurrentTimestamp(fixedDate);
  assert.strictEqual(formatted, '17/10/2026, 16:22:50');
});

// ========================================================
// 4. Content Extraction & Sanitization
// ========================================================
console.log('--- 4. DOM Content Extraction & Sanitization ---');

runTest('Extraction', 'extracts body content and resolves relative links/images', () => {
  const dom = new JSDOM(
    `<!DOCTYPE html>
    <html>
      <head>
        <title>Article Title - Blog Name</title>
      </head>
      <body>
        <nav><a href="/home">Home</a></nav>
        <div id="content">
          <h1>Article Title</h1>
          <p>Here is an introductory paragraph.</p>
          <img src="/images/diagram.png" alt="Diagram" />
          <a href="/about" onclick="alert(1)">About Link</a>
        </div>
        <footer>Copyright 2026</footer>
        <script>console.log('remove me');</script>
        <auzaar-pro-root></auzaar-pro-root>
      </body>
    </html>`,
    { url: 'https://example.com/posts/sample' }
  );

  const doc = dom.window.document;
  const config = {
    ...DEFAULT_PDF_CONFIG,
    source: 'body',
    stripNavFooter: true,
  };

  const result = extractPdfContent(doc, config);

  assert.strictEqual(result.title, 'Article Title');
  assert.strictEqual(result.filename, 'article-title.pdf');
  assert.strictEqual(result.sourceUrl, 'https://example.com/posts/sample');

  // Verify scripts and extension elements were stripped
  assert.ok(!result.contentHtml.includes('<script'), 'Scripts should be removed');
  assert.ok(!result.contentHtml.includes('auzaar-pro-root'), 'Extension UI should be removed');
  assert.ok(!result.contentHtml.includes('onclick'), 'Inline script handlers should be removed');

  // Verify nav and footer were stripped because stripNavFooter is true
  assert.ok(!result.contentHtml.includes('<nav'), 'Nav should be stripped');
  assert.ok(!result.contentHtml.includes('Copyright 2026'), 'Footer should be stripped');

  // Verify relative links and images were converted to absolute
  assert.ok(
    result.contentHtml.includes('https://example.com/images/diagram.png'),
    'Image src should be resolved to absolute'
  );
  assert.ok(
    result.contentHtml.includes('https://example.com/about'),
    'Link href should be resolved to absolute'
  );
  assert.ok(
    result.contentHtml.includes('Introductory paragraph') || result.contentHtml.includes('introductory paragraph'),
    'Article body content should be preserved'
  );
});

runTest('Extraction', 'extracts specific element content in pick source mode', () => {
  const dom = new JSDOM(
    `<!DOCTYPE html>
    <html>
      <head><title>Full Web Page</title></head>
      <body>
        <div class="sidebar">Sidebar Stuff</div>
        <div class="selected-card">
          <h2>Important Section</h2>
          <p>Only this paragraph should be exported.</p>
        </div>
      </body>
    </html>`,
    { url: 'https://example.com' }
  );

  const doc = dom.window.document;
  const pickedHtml = doc.querySelector('.selected-card').outerHTML;
  const config = {
    ...DEFAULT_PDF_CONFIG,
    source: 'pick',
    pickedHtml,
    pickedSelector: '.selected-card',
  };

  const result = extractPdfContent(doc, config);
  assert.ok(result.contentHtml.includes('Important Section'), 'Should contain picked heading');
  assert.ok(result.contentHtml.includes('Only this paragraph should be exported.'), 'Should contain picked text');
  assert.ok(!result.contentHtml.includes('Sidebar Stuff'), 'Should not contain non-picked content');
});

runTest('Extraction', 'extracts clean article in reader source mode', () => {
  const dom = new JSDOM(
    `<!DOCTYPE html>
    <html>
      <head><title>Long Story - Times</title></head>
      <body>
        <header><nav>Menu</nav></header>
        <main>
          <article>
            <h1>Long Story</h1>
            <p>First paragraph of the long story that has sufficient text for reader mode extraction.</p>
            <p>Second paragraph explaining important details about reader mode extraction.</p>
          </article>
        </main>
      </body>
    </html>`,
    { url: 'https://example.com/story' }
  );

  const doc = dom.window.document;
  const config = {
    ...DEFAULT_PDF_CONFIG,
    source: 'reader',
  };

  const result = extractPdfContent(doc, config);
  assert.strictEqual(result.title, 'Long Story');
  assert.ok(result.contentHtml.includes('First paragraph of the long story'));
  assert.ok(!result.contentHtml.includes('<nav>Menu</nav>'));
});

// ========================================================
// 5. Print HTML Generation
// ========================================================
console.log('--- 5. Print HTML Document Generation ---');

runTest('PrintHTML', 'generates valid HTML document with correct CSS page rules', () => {
  const data = {
    title: 'Test Document',
    sourceUrl: 'https://chatgpt.com/c/example-thread',
    formattedTimestamp: '17/10/2026, 16:22:50',
    filename: 'test-document.pdf',
    contentHtml: '<p>Paragraph 1</p><table><tr><td>Cell</td></tr></table><img src="https://example.com/img.jpg" />',
    rawText: 'Paragraph 1 Cell',
  };

  // Test A4 Landscape with 20mm margin and images included
  const htmlA4 = generatePrintHtml(data, {
    source: 'body',
    paperSize: 'a4',
    orientation: 'landscape',
    marginMm: 20,
    includeImages: true,
    stripNavFooter: true,
  });

  assert.ok(htmlA4.includes('size: A4 landscape;'), 'Should have A4 landscape page rule');
  assert.ok(htmlA4.includes('margin: 20mm;'), 'Should have 20mm margin page rule');
  assert.ok(htmlA4.includes('<h1 class="pdf-title">Test Document</h1>'), 'Should contain title');
  assert.ok(htmlA4.includes('https://chatgpt.com/c/example-thread'), 'Should contain source url');
  assert.ok(htmlA4.includes('17/10/2026, 16:22:50'), 'Should contain formatted timestamp');
  assert.ok(htmlA4.includes('table {'), 'Should include table printing styles');

  // Test Letter Portrait with 0mm margin and images excluded
  const htmlLetterNoImg = generatePrintHtml(data, {
    source: 'body',
    paperSize: 'letter',
    orientation: 'portrait',
    marginMm: 0,
    includeImages: false,
    stripNavFooter: true,
  });

  assert.ok(htmlLetterNoImg.includes('size: letter portrait;'), 'Should have letter portrait page rule');
  assert.ok(htmlLetterNoImg.includes('margin: 0mm;'), 'Should have 0mm margin page rule');
  assert.ok(htmlLetterNoImg.includes('img, picture, svg, figure {'), 'Should hide images when includeImages is false');
  assert.ok(htmlLetterNoImg.includes('display: none !important;'), 'Should set display none on images');
});

console.log(`\n🎉 All ${passedTests}/${totalTests} Save as PDF tests passed successfully!\n`);
