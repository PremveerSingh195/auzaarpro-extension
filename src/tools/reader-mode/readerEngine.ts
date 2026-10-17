import { ArticleData, ReaderPreferences } from './types';

/**
 * Strips common branding suffixes from page title
 * (e.g. "Article Title | The Verge" -> "Article Title")
 */
export function cleanTitle(rawTitle: string): string {
  if (!rawTitle) return '';
  const trimmed = rawTitle.trim();
  const delimiters = [' | ', ' - ', ' — ', ' – ', ' :: ', ' » '];
  for (const delim of delimiters) {
    const parts = trimmed.split(delim);
    if (parts.length > 1) {
      if (parts[0].trim().length >= 6) {
        return parts[0].trim();
      }
    }
  }
  return trimmed;
}

/**
 * Formats a raw date or datetime string into a clean readable date
 * matching "@ 17 Oct 2026" / "17 Oct 2026" format
 */
export function formatArticleDate(rawDateStr: string | null): string | null {
  if (!rawDateStr) return null;
  try {
    const date = new Date(rawDateStr);
    if (!isNaN(date.getTime())) {
      const day = date.getDate();
      const month = date.toLocaleString('en-US', { month: 'short' });
      const year = date.getFullYear();
      return `${day} ${month} ${year}`;
    }
  } catch {
    // Fall back to clean substring
  }
  return rawDateStr.slice(0, 30);
}

/**
 * Calculates estimated reading time in minutes (based on 220 wpm)
 */
export function calculateReadingTimeMinutes(wordCount: number): number {
  if (wordCount <= 0) return 1;
  return Math.max(1, Math.ceil(wordCount / 220));
}

/**
 * Precise unwanted selectors that should be stripped from reader mode content.
 * WARNING: Never use wild substrings like [class*="ad-"] or [class*="banner"]
 * as they destructively remove "lead-story", "head-news", "read-more", "thread", etc.
 */
const UNWANTED_SELECTORS = [
  'script',
  'style',
  'noscript',
  'iframe',
  'object',
  'embed',
  'form',
  'dialog',
  'auzaar-pro-root',
  'tool-box-root',
  '[role="alert"]',
  '.ad-container',
  '.ad-wrapper',
  '.ad-slot',
  '.ad-box',
  '.ad-banner',
  '.banner-ad',
  '.advert',
  '.advertisement',
  '.ad',
  '.ads',
  '.sponsor',
  '.sponsored',
  '.google-ad',
  '.adsbygoogle',
  '.dfp-ad',
  '.taboola',
  '.outbrain',
  '.cookie-banner',
  '.cookie-notice',
  '.cookie-consent',
  '.social-share',
  '.share-buttons',
  '.share-bar',
  '.comments-area',
  '.disqus',
  '.newsletter-popup',
  '.subscribe-popup',
  '[id^="google_ads"]',
  '[id^="div-gpt-ad"]',
  '[class*="sponsored-post"]',
];

const NEGATIVE_CLASS_PATTERNS = [
  /\b(comment|comments|comment-section|disqus)\b/i,
  /\b(footer|footers)\b/i,
  /\b(sidebar|sidebars)\b/i,
  /\b(social-share|share-buttons|share-bar)\b/i,
  /\b(ad-box|ad-container|ad-slot|ad-wrapper|advert|advertisement|sponsored|google-ad)\b/i,
  /\b(cookie-banner|cookie-notice|cookie-consent)\b/i,
  /\b(newsletter-signup|subscription-prompt|subscribe-modal)\b/i,
];

/**
 * Checks if a class or id contains typical negative non-article keywords.
 * Protected against matching "lead", "head", "read", "story", or "article".
 */
function isNegativeClassOrId(str: string): boolean {
  if (!str) return false;
  const lower = str.toLowerCase();
  // Safe exclusion: editorial tokens are never negative
  if (
    lower.includes('lead') ||
    lower.includes('head') ||
    lower.includes('read') ||
    lower.includes('article') ||
    lower.includes('story') ||
    lower.includes('content')
  ) {
    return false;
  }
  return NEGATIVE_CLASS_PATTERNS.some((pattern) => pattern.test(lower));
}

