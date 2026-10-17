import { JSDOM } from 'jsdom';
import assert from 'assert';
import {
  cleanTitle,
  formatArticleDate,
  calculateReadingTimeMinutes,
  extractArticle,
  formatArticleAsText,
} from './src/tools/reader-mode/readerEngine.ts';

console.log('🧪 Starting Reader Mode Engine Unit Tests...\n');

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
// 1. Title Cleaning & Date Formatting
// ========================================================
console.log('--- 1. Title & Date Utilities ---');

runTest('Utilities', 'cleanTitle strips site suffixes cleanly', () => {
  assert.strictEqual(cleanTitle('Getting Started with Chrome Extensions | DevPortal'), 'Getting Started with Chrome Extensions');
  assert.strictEqual(cleanTitle('The Future of Web Development - TechCrunch'), 'The Future of Web Development');
  assert.strictEqual(cleanTitle('Clean Code Architecture — Medium'), 'Clean Code Architecture');
  assert.strictEqual(cleanTitle('Standalone Title'), 'Standalone Title');
});

runTest('Utilities', 'formatArticleDate formats ISO dates to readable day-month-year', () => {
  const formatted = formatArticleDate('2026-10-17T10:30:00Z');
  assert.ok(formatted && formatted.includes('2026'), 'Date should include year 2026');
  assert.ok(formatted && formatted.includes('Oct'), 'Date should include month Oct');
  assert.ok(formatted && formatted.includes('17'), 'Date should include day 17');
});

runTest('Utilities', 'calculateReadingTimeMinutes handles zero and standard word counts', () => {
  assert.strictEqual(calculateReadingTimeMinutes(0), 1);
  assert.strictEqual(calculateReadingTimeMinutes(100), 1);
  assert.strictEqual(calculateReadingTimeMinutes(936), 5); // 936 / 220 = 4.25 -> 5 min
});

// ========================================================
// 2. Article Content Extraction
// ========================================================
console.log('--- 2. Article Content Extraction ---');

