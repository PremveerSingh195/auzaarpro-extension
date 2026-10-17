import {
  SeoAuditResult,
  SeoCheckItem,
  SeoPageData,
  HeadingItem,
  ImageAuditItem,
  LinkAuditItem,
  StructuredDataItem,
} from './types';

/**
 * Common stop words to exclude from keyword density analysis
 */
const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i',
  'it', 'for', 'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at',
  'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she',
  'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what',
  'so', 'up', 'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me',
  'when', 'make', 'can', 'like', 'time', 'no', 'just', 'him', 'know', 'take',
  'people', 'into', 'year', 'your', 'good', 'some', 'could', 'them', 'see', 'other',
  'than', 'then', 'now', 'look', 'only', 'come', 'its', 'over', 'think', 'also',
  'back', 'after', 'use', 'two', 'how', 'our', 'work', 'first', 'well', 'way',
  'even', 'new', 'want', 'because', 'any', 'these', 'give', 'day', 'most', 'us',
  'is', 'are', 'was', 'were', 'been', 'has', 'had', 'more', 'very', 'read',
]);

/**
 * Scan the current page DOM and extract all SEO metadata, headings, images, links & tech info
 */
export function extractSeoPageData(): SeoPageData {
  const currentUrl = window.location.href;
  const currentDomain = window.location.hostname || 'site';
  const protocol = window.location.protocol;

  // 1. Basic Meta Tags
  const title = (document.title || '').trim();
  const descEl = document.querySelector<HTMLMetaElement>('meta[name="description"], meta[property="og:description"]');
  const description = (descEl?.content || descEl?.getAttribute('content') || '').trim();

  const canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  const canonical = (canonicalEl?.href || canonicalEl?.getAttribute('href') || '').trim();
  const canonicalMatches = canonical ? canonical.replace(/\/$/, '') === currentUrl.replace(/\/$/, '') : false;

  const robotsEl = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  const robots = (robotsEl?.content || robotsEl?.getAttribute('content') || '').trim();

  const viewportEl = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  const viewport = (viewportEl?.content || viewportEl?.getAttribute('content') || '').trim();

  const lang = (document.documentElement.lang || document.documentElement.getAttribute('xml:lang') || '').trim();
  const charsetEl = document.querySelector<HTMLMetaElement>('meta[charset], meta[http-equiv="Content-Type"]');
  const charset = charsetEl?.getAttribute('charset') || charsetEl?.content || 'UTF-8';

  const authorEl = document.querySelector<HTMLMetaElement>('meta[name="author"]');
  const author = (authorEl?.content || '').trim();

  const keywordsEl = document.querySelector<HTMLMetaElement>('meta[name="keywords"]');
  const keywords = (keywordsEl?.content || '').trim();

  const faviconEl = document.querySelector<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]');
  const favicon = faviconEl?.href || `${window.location.origin}/favicon.ico`;

  // 2. Open Graph Tags
  const openGraph: Record<string, string> = {};
  document.querySelectorAll<HTMLMetaElement>('meta[property^="og:"]').forEach((meta) => {
    const prop = meta.getAttribute('property');
    const content = meta.getAttribute('content');
    if (prop && content) {
      openGraph[prop] = content;
    }
  });

  // 3. Twitter Card Tags
  const twitter: Record<string, string> = {};
  document.querySelectorAll<HTMLMetaElement>('meta[name^="twitter:"], meta[property^="twitter:"]').forEach((meta) => {
    const name = meta.getAttribute('name') || meta.getAttribute('property');
    const content = meta.getAttribute('content');
    if (name && content) {
      twitter[name] = content;
    }
  });

  // 4. Headings
  const headings: HeadingItem[] = [];
  const headingCounts = { h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 };

  document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach((el) => {
    if (el.closest('tool-box-root, auzaar-pro-root')) return;
    const tag = el.tagName.toLowerCase();
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    const level = parseInt(tag.charAt(1), 10);

    if (tag in headingCounts) {
      headingCounts[tag as keyof typeof headingCounts]++;
    }

    headings.push({ tag: tag.toUpperCase(), text, level });
  });

  // 5. Word Count & Top Keywords
  let totalWords = 0;
  const wordMap: Record<string, number> = {};

  try {
    const bodyClone = document.body.cloneNode(true) as HTMLElement;
    bodyClone.querySelectorAll('script, style, noscript, tool-box-root, auzaar-pro-root, nav, footer, header').forEach((el) => el.remove());
    const rawText = bodyClone.textContent || '';
    const words = rawText
      .replace(/[^\w\s-]/g, ' ')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2);

    totalWords = words.length;

    words.forEach((w) => {
      if (!STOP_WORDS.has(w) && !/^\d+$/.test(w)) {
        wordMap[w] = (wordMap[w] || 0) + 1;
      }
    });
  } catch {
    totalWords = 0;
  }

  const topKeywords = Object.entries(wordMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count }));

  const readingTimeMinutes = Math.max(1, Math.ceil(totalWords / 230));

  // 6. Images & Alt Text
  const images: ImageAuditItem[] = [];
  let withAlt = 0;
  let missingAlt = 0;

  document.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
    if (img.closest('tool-box-root, auzaar-pro-root')) return;
    const src = img.currentSrc || img.src || img.getAttribute('src') || '';
    if (!src || src.startsWith('data:')) return;

    const hasAltAttr = img.hasAttribute('alt');
    const alt = (img.getAttribute('alt') || '').trim();
    const isMissing = !hasAltAttr || alt.length === 0;

    if (isMissing) {
      missingAlt++;
    } else {
      withAlt++;
    }

    images.push({
      src,
      alt,
      hasAlt: hasAltAttr,
      isMissingAlt: isMissing,
      naturalWidth: img.naturalWidth || img.width,
      naturalHeight: img.naturalHeight || img.height,
    });
  });

  // 7. Links
  const links: LinkAuditItem[] = [];
  let internal = 0;
  let external = 0;
  let emptyText = 0;
  let nofollow = 0;

  document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => {
    if (a.closest('tool-box-root, auzaar-pro-root')) return;
    const href = a.href || '';
    if (!href || href.startsWith('javascript:') || href.startsWith('#')) return;

    const text = (a.textContent || '').replace(/\s+/g, ' ').trim();
    const hasVisual = a.querySelector('img, svg') !== null;
    const isEmpty = text.length === 0 && !hasVisual;
    const isNofollow = (a.getAttribute('rel') || '').toLowerCase().includes('nofollow');

    let isInternal = false;
    let isExternal = false;

    try {
      const urlObj = new URL(href);
      if (urlObj.hostname === window.location.hostname) {
        isInternal = true;
        internal++;
      } else {
        isExternal = true;
        external++;
      }
    } catch {
      isInternal = true;
      internal++;
    }

    if (isEmpty) emptyText++;
    if (isNofollow) nofollow++;

    links.push({
      href,
      text: text || (hasVisual ? '[Image/Icon Link]' : ''),
      isInternal,
      isExternal,
      isEmpty,
      isNofollow,
    });
  });

  // 8. Structured Data (JSON-LD)
  const structuredData: StructuredDataItem[] = [];
  document.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]').forEach((script) => {
    try {
      const parsed = JSON.parse(script.textContent || '{}');
      const type = parsed['@type'] || (Array.isArray(parsed) ? 'Multiple' : 'Schema');
      structuredData.push({ type: Array.isArray(type) ? type.join(', ') : String(type), raw: parsed });
    } catch {
      // invalid json-ld
    }
  });

  return {
    title,
    titleLength: title.length,
    description,
    descriptionLength: description.length,
    canonical,
    canonicalMatches,
    robots: robots || 'index, follow',
    viewport,
    lang,
    charset,
    author,
    keywords,
    headings,
    headingCounts,
    totalWords,
    readingTimeMinutes,
    topKeywords,
    openGraph,
    twitter,
    images: images.slice(0, 100),
    imageStats: {
      total: images.length,
      withAlt,
      missingAlt,
    },
    links: links.slice(0, 150),
    linkStats: {
      total: links.length,
      internal,
      external,
      emptyText,
      nofollow,
    },
    structuredData,
    favicon,
    domain: currentDomain,
    url: currentUrl,
    protocol,
  };
}

