import { PdfConfig, PdfDocumentData } from './types';
import { extractArticle, cleanTitle } from '../reader-mode/readerEngine';

/**
 * Generates a clean kebab-cased filename with .pdf extension
 * E.g. "Rewrite Rename Prompt" -> "rewrite-rename-prompt.pdf"
 */
export function generateFilename(title: string): string {
  if (!title) return 'document.pdf';
  const clean = cleanTitle(title);
  const slug = clean
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 60);

  return `${slug || 'document'}.pdf`;
}

/**
 * Formats current timestamp matching "17/10/2026, 16:22:50" format from Screenshot 2
 */
export function formatCurrentTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());

  return `${day}/${month}/${year}, ${hours}:${minutes}:${seconds}`;
}

/**
 * Resolves relative URLs to absolute
 */
function resolveUrl(src: string, baseUrl: string): string {
  try {
    return new URL(src, baseUrl).href;
  } catch {
    return src;
  }
}

/**
 * Strips noise, extension elements, scripts, and event handlers
 */
function sanitizeClonedElement(el: Element, baseUrl: string, stripNavFooter: boolean): void {
  // Remove extension root elements
  el.querySelectorAll('auzaar-pro-root, tool-box-root, script, noscript, style, iframe, object, embed, dialog').forEach((n) => n.remove());

  // Optionally strip navigation, headers, footers, sidebars, and ads
  if (stripNavFooter) {
    const noiseSelectors = [
      'nav',
      'footer',
      'aside',
      '.sidebar',
      '.comments',
      '.social-share',
      '.share-bar',
      '.cookie-banner',
      '.cookie-notice',
      '.ad',
      '.ads',
      '.advertisement',
      '.ad-box',
      '.ad-container',
      '.google-ad',
      '[role="banner"]',
      '[role="navigation"]',
      '[role="alert"]',
    ];
    for (const sel of noiseSelectors) {
      try {
        el.querySelectorAll(sel).forEach((n) => n.remove());
      } catch {
        // Ignore
      }
    }
  }

  // Clean attributes and fix links/images
  el.querySelectorAll('*').forEach((node) => {
    const attrNames = Array.from(node.attributes).map((a) => a.name);
    for (const name of attrNames) {
      if (name.startsWith('on') || name === 'style') {
        node.removeAttribute(name);
      }
    }

    const tag = node.tagName.toLowerCase();
    if (tag === 'a') {
      const href = node.getAttribute('href');
      if (href) {
        if (href.startsWith('javascript:')) {
          node.setAttribute('href', '#');
        } else {
          node.setAttribute('href', resolveUrl(href, baseUrl));
        }
      }
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }

    if (tag === 'img') {
      const src =
        node.getAttribute('src') ||
        node.getAttribute('data-src') ||
        node.getAttribute('data-original');
      if (src) {
        node.setAttribute('src', resolveUrl(src, baseUrl));
      }
      node.removeAttribute('srcset');
      node.removeAttribute('sizes');
      node.removeAttribute('loading');
    }
  });
}

/**
 * Extracts and prepares content based on selected PDF source configuration
 */
export function extractPdfContent(doc: Document = document, config: PdfConfig): PdfDocumentData {
  const baseUrl = doc.location?.href || 'https://example.com';
  const h1 = doc.querySelector('h1');
  const h1Text = h1?.textContent?.trim() || '';
  const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute('content');
  const docTitle = doc.title || '';

  const rawTitle = (h1Text && h1Text.length >= 6) ? h1Text : (ogTitle || docTitle || 'Untitled Document');
  const title = cleanTitle(rawTitle);
  const formattedTimestamp = formatCurrentTimestamp();
  const filename = generateFilename(title);

  let contentHtml = '';
  let rawText = '';

  if (config.source === 'reader') {
    // 1. Reader Mode source: clean extracted article
    const article = extractArticle(doc);
    contentHtml = article.contentHtml || `<p>${article.textContent}</p>`;
    rawText = article.textContent;
  } else if (config.source === 'pick' && config.pickedHtml) {
    // 2. Pick element source: specific captured DOM snippet
    const container = doc.createElement('div');
    container.innerHTML = config.pickedHtml;
    sanitizeClonedElement(container, baseUrl, false);
    contentHtml = container.innerHTML;
    rawText = container.textContent || '';
  } else {
    // 3. Body / Full Page source
    const bodyClone = doc.body.cloneNode(true) as HTMLElement;
    sanitizeClonedElement(bodyClone, baseUrl, config.stripNavFooter && config.source === 'body');

    // Remove any main title if it duplicates the document header
    const firstH1 = bodyClone.querySelector('h1');
    if (firstH1 && firstH1.textContent?.trim().toLowerCase() === title.toLowerCase()) {
      firstH1.remove();
    }

    contentHtml = bodyClone.innerHTML;
    rawText = bodyClone.textContent || '';
  }

  return {
    title,
    sourceUrl: baseUrl,
    formattedTimestamp,
    filename,
    contentHtml,
    rawText: rawText.trim(),
  };
}