/**
 * Checks if a string contains positive article keywords
 */
function isPositiveClassOrId(str: string): boolean {
  const lower = str.toLowerCase();
  return (
    lower.includes('article') ||
    lower.includes('content') ||
    lower.includes('entry') ||
    lower.includes('post') ||
    lower.includes('story') ||
    lower.includes('body') ||
    lower.includes('markdown') ||
    lower.includes('prose') ||
    lower.includes('top-section')
  );
}

/**
 * Scores a candidate container for article likelihood
 */
function scoreCandidate(el: Element, h1El: Element | null): number {
  let score = 0;
  const tag = el.tagName.toLowerCase();

  // Tag weight
  if (tag === 'article') score += 40;
  else if (tag === 'main' || el.getAttribute('role') === 'main') score += 35;
  else if (tag === 'section') score += 20;
  else if (tag === 'div') score += 10;

  // Class & ID weight
  const classId = `${el.className || ''} ${el.id || ''}`;
  if (isPositiveClassOrId(classId)) score += 25;
  if (isNegativeClassOrId(classId)) score -= 35;

  // Headings count (critical for news stories and articles)
  const headings = el.querySelectorAll('h1, h2, h3, h4');
  score += Math.min(headings.length * 6, 35);

  // Paragraph count
  const paragraphs = el.querySelectorAll('p');
  for (const p of Array.from(paragraphs)) {
    const text = (p.textContent || '').trim();
    if (text.length > 20) {
      score += 8;
    }
  }

  // Image count
  const images = el.querySelectorAll('img, figure');
  score += Math.min(images.length * 4, 20);

  // Substantive text length
  const fullText = (el.textContent || '').trim();
  const wordCount = fullText.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 20) {
    score += Math.min(Math.floor(wordCount / 10), 60);
  }

  // Strong bonus if this container encloses the page's primary H1
  if (h1El && el.contains(h1El)) {
    score += 40;
  }

  // Penalty for pure link menus with no headings or paragraphs
  if (fullText.length > 0 && headings.length === 0 && paragraphs.length === 0) {
    let linkTextLength = 0;
    const links = el.querySelectorAll('a');
    for (const a of Array.from(links)) {
      linkTextLength += (a.textContent || '').trim().length;
    }
    const linkDensity = linkTextLength / fullText.length;
    if (linkDensity > 0.85) {
      score -= 50;
    }
  }

  return score;
}

/**
 * Resolves a potentially relative URL to an absolute URL
 */
function resolveUrl(src: string, baseUrl: string): string {
  try {
    return new URL(src, baseUrl).href;
  } catch {
    return src;
  }
}

/**
 * Sanitizes and cleans cloned HTML content for reader mode presentation
 */
function sanitizeClonedNode(clone: Element, baseUrl: string): void {
  // 1. Remove unwanted tags and selectors
  for (const sel of UNWANTED_SELECTORS) {
    try {
      const elements = clone.querySelectorAll(sel);
      elements.forEach((node) => node.remove());
    } catch {
      // Ignore selector errors
    }
  }

  // 2. Iterate through remaining nodes to clean attributes and fix media/links
  const allElements = clone.querySelectorAll('*');
  allElements.forEach((el) => {
    // Strip all inline event handlers (onclick, onload, etc.) and inline styles
    const attrNames = Array.from(el.attributes).map((a) => a.name);
    for (const name of attrNames) {
      if (name.startsWith('on') || name === 'style') {
        el.removeAttribute(name);
      }
    }

    const tag = el.tagName.toLowerCase();

    // Fix links
    if (tag === 'a') {
      const href = el.getAttribute('href');
      if (href) {
        if (href.startsWith('javascript:')) {
          el.setAttribute('href', '#');
        } else {
          el.setAttribute('href', resolveUrl(href, baseUrl));
        }
      }
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    }

    // Fix images
    if (tag === 'img') {
      const src =
        el.getAttribute('src') ||
        el.getAttribute('data-src') ||
        el.getAttribute('data-original') ||
        el.getAttribute('data-lazy-src');
      if (src) {
        el.setAttribute('src', resolveUrl(src, baseUrl));
      }
      el.removeAttribute('srcset');
      el.removeAttribute('sizes');
      el.removeAttribute('loading');
    }

    // Remove empty paragraphs, spans, or divs
    if (tag === 'p' || tag === 'span' || tag === 'div') {
      if (!el.textContent?.trim() && !el.querySelector('img, svg, picture, video')) {
        el.remove();
      }
    }
  });
}