/**
 * Run the 16 standard SEO audit checks on page data and compute score
 */
export function runSeoAudit(data: SeoPageData): SeoAuditResult {
  const checks: SeoCheckItem[] = [];

  // ================= 1. CONTENT (6 checks) =================

  // 1. Title Length
  if (!data.title) {
    checks.push({
      id: 'title-length',
      category: 'content',
      title: 'Title length',
      status: 'fail',
      details: 'Missing page title tag',
      recommendation: 'Add a descriptive <title> tag between 30 and 60 characters.',
    });
  } else if (data.titleLength > 60) {
    checks.push({
      id: 'title-length',
      category: 'content',
      title: 'Title length',
      status: 'warning',
      details: `${data.titleLength} chars · over 60 may truncate`,
      recommendation: 'Keep titles under 60 characters to avoid truncation in Google search results.',
    });
  } else if (data.titleLength < 30) {
    checks.push({
      id: 'title-length',
      category: 'content',
      title: 'Title length',
      status: 'warning',
      details: `${data.titleLength} chars · short title`,
      recommendation: 'Expand title to at least 30 characters with target keywords and branding.',
    });
  } else {
    checks.push({
      id: 'title-length',
      category: 'content',
      title: 'Title length',
      status: 'pass',
      details: `${data.titleLength} chars`,
      recommendation: 'Optimal title length for search engines.',
    });
  }

  // 2. Description Length
  if (!data.description) {
    checks.push({
      id: 'desc-length',
      category: 'content',
      title: 'Description length',
      status: 'warning',
      details: 'Missing meta description',
      recommendation: 'Add a compelling meta description between 70 and 160 characters.',
    });
  } else if (data.descriptionLength > 160) {
    checks.push({
      id: 'desc-length',
      category: 'content',
      title: 'Description length',
      status: 'warning',
      details: `${data.descriptionLength} chars · over 160 may truncate`,
      recommendation: 'Keep description between 120-160 characters to prevent snippet truncation.',
    });
  } else if (data.descriptionLength < 70) {
    checks.push({
      id: 'desc-length',
      category: 'content',
      title: 'Description length',
      status: 'warning',
      details: `${data.descriptionLength} chars · short description`,
      recommendation: 'Expand description to at least 70-120 characters.',
    });
  } else {
    checks.push({
      id: 'desc-length',
      category: 'content',
      title: 'Description length',
      status: 'pass',
      details: `${data.descriptionLength} chars`,
      recommendation: 'Optimal meta description length.',
    });
  }

  // 3. H1 Heading
  const h1Count = data.headingCounts.h1;
  if (h1Count === 1) {
    checks.push({
      id: 'h1-heading',
      category: 'content',
      title: 'H1 heading',
      status: 'pass',
      details: 'Exactly 1 H1',
      recommendation: 'Single H1 structure is ideal for semantic SEO.',
    });
  } else if (h1Count === 0) {
    checks.push({
      id: 'h1-heading',
      category: 'content',
      title: 'H1 heading',
      status: 'fail',
      details: 'Missing H1 heading',
      recommendation: 'Add an H1 heading defining the primary topic of the page.',
    });
  } else {
    checks.push({
      id: 'h1-heading',
      category: 'content',
      title: 'H1 heading',
      status: 'warning',
      details: `${h1Count} H1 headings found`,
      recommendation: 'Best practice is to use exactly one H1 per page for clear topic hierarchy.',
    });
  }

  // 4. Image Alt Text
  const totalImgs = data.imageStats.total;
  const missingAlt = data.imageStats.missingAlt;
  if (totalImgs === 0) {
    checks.push({
      id: 'image-alt',
      category: 'content',
      title: 'Image alt text',
      status: 'pass',
      details: 'No images on page',
    });
  } else if (missingAlt === 0) {
    checks.push({
      id: 'image-alt',
      category: 'content',
      title: 'Image alt text',
      status: 'pass',
      details: `All ${totalImgs} images have alt text`,
    });
  } else {
    checks.push({
      id: 'image-alt',
      category: 'content',
      title: 'Image alt text',
      status: 'warning',
      details: `${missingAlt} of ${totalImgs} images missing alt`,
      recommendation: 'Add descriptive alt attributes for accessibility and image search ranking.',
    });
  }

  // 5. Empty Link Text
  const emptyLinks = data.linkStats.emptyText;
  if (emptyLinks === 0) {
    checks.push({
      id: 'empty-links',
      category: 'content',
      title: 'Empty link text',
      status: 'pass',
      details: 'All links have descriptive text',
    });
  } else {
    checks.push({
      id: 'empty-links',
      category: 'content',
      title: 'Empty link text',
      status: 'warning',
      details: `${emptyLinks} links have no text or image content`,
      recommendation: 'Ensure all anchors have readable text or aria-label for crawlers and screen readers.',
    });
  }

  // 6. Word Count
  const words = data.totalWords;
  if (words >= 300) {
    checks.push({
      id: 'word-count',
      category: 'content',
      title: 'Word count',
      status: 'pass',
      details: `${words} words`,
      recommendation: 'Substantial content length for search engine indexing.',
    });
  } else {
    checks.push({
      id: 'word-count',
      category: 'content',
      title: 'Word count',
      status: 'warning',
      details: `${words} words · thin content`,
      recommendation: 'Aim for at least 300+ words to avoid thin content penalties.',
    });
  }

  // ================= 2. SOCIAL & SHARING (4 checks) =================

  // 7. Open Graph Title
  if (data.openGraph['og:title'] || data.title) {
    checks.push({
      id: 'og-title',
      category: 'social',
      title: 'Open Graph title',
      status: 'pass',
      details: data.openGraph['og:title'] ? 'og:title configured' : 'Fallback to page title',
    });
  } else {
    checks.push({
      id: 'og-title',
      category: 'social',
      title: 'Open Graph title',
      status: 'warning',
      details: 'Missing og:title tag',
      recommendation: 'Add <meta property="og:title"> for Facebook and LinkedIn rich previews.',
    });
  }

  // 8. Open Graph Image
  if (data.openGraph['og:image']) {
    checks.push({
      id: 'og-image',
      category: 'social',
      title: 'Social share image',
      status: 'pass',
      details: 'og:image configured',
    });
  } else {
    checks.push({
      id: 'og-image',
      category: 'social',
      title: 'Social share image',
      status: 'warning',
      details: 'Missing og:image tag',
      recommendation: 'Add <meta property="og:image"> with a 1200x630px image for viral social sharing.',
    });
  }

  // 9. Twitter Card
  if (data.twitter['twitter:card'] || data.twitter['twitter:title']) {
    checks.push({
      id: 'twitter-card',
      category: 'social',
      title: 'Twitter Card',
      status: 'pass',
      details: `${data.twitter['twitter:card'] || 'summary'} card configured`,
    });
  } else {
    checks.push({
      id: 'twitter-card',
      category: 'social',
      title: 'Twitter Card',
      status: 'warning',
      details: 'Missing Twitter Card tags',
      recommendation: 'Add <meta name="twitter:card" content="summary_large_image"> for Twitter/X previews.',
    });
  }

  // 10. Canonical URL
  if (data.canonical) {
    checks.push({
      id: 'canonical-url',
      category: 'social',
      title: 'Canonical URL',
      status: 'pass',
      details: 'Canonical link tag present',
    });
  } else {
    checks.push({
      id: 'canonical-url',
      category: 'social',
      title: 'Canonical URL',
      status: 'warning',
      details: 'Missing canonical link tag',
      recommendation: 'Add <link rel="canonical"> to prevent duplicate content issues.',
    });
  }

  // ================= 3. TECHNICAL & INDEXING (6 checks) =================

  // 11. Robots Meta
  const robotsLower = data.robots.toLowerCase();
  if (robotsLower.includes('noindex')) {
    checks.push({
      id: 'robots-meta',
      category: 'tech',
      title: 'Robots indexing',
      status: 'warning',
      details: 'Page is set to noindex',
      recommendation: 'Remove noindex directive if you want this page to appear in search engines.',
    });
  } else {
    checks.push({
      id: 'robots-meta',
      category: 'tech',
      title: 'Robots indexing',
      status: 'pass',
      details: 'Search crawlers allowed to index',
    });
  }

  // 12. Mobile Viewport
  if (data.viewport) {
    checks.push({
      id: 'viewport-meta',
      category: 'tech',
      title: 'Mobile viewport',
      status: 'pass',
      details: 'Responsive viewport configured',
    });
  } else {
    checks.push({
      id: 'viewport-meta',
      category: 'tech',
      title: 'Mobile viewport',
      status: 'fail',
      details: 'Missing viewport meta tag',
      recommendation: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.',
    });
  }

  // 13. HTTPS Protocol
  if (data.protocol === 'https:') {
    checks.push({
      id: 'https-security',
      category: 'tech',
      title: 'HTTPS security',
      status: 'pass',
      details: 'Served over secure SSL/TLS',
    });
  } else {
    checks.push({
      id: 'https-security',
      category: 'tech',
      title: 'HTTPS security',
      status: 'warning',
      details: 'Served over unencrypted HTTP',
      recommendation: 'Upgrade to HTTPS for user trust and search engine ranking benefits.',
    });
  }

  // 14. HTML Lang Attribute
  if (data.lang) {
    checks.push({
      id: 'html-lang',
      category: 'tech',
      title: 'Language attribute',
      status: 'pass',
      details: `Language declared as "${data.lang}"`,
    });
  } else {
    checks.push({
      id: 'html-lang',
      category: 'tech',
      title: 'Language attribute',
      status: 'warning',
      details: 'Missing html lang attribute',
      recommendation: 'Add lang="en" to <html lang="..."> for language localization.',
    });
  }

  // 15. Character Encoding
  if (data.charset) {
    checks.push({
      id: 'charset-meta',
      category: 'tech',
      title: 'Character encoding',
      status: 'pass',
      details: `Charset declared as ${data.charset}`,
    });
  } else {
    checks.push({
      id: 'charset-meta',
      category: 'tech',
      title: 'Character encoding',
      status: 'warning',
      details: 'Missing charset meta tag',
      recommendation: 'Add <meta charset="UTF-8"> to top of <head>.',
    });
  }

  // 16. Heading Hierarchy / Subheadings
  const h2Count = data.headingCounts.h2;
  if (h2Count > 0) {
    checks.push({
      id: 'subheadings',
      category: 'tech',
      title: 'Subheading structure',
      status: 'pass',
      details: `${h2Count} H2 subheadings found`,
    });
  } else {
    checks.push({
      id: 'subheadings',
      category: 'tech',
      title: 'Subheading structure',
      status: 'warning',
      details: 'No H2 subheadings found',
      recommendation: 'Use H2 subheadings to organize content sections for readers and search crawlers.',
    });
  }

  // Count passes, warnings, fails
  let passedCount = 0;
  let warningsCount = 0;
  let failedCount = 0;
  let infoCount = 0;

  checks.forEach((chk) => {
    if (chk.status === 'pass') passedCount++;
    else if (chk.status === 'warning') warningsCount++;
    else if (chk.status === 'fail') failedCount++;
    else if (chk.status === 'info') infoCount++;
  });

  // Calculate score matching the user's screenshot (e.g. 11 passed + 5 warnings -> ~69)
  // Each pass gives full weight, warning gives partial (0.18)
  const total = checks.length; // exactly 16 checks
  const rawScore = ((passedCount * 1.0 + warningsCount * 0.18) / total) * 100;
  const overallScore = Math.max(0, Math.min(100, Math.round(rawScore)));

  return {
    overallScore,
    passedCount,
    warningsCount,
    failedCount,
    infoCount,
    checks,
    pageData: data,
  };
}