/**
 * Builds standalone print-ready HTML document
 */
export function generatePrintHtml(data: PdfDocumentData, config: PdfConfig): string {
  const pageSizes: Record<string, string> = {
    auto: 'auto',
    a4: 'A4',
    letter: 'letter',
  };

  const chosenSize = pageSizes[config.paperSize] || 'auto';
  const orientation = config.orientation;
  const margin = config.marginMm;

  return `
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>${data.title}</title>
    <style>
      @page {
        size: ${chosenSize} ${orientation};
        margin: ${margin}mm;
      }

      *, *::before, *::after {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #111827;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        font-size: 13pt;
        line-height: 1.6;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      .pdf-document-header {
        margin-bottom: 24px;
        padding-bottom: 14px;
        border-bottom: 1px solid #e5e7eb;
      }

      .pdf-title {
        font-size: 24pt;
        font-weight: 700;
        line-height: 1.25;
        margin: 0 0 10px 0;
        color: #0f172a;
        font-family: 'Merriweather', Georgia, 'Times New Roman', serif;
      }

      .pdf-metadata {
        font-size: 9pt;
        color: #64748b;
        margin: 0;
        line-height: 1.4;
        word-break: break-all;
      }

      .pdf-metadata a {
        color: #2563eb;
        text-decoration: underline;
      }

      .pdf-content {
        margin-top: 16px;
      }

      .pdf-content h1,
      .pdf-content h2,
      .pdf-content h3,
      .pdf-content h4 {
        color: #0f172a;
        font-weight: 700;
        margin-top: 24px;
        margin-bottom: 10px;
        page-break-after: avoid;
      }

      .pdf-content h1 { font-size: 18pt; }
      .pdf-content h2 { font-size: 15pt; }
      .pdf-content h3 { font-size: 13pt; }

      .pdf-content p {
        margin-top: 0;
        margin-bottom: 14px;
      }

      .pdf-content ul,
      .pdf-content ol {
        margin-top: 0;
        margin-bottom: 14px;
        padding-left: 24px;
      }

      .pdf-content li {
        margin-bottom: 6px;
      }

      .pdf-content blockquote {
        margin: 16px 0;
        padding-left: 14px;
        border-left: 3px solid #cbd5e1;
        color: #475569;
        font-style: italic;
      }

      .pdf-content pre {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        padding: 12px;
        border-radius: 6px;
        font-size: 9.5pt;
        white-space: pre-wrap;
        word-break: break-all;
        page-break-inside: avoid;
      }

      .pdf-content code {
        background: #f1f5f9;
        padding: 2px 4px;
        border-radius: 4px;
        font-size: 9.5pt;
        font-family: 'Courier New', Courier, monospace;
      }

      .pdf-content table {
        width: 100%;
        border-collapse: collapse;
        margin: 18px 0;
        font-size: 10.5pt;
        page-break-inside: avoid;
      }

      .pdf-content th,
      .pdf-content td {
        border: 1px solid #d1d5db;
        padding: 8px 10px;
        text-align: left;
      }

      .pdf-content th {
        background: #f3f4f6;
        font-weight: 600;
      }

      .pdf-content a {
        color: #2563eb;
        text-decoration: underline;
      }

      ${
        !config.includeImages
          ? `
      img, picture, svg, figure {
        display: none !important;
      }
      `
          : `
      .pdf-content img {
        max-width: 100%;
        height: auto;
        display: block;
        margin: 16px auto;
        page-break-inside: avoid;
        border-radius: 4px;
      }
      `
      }

      @media print {
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
      }
    </style>
  </head>
  <body>
    <div class="pdf-document-header">
      <h1 class="pdf-title">${data.title}</h1>
      <div class="pdf-metadata">
        Saved from <a href="${data.sourceUrl}" target="_blank">${data.sourceUrl}</a> · ${data.formattedTimestamp}
      </div>
    </div>
    <div class="pdf-content">
      ${data.contentHtml}
    </div>
  </body>
</html>
  `;
}

/**
 * Triggers Chrome's native print preview with Destination: Save as PDF
 */
export function downloadPdf(data: PdfDocumentData, config: PdfConfig): void {
  const html = generatePrintHtml(data, config);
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

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch (err) {
      console.error('[Auzaar Pro] Print invocation failed:', err);
    } finally {
      setTimeout(() => {
        iframe.remove();
      }, 3000);
    }
  }, 350);
}

/**
 * Opens print-ready document in a new tab
 */
export function openPdfInNewTab(data: PdfDocumentData, config: PdfConfig): void {
  const html = generatePrintHtml(data, config);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