/**
 * Main Article Extraction function
 */
export function extractArticle(doc: Document = document): ArticleData {
  const baseUrl = doc.location?.href || 'https://example.com';

  // 1. Title Extraction:
  // Prefer substantive H1 if present on the page, as it represents the true editorial headline.
  const h1 = doc.querySelector('h1');
  const h1Text = h1?.textContent?.trim() || '';
  const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content');
  const twitterTitle = doc.querySelector('meta[name="twitter:title"]')?.getAttribute('content');
  const docTitle = doc.title || '';

  let rawTitle = '';
  if (h1Text && h1Text.length >= 6 && !h1Text.toLowerCase().includes('navigation')) {
    rawTitle = h1Text;
  } else {
    rawTitle = ogTitle || twitterTitle || h1Text || docTitle || 'Untitled Article';
  }
  const title = cleanTitle(rawTitle);

  // 2. Author / Byline Extraction:
  const bylineEl = doc.querySelector(
    '[rel="author"], .byline, .by-line, .author-name, .author, a.person-name, [class*="byline"], [class*="author"], [itemprop="author"]'
  );
  const metaAuthor =
    doc.querySelector('meta[name="author"]')?.getAttribute('content') ||
    doc.querySelector('meta[property="article:author"]')?.getAttribute('content') ||
    doc.querySelector('meta[name="twitter:creator"]')?.getAttribute('content');
  const byline = (bylineEl?.textContent || metaAuthor || null)?.trim()?.slice(0, 80) || null;

  // 3. Published Date Extraction:
  const metaDate =
    doc.querySelector('meta[property="article:published_time"]')?.getAttribute('content') ||
    doc.querySelector('meta[name="date"]')?.getAttribute('content') ||
    doc.querySelector('meta[name="pubdate"]')?.getAttribute('content');
  const timeEl = doc.querySelector('time[datetime]')?.getAttribute('datetime') || doc.querySelector('time')?.textContent;
  const rawDate = metaDate || timeEl || null;
  const formattedDate = formatArticleDate(rawDate) || formatArticleDate(new Date().toISOString());

  // 4. Site Name:
  const siteName =
    doc.querySelector('meta[property="og:site_name"]')?.getAttribute('content') ||
    doc.location?.hostname ||
    '';

  // 5. Content Container Identification & Extraction
  const candidateSelectors = [
    'article',
    '[role="main"]',
    'main',
    '[itemprop="articleBody"]',
    '.article-body',
    '.article-content',
    '.post-content',
    '.entry-content',
    '.story-body',
    '.markdown-body',
    '.prose',
    'section.top-section',
    '.top-section',
    '.main-content',
    '#main-content',
    '#content',
    '.content',
    'section',
    '.container',
  ];

  let bestContainer: Element | null = null;
  let bestScore = -999;

  // Check explicit candidate selectors
  for (const selector of candidateSelectors) {
    const matches = doc.querySelectorAll(selector);
    for (const el of Array.from(matches)) {
      // Don't inspect our own extension root
      if (el.closest('auzaar-pro-root, tool-box-root')) continue;
      const s = scoreCandidate(el, h1);
      if (s > bestScore) {
        bestScore = s;
        bestContainer = el;
      }
    }
  }

  // Also evaluate general container divs and sections if score is low
  if (bestScore < 30) {
    const divs = doc.querySelectorAll('section, div.container, div[class*="content"], div[class*="main"], div[class*="story"], div.row');
    for (const el of Array.from(divs)) {
      if (el.closest('auzaar-pro-root, tool-box-root')) continue;
      const text = (el.textContent || '').trim();
      const words = text.split(/\s+/).filter(Boolean).length;
      if (words >= 15) {
        const s = scoreCandidate(el, h1);
        if (s > bestScore) {
          bestScore = s;
          bestContainer = el;
        }
      }
    }
  }

  // 6. Featured / Lead Image Extraction:
  let featuredImage: string | null = null;
  // 1st choice: High-resolution lead image inside best container or article figure
  const leadImg =
    bestContainer?.querySelector('figure img, img.lead-image, img.featured-image, img[class*="lead"]') ||
    doc.querySelector('article figure img, article img, main figure img, main img, figure img');

  if (leadImg) {
    const src =
      leadImg.getAttribute('src') ||
      leadImg.getAttribute('data-src') ||
      leadImg.getAttribute('data-original');
    if (
      src &&
      !src.includes('avatar') &&
      !src.includes('icon') &&
      !src.includes('spacer') &&
      !src.includes('1x1') &&
      !src.includes('pixel')
    ) {
      featuredImage = resolveUrl(src, baseUrl);
    }
  }

  // 2nd choice: Open Graph / Twitter image
  if (!featuredImage) {
    const ogImage =
      doc.querySelector('meta[property="og:image"]')?.getAttribute('content') ||
      doc.querySelector('meta[name="twitter:image"]')?.getAttribute('content');
    if (ogImage) {
      featuredImage = resolveUrl(ogImage, baseUrl);
    }
  }

  // 3rd choice: Site logo / masthead (provides branding on news homepages/portals matching Screenshot 2)
  if (!featuredImage) {
    const logoImg = doc.querySelector(
      '.header-logo img, header img, [class*="logo"] img, img[alt*="logo" i], img[src*="logo" i], img[alt*="' + (siteName || 'logo') + '" i]'
    );
    if (logoImg) {
      const src = logoImg.getAttribute('src') || logoImg.getAttribute('data-src');
      if (src) {
        featuredImage = resolveUrl(src, baseUrl);
      }
    }
  }

  let finalContentHtml = '';
  let finalPlainText = '';

  if (bestContainer) {
    const clone = (bestContainer as Element).cloneNode(true) as Element;
    sanitizeClonedNode(clone, baseUrl);

    // If clone has an h1 that matches article title exactly, remove it to prevent duplicate title
    const firstH1 = clone.querySelector('h1');
    if (firstH1 && firstH1.textContent?.trim().toLowerCase() === title.toLowerCase()) {
      firstH1.remove();
    }

    finalContentHtml = clone.innerHTML;
    finalPlainText = (clone.textContent || '').trim();
  }

  // Fallback: If no strong container was found or text is sparse, gather all body paragraphs & headings
  if (!finalPlainText || finalPlainText.length < 80) {
    const bodyParagraphs: string[] = [];
    const allP = doc.querySelectorAll('p, h2, h3, h4, blockquote, pre, ul, ol');
    allP.forEach((el) => {
      if (el.closest('auzaar-pro-root, tool-box-root, nav, footer, .sidebar, .comments')) return;
      const text = (el.textContent || '').trim();
      if (text.length > 15) {
        const tag = el.tagName.toLowerCase();
        bodyParagraphs.push(`<${tag}>${el.innerHTML}</${tag}>`);
      }
    });

    if (bodyParagraphs.length > 0) {
      const tempDiv = doc.createElement('div');
      tempDiv.innerHTML = bodyParagraphs.join('\n');
      sanitizeClonedNode(tempDiv, baseUrl);
      finalContentHtml = tempDiv.innerHTML;
      finalPlainText = (tempDiv.textContent || '').trim();
    }
  }

  // Calculate statistics
  const wordCount = finalPlainText
    ? finalPlainText.split(/\s+/).filter(Boolean).length
    : 0;
  const readingTimeMinutes = calculateReadingTimeMinutes(wordCount);
  // Substantial content is true if there is any readable text or headings
  const hasSubstantialContent = wordCount >= 10 || finalContentHtml.length > 50;

  return {
    title,
    byline,
    publishedTime: rawDate,
    formattedDate,
    siteName,
    featuredImage,
    contentHtml: finalContentHtml,
    textContent: finalPlainText,
    wordCount,
    readingTimeMinutes,
    url: baseUrl,
    hasSubstantialContent,
  };
}