runTest('Extraction', 'extractArticle extracts title, author, date, lead image and clean body', () => {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Rewrite Rename Prompt - MySite</title>
        <meta property="og:title" content="Rewrite Rename Prompt" />
        <meta name="author" content="Jane Developer" />
        <meta property="article:published_time" content="2026-10-17T12:00:00Z" />
        <meta property="og:image" content="https://example.com/assets/banner.png" />
      </head>
      <body>
        <nav class="site-nav">
          <a href="/home">Home</a>
          <a href="/blog">Blog</a>
        </nav>
        <article class="article-body">
          <h1>Rewrite Rename Prompt</h1>
          <p class="lead">Auzaar Pro, featuring a bold uppercase letter "A" as the main symbol.</p>
          <h2>Requirements</h2>
          <ul>
            <li>Create a clean, modern, premium-looking icon suitable for a Chrome extension.</li>
            <li>Use a blue-to-purple gradient with a prominent, stylish letter "A".</li>
            <li>Ensure the design is simple, recognizable, and visually appealing at small sizes.</li>
          </ul>
          <p>Make sure the icon is compatible with <code>manifest.json</code>.</p>
          <div class="ad-banner">Buy our cloud servers today!</div>
          <p>Follow standard Chrome extension manifest specifications and verify all icon resolutions.</p>
        </article>
        <footer class="site-footer">
          <p>Copyright 2026</p>
        </footer>
      </body>
    </html>
  `;

  const dom = new JSDOM(html, { url: 'https://example.com/blog/prompt' });
  const article = extractArticle(dom.window.document);

  assert.strictEqual(article.title, 'Rewrite Rename Prompt');
  assert.strictEqual(article.byline, 'Jane Developer');
  assert.strictEqual(article.featuredImage, 'https://example.com/assets/banner.png');
  assert.ok(article.formattedDate && article.formattedDate.includes('2026'));
  assert.ok(article.hasSubstantialContent, 'Should detect substantial article content');
  assert.ok(article.wordCount > 30, `Expected word count > 30, got ${article.wordCount}`);
  assert.ok(article.contentHtml.includes('Requirements'), 'Body should preserve headings');
  assert.ok(article.contentHtml.includes('<ul>'), 'Body should preserve lists');
  assert.ok(!article.contentHtml.includes('ad-banner'), 'Body must strip ad banners');
  assert.ok(!article.contentHtml.includes('site-nav'), 'Body must strip navs');
  assert.ok(!article.contentHtml.includes('site-footer'), 'Body must strip footers');
});

// ========================================================
// 3. Content Sanitization & Script Stripping
// ========================================================
console.log('--- 3. Content Sanitization & Script Stripping ---');

runTest('Sanitization', 'extractArticle strips malicious scripts and inline event handlers', () => {
  const html = `
    <!DOCTYPE html>
    <html>
      <head><title>Secure Page</title></head>
      <body>
        <article>
          <h2>Safe Title</h2>
          <p>This is a safe paragraph with substantive text that should be preserved in reader view.</p>
          <script>alert("hacked");</script>
          <p onclick="stealCookies()">Another legitimate paragraph with an inline event handler attached.</p>
          <a href="javascript:alert(1)">Suspicious Link</a>
          <a href="/docs/guide">Safe Link</a>
          <img src="/img/art.png" onerror="alert(2)" />
        </article>
      </body>
    </html>
  `;

  const dom = new JSDOM(html, { url: 'https://example.com/security' });
  const article = extractArticle(dom.window.document);

  assert.ok(!article.contentHtml.includes('<script>'), 'Must strip <script> tags');
  assert.ok(!article.contentHtml.includes('alert("hacked")'), 'Must strip script body');
  assert.ok(!article.contentHtml.includes('onclick'), 'Must strip onclick attributes');
  assert.ok(!article.contentHtml.includes('onerror'), 'Must strip onerror attributes');
  assert.ok(!article.contentHtml.includes('javascript:'), 'Must strip javascript: link targets');
  assert.ok(article.contentHtml.includes('https://example.com/docs/guide'), 'Must resolve relative links');
  assert.ok(article.contentHtml.includes('https://example.com/img/art.png'), 'Must resolve relative image sources');
});

// ========================================================
// 4. Sparse & Non-Article Page Handling
// ========================================================
console.log('--- 4. Sparse & Non-Article Page Handling ---');

runTest('Sparse Handling', 'extractArticle gracefully flags pages with insufficient content', () => {
  const html = `
    <!DOCTYPE html>
    <html>
      <head><title>Search Home</title></head>
      <body>
        <div>
          <button>Search</button>
        </div>
      </body>
    </html>
  `;

  const dom = new JSDOM(html, { url: 'https://search.example.com/' });
  const article = extractArticle(dom.window.document);

  assert.strictEqual(article.hasSubstantialContent, false, 'Should flag non-article page');
  assert.strictEqual(article.wordCount, 0);
});

// ========================================================
// 5. News Portal & Card Layouts (The Hindu test case)
// ========================================================
console.log('--- 5. News Portal & Card Layouts (The Hindu test case) ---');

runTest('News Portal', 'extractArticle extracts H1 headline, author, masthead logo and top news from card-based layouts without p tags', () => {
  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>The Hindu: Latest News today from India and the World, Breaking news, Top Headlines</title>
        <meta property="og:title" content="The Hindu: Latest News today from India and the World, Breaking news, Top Headlines and Trending News Videos." />
      </head>
      <body>
        <header class="header-outer">
          <img class="header-logo" src="/theme/images/th-online/thehindu-logo.svg" alt="The Hindu" />
          <div class="by-line">
            <a class="person-name lnk">The Hindu Visual Story Team</a>
          </div>
        </header>
        <div class="container blue-bg">
          <div class="content">
            <h1 class="title">A 10-minute boat ride that cost 13 young lives in Bihar</h1>
          </div>
        </div>
        <section class="top-section">
          <h2>Top News</h2>
          <div class="card lead-story">
            <h3>Conversion and reservation: What the Supreme Court ruled | Explained</h3>
            <span class="snippet">The controversy began with a petition filed before the division bench.</span>
          </div>
          <div class="card lead-story">
            <h3>Sri Lanka’s Human Rights Commission flags enduring militarisation in Tamil-majority areas</h3>
            <span class="snippet">Commission raises concern over continuous presence and checkpoints in northern areas.</span>
          </div>
          <div class="card lead-story">
            <h3>Children have fundamental right to access and use internet: Supreme Court</h3>
            <span class="snippet">The apex court emphasized digital inclusion and safety for minors across all states.</span>
          </div>
        </section>
      </body>
    </html>
  `;

  const dom = new JSDOM(html, { url: 'https://www.thehindu.com' });
  const article = extractArticle(dom.window.document);

  assert.strictEqual(article.title, 'A 10-minute boat ride that cost 13 young lives in Bihar', 'Must prioritize editorial H1 over generic og:title');
  assert.strictEqual(article.byline, 'The Hindu Visual Story Team', 'Must detect byline');
  assert.strictEqual(article.featuredImage, 'https://www.thehindu.com/theme/images/th-online/thehindu-logo.svg', 'Must extract masthead logo');
  assert.strictEqual(article.hasSubstantialContent, true, 'Must detect substantial content on news portals');
  assert.ok(article.wordCount >= 30, 'Should have sufficient word count');
  assert.ok(article.contentHtml.includes('Conversion and reservation'), 'Should contain top news headlines');
  assert.ok(article.contentHtml.includes('Children have fundamental right'), 'Should contain secondary news headlines');
});

// ========================================================
// 6. Copy Text Formatting
// ========================================================
console.log('--- 6. Copy Text Formatting ---');

runTest('Formatting', 'formatArticleAsText creates clean structured text with title and metadata', () => {
  const article = {
    title: 'Rewrite Rename Prompt',
    byline: 'Prem',
    publishedTime: '2026-10-17',
    formattedDate: '17 Oct 2026',
    siteName: 'Example',
    featuredImage: null,
    contentHtml: '<p>Sample content</p>',
    textContent: 'Auzaar Pro is an all-in-one developer toolbox Chrome extension.',
    wordCount: 9,
    readingTimeMinutes: 1,
    url: 'https://example.com/article',
    hasSubstantialContent: true,
  };

  const formatted = formatArticleAsText(article);
  assert.ok(formatted.includes('# Rewrite Rename Prompt'), 'Must contain title markdown heading');
  assert.ok(formatted.includes('Author: Prem'), 'Must contain author');
  assert.ok(formatted.includes('17 Oct 2026'), 'Must contain date');
  assert.ok(formatted.includes('Auzaar Pro is an all-in-one'), 'Must contain body text');
});

console.log('\n============================================================');
console.log(`🎉 Reader Mode Tests Passed: ${passedTests}/${totalTests} Test Suites Succeeded!`);
console.log('============================================================\n');