/**
 * Formats full article into clean markdown / plain text for copying
 */
export function formatArticleAsText(article: ArticleData): string {
  const parts: string[] = [];
  if (article.title) parts.push(`# ${article.title}\n`);

  const meta: string[] = [];
  if (article.byline) meta.push(`Author: ${article.byline}`);
  if (article.formattedDate) meta.push(`Date: ${article.formattedDate}`);
  if (article.readingTimeMinutes) meta.push(`${article.readingTimeMinutes} min read (${article.wordCount} words)`);
  if (article.url) meta.push(`URL: ${article.url}`);

  if (meta.length > 0) {
    parts.push(meta.join(' · ') + '\n\n---\n');
  }

  if (article.textContent) {
    parts.push(article.textContent);
  }

  return parts.join('\n');
}

/**
 * Clean isolated printing helper for Reader Mode
 */
export function printArticle(article: ArticleData, prefs: ReaderPreferences): void {
  const fontFamilies = {
    serif: `'Merriweather', 'Georgia', 'Cambria', serif`,
    sans: `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`,
    mono: `'JetBrains Mono', 'Fira Code', 'Courier New', monospace`,
  };

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  iframe.style.visibility = 'hidden';

  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return;
  }

  const fontFamily = fontFamilies[prefs.font] || fontFamilies.serif;

  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${article.title || 'Print Article'}</title>
        <style>
          @page {
            margin: 20mm 15mm;
            size: auto;
          }
          body {
            font-family: ${fontFamily};
            line-height: 1.65;
            color: #111827;
            background: #ffffff;
            margin: 0 auto;
            max-width: 800px;
            padding: 10px;
          }
          h1 {
            font-size: 26pt;
            line-height: 1.25;
            margin-bottom: 12px;
            font-weight: 700;
          }
          .meta {
            font-size: 10pt;
            color: #64748b;
            margin-bottom: 24px;
            padding-bottom: 12px;
            border-bottom: 1px solid #e2e8f0;
          }
          .featured-img {
            max-width: 100%;
            height: auto;
            border-radius: 8px;
            margin-bottom: 24px;
            display: block;
          }
          p {
            margin: 0 0 16px 0;
            font-size: 11pt;
          }
          h2 { font-size: 16pt; margin: 24px 0 12px; }
          h3 { font-size: 13pt; margin: 20px 0 10px; }
          ul, ol { padding-left: 24px; margin-bottom: 16px; font-size: 11pt; }
          li { margin-bottom: 6px; }
          blockquote {
            border-left: 3px solid #cbd5e1;
            padding-left: 14px;
            margin: 16px 0;
            color: #475569;
            font-style: italic;
          }
          pre {
            background: #f1f5f9;
            padding: 12px;
            border-radius: 6px;
            font-size: 9.5pt;
            white-space: pre-wrap;
          }
          code {
            background: #f1f5f9;
            padding: 2px 4px;
            border-radius: 4px;
            font-size: 9.5pt;
          }
          img {
            max-width: 100%;
            height: auto;
            border-radius: 6px;
            margin: 16px 0;
          }
        </style>
      </head>
      <body>
        ${article.featuredImage ? `<img class="featured-img" src="${article.featuredImage}" alt="" />` : ''}
        <h1>${article.title}</h1>
        <div class="meta">
          ${article.formattedDate ? `@ ${article.formattedDate} · ` : ''}
          ${article.readingTimeMinutes} min · ${article.wordCount} words
          ${article.byline ? ` · By ${article.byline}` : ''}
        </div>
        <div class="content">
          ${article.contentHtml || `<p>${article.textContent}</p>`}
        </div>
      </body>
    </html>
  `);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      // Fallback
    } finally {
      setTimeout(() => {
        iframe.remove();
      }, 2000);
    }
  }, 350);
}
