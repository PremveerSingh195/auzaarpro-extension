import { MarkdownConfig, MarkdownStats } from './types';

/**
 * Strips common site brand suffixes from page title
 */
export function cleanPageTitle(rawTitle: string): string {
  if (!rawTitle) return 'webpage';
  const trimmed = rawTitle.trim();
  const delimiters = [' | ', ' - ', ' — ', ' – ', ' :: ', ' » '];
  for (const delim of delimiters) {
    const parts = trimmed.split(delim);
    if (parts.length > 1 && parts[0].trim().length >= 4) {
      return parts[0].trim();
    }
  }
  return trimmed;
}

/**
 * Generates a clean, filesystem-safe filename from a title
 */
export function slugifyFilename(title: string): string {
  const clean = cleanPageTitle(title)
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 50);
  return (clean || 'webpage') + '.md';
}

/**
 * Resolves a potentially relative URL against a base URL
 */
export function resolveUrl(href: string, baseUrl: string): string {
  try {
    return new URL(href, baseUrl).href;
  } catch {
    return href;
  }
}

/**
 * Strips nav, footer, scripts, and clutter from a DOM element
 */
export function cleanDomElement(root: HTMLElement, stripNavFooter: boolean): void {
  // Always strip script, style, noscript, iframe, svg hidden templates
  const alwaysRemove = root.querySelectorAll(
    'script, style, noscript, iframe, object, embed, template, auzaar-pro-root, tool-box-root, #auzaar-pro-app-root'
  );
  alwaysRemove.forEach((el) => el.remove());

  if (stripNavFooter) {
    const navAndFooters = root.querySelectorAll(
      'nav, header, footer, aside, [role="navigation"], [role="banner"], [role="contentinfo"], .nav, .navbar, .footer, .header, .sidebar, .menu, .cookie-banner, .advertisement, [class*="ad-container"]'
    );
    navAndFooters.forEach((el) => {
      // Don't accidentally remove main content if mislabeled
      if (!el.matches('article, main, [role="main"]')) {
        el.remove();
      }
    });
  }
}

/**
 * Finds and extracts the main readable content container
 */
export function extractMainContent(doc: Document, stripNavFooter: boolean): HTMLElement {
  const clone = doc.body.cloneNode(true) as HTMLElement;
  cleanDomElement(clone, stripNavFooter);

  // 1. Look for semantic content elements
  const candidates = [
    clone.querySelector('article'),
    clone.querySelector('main'),
    clone.querySelector('[role="main"]'),
    clone.querySelector('.post-content, .article-body, .entry-content, .content-area, #content, .main-content'),
  ];

  for (const cand of candidates) {
    if (cand && (cand.textContent || '').trim().length > 120) {
      return cand as HTMLElement;
    }
  }

  // 2. Score remaining containers by text length and paragraph density
  const blocks = Array.from(clone.querySelectorAll('div, section'));
  let bestContainer: HTMLElement = clone;
  let highestScore = 0;

  for (const block of blocks) {
    const text = (block.textContent || '').trim();
    if (text.length < 150) continue;

    const pCount = block.querySelectorAll('p').length;
    const hCount = block.querySelectorAll('h1, h2, h3, h4, h5, h6').length;
    const linkLength = Array.from(block.querySelectorAll('a')).reduce(
      (sum, a) => sum + (a.textContent || '').length,
      0
    );

    // High text-to-link ratio indicates article content rather than navigation menus
    const linkDensity = linkLength / (text.length || 1);
    if (linkDensity > 0.5) continue;

    const score = text.length * 0.4 + pCount * 120 + hCount * 50;
    if (score > highestScore) {
      highestScore = score;
      bestContainer = block as HTMLElement;
    }
  }

  return bestContainer;
}

/**
 * Converts a table DOM element to GitHub-flavored Markdown
 */
function convertTableToMarkdown(table: HTMLTableElement, baseUrl: string, options: { includeLinks: boolean }): string {
  const rows = Array.from(table.querySelectorAll('tr'));
  if (rows.length === 0) return '';

  const tableData: string[][] = [];
  rows.forEach((row) => {
    const cells = Array.from(row.querySelectorAll('th, td'));
    if (cells.length > 0) {
      const rowTexts = cells.map((cell) => {
        const text = nodeToMarkdown(cell, baseUrl, { ...options, includeImages: false }).replace(/\n+/g, ' ').replace(/\|/g, '\\|').trim();
        return text || ' ';
      });
      tableData.push(rowTexts);
    }
  });

  if (tableData.length === 0) return '';

  // Standardize column count
  const maxCols = Math.max(...tableData.map((r) => r.length));
  if (maxCols === 0) return '';

  const normalized = tableData.map((row) => {
    while (row.length < maxCols) row.push(' ');
    return row;
  });

  const headerRow = normalized[0];
  const separatorRow = new Array(maxCols).fill('---');
  const bodyRows = normalized.slice(1);

  const lines: string[] = [];
  lines.push(`| ${headerRow.join(' | ')} |`);
  lines.push(`| ${separatorRow.join(' | ')} |`);
  bodyRows.forEach((r) => {
    lines.push(`| ${r.join(' | ')} |`);
  });

  return '\n\n' + lines.join('\n') + '\n\n';
}

/**
 * Recursively converts a DOM node to Markdown syntax
 */
export function nodeToMarkdown(
  node: Node,
  baseUrl: string,
  options: { includeImages: boolean; includeLinks: boolean }
): string {
  // 1. Text node
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    // Collapse excess spaces inside text but keep leading/trailing single space if present
    return text.replace(/[\t\r\n]+/g, ' ');
  }

  // 2. Element node
  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  // Hidden or non-content tags
  if (
    tag === 'script' ||
    tag === 'style' ||
    tag === 'noscript' ||
    tag === 'svg' ||
    tag === 'iframe' ||
    tag === 'button' ||
    tag === 'input' ||
    tag === 'select' ||
    tag === 'textarea' ||
    el.getAttribute('aria-hidden') === 'true' ||
    el.style.display === 'none'
  ) {
    return '';
  }

  // Children processor helper
  const getChildrenMarkdown = () => {
    let result = '';
    node.childNodes.forEach((child) => {
      result += nodeToMarkdown(child, baseUrl, options);
    });
    return result;
  };

  switch (tag) {
    case 'h1':
      return `\n\n# ${getChildrenMarkdown().trim()}\n\n`;
    case 'h2':
      return `\n\n## ${getChildrenMarkdown().trim()}\n\n`;
    case 'h3':
      return `\n\n### ${getChildrenMarkdown().trim()}\n\n`;
    case 'h4':
      return `\n\n#### ${getChildrenMarkdown().trim()}\n\n`;
    case 'h5':
      return `\n\n##### ${getChildrenMarkdown().trim()}\n\n`;
    case 'h6':
      return `\n\n###### ${getChildrenMarkdown().trim()}\n\n`;

    case 'p': {
      const content = getChildrenMarkdown().trim();
      return content ? `\n\n${content}\n\n` : '';
    }

    case 'br':
      return '\n';

    case 'hr':
      return '\n\n---\n\n';

    case 'strong':
    case 'b': {
      const content = getChildrenMarkdown().trim();
      return content ? `**${content}**` : '';
    }

    case 'em':
    case 'i': {
      const content = getChildrenMarkdown().trim();
      return content ? `*${content}*` : '';
    }

    case 'del':
    case 's':
    case 'strike': {
      const content = getChildrenMarkdown().trim();
      return content ? `~~${content}~~` : '';
    }

    case 'code': {
      // Check if inside pre
      if (el.parentElement && el.parentElement.tagName.toLowerCase() === 'pre') {
        return el.textContent || '';
      }
      const code = el.textContent || '';
      return code ? `\`${code}\`` : '';
    }

    case 'pre': {
      const codeChild = el.querySelector('code');
      const rawCode = (codeChild ? codeChild.textContent : el.textContent) || '';
      let lang = '';
      const classAttr = el.getAttribute('class') || codeChild?.getAttribute('class') || '';
      const langMatch = classAttr.match(/language-(\w+)|lang-(\w+)/);
      if (langMatch) {
        lang = langMatch[1] || langMatch[2] || '';
      }
      return `\n\n\`\`\`${lang}\n${rawCode.trim()}\n\`\`\`\n\n`;
    }

    case 'blockquote': {
      const content = getChildrenMarkdown().trim();
      if (!content) return '';
      const quoted = content
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n');
      return `\n\n${quoted}\n\n`;
    }

    case 'ul': {
      const items: string[] = [];
      Array.from(el.children).forEach((li) => {
        if (li.tagName.toLowerCase() === 'li') {
          const itemText = nodeToMarkdown(li, baseUrl, options).trim();
          if (itemText) {
            items.push(`- ${itemText}`);
          }
        }
      });
      return items.length > 0 ? `\n\n${items.join('\n')}\n\n` : '';
    }

    case 'ol': {
      const items: string[] = [];
      let index = 1;
      Array.from(el.children).forEach((li) => {
        if (li.tagName.toLowerCase() === 'li') {
          const itemText = nodeToMarkdown(li, baseUrl, options).trim();
          if (itemText) {
            items.push(`${index}. ${itemText}`);
            index++;
          }
        }
      });
      return items.length > 0 ? `\n\n${items.join('\n')}\n\n` : '';
    }

    case 'li': {
      return getChildrenMarkdown().trim();
    }

    case 'a': {
      const href = el.getAttribute('href');
      const innerMd = getChildrenMarkdown().trim();

      if (!options.includeLinks || !href || href.startsWith('javascript:')) {
        return innerMd;
      }

      const fullUrl = resolveUrl(href, baseUrl);
      return innerMd ? `[${innerMd}](${fullUrl})` : `[${fullUrl}](${fullUrl})`;
    }

    case 'img': {
      if (!options.includeImages) return '';

      const src = el.getAttribute('src') || el.getAttribute('data-src');
      if (!src || src.startsWith('data:image/svg') && src.length < 60) return '';

      const alt = (el.getAttribute('alt') || el.getAttribute('title') || '').trim();
      const fullUrl = resolveUrl(src, baseUrl);
      return `![${alt}](${fullUrl})`;
    }

    case 'table': {
      return convertTableToMarkdown(el as HTMLTableElement, baseUrl, options);
    }

    case 'div':
    case 'section':
    case 'article':
    case 'main':
    case 'header':
    case 'footer': {
      const content = getChildrenMarkdown();
      return content ? `\n\n${content.trim()}\n\n` : '';
    }

    default:
      return getChildrenMarkdown();
  }
}

/**
 * Converts a DOM container to clean, formatted Markdown
 */
export function htmlToMarkdown(
  root: HTMLElement,
  baseUrl: string,
  options: { includeImages: boolean; includeLinks: boolean }
): string {
  const raw = nodeToMarkdown(root, baseUrl, options);

  // Clean up whitespace: replace 3+ consecutive newlines with 2
  return raw
    .replace(/[ \t]+/g, ' ')
    .replace(/(\n[ \t]*){3,}/g, '\n\n')
    .trim();
}

/**
 * High-level function to generate the complete Markdown document
 * with page title and source header matching Screenshots 2 & 3
 */
export function generatePageMarkdown(
  doc: Document,
  config: MarkdownConfig,
  pickedElementHtml?: string
): string {
  const baseUrl = doc.location?.href || 'https://example.com';
  const pageTitle = doc.title || 'Untitled Webpage';

  let contentRoot: HTMLElement;

  if (config.sourceMode === 'pick' && pickedElementHtml) {
    const wrapper = doc.createElement('div');
    wrapper.innerHTML = pickedElementHtml;
    cleanDomElement(wrapper, config.stripNavFooter);
    contentRoot = wrapper;
  } else if (config.sourceMode === 'full') {
    const bodyClone = doc.body.cloneNode(true) as HTMLElement;
    cleanDomElement(bodyClone, config.stripNavFooter);
    contentRoot = bodyClone;
  } else {
    // 'main' content mode
    contentRoot = extractMainContent(doc, config.stripNavFooter);
  }

  const bodyMarkdown = htmlToMarkdown(contentRoot, baseUrl, {
    includeImages: config.includeImages,
    includeLinks: config.includeLinks,
  });

  // Construct header
  const header = `# ${pageTitle}\n\n> Source: <${baseUrl}>\n\n`;

  return header + bodyMarkdown;
}

/**
 * Calculates live statistics for the markdown document
 */
export function calculateMarkdownStats(markdown: string): MarkdownStats {
  if (!markdown.trim()) {
    return { words: 0, chars: 0, images: 0, links: 0 };
  }

  // Count chars (excluding \r)
  const chars = markdown.replace(/\r/g, '').length;

  // Count words
  const wordsMatch = markdown.trim().match(/[\w\p{L}]+/gu);
  const words = wordsMatch ? wordsMatch.length : 0;

  // Count images: ![alt](url)
  const imgMatches = markdown.match(/!\[.*?\]\(.*?\)/g);
  const images = imgMatches ? imgMatches.length : 0;

  // Count links: [text](url) that are not images
  // Replace images first then match remaining links
  const textWithoutImages = markdown.replace(/!\[.*?\]\(.*?\)/g, '');
  const linkMatches = textWithoutImages.match(/\[.*?\]\(.*?\)/g);
  const links = linkMatches ? linkMatches.length : 0;

  return { words, chars, images, links };
}

/**
 * Triggers browser download of the markdown text
 */
export function downloadMarkdownFile(markdown: string, title: string): void {
  const filename = slugifyFilename(title);
  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * Client-side safe Markdown-to-HTML parser for the live Preview pane
 */
export function markdownToHtml(markdown: string): string {
  if (!markdown) return '';

  const escapeHtml = (text: string) => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  };

  const lines = markdown.split('\n');
  const out: string[] = [];
  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let inUl = false;
  let inOl = false;
  let inTable = false;
  let tableHeaderParsed = false;

  const closeLists = () => {
    if (inUl) {
      out.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      out.push('</ol>');
      inOl = false;
    }
  };

  const closeTable = () => {
    if (inTable) {
      out.push('</tbody></table></div>');
      inTable = false;
      tableHeaderParsed = false;
    }
  };

  const parseInline = (lineText: string): string => {
    let s = escapeHtml(lineText);

    // Images: ![alt](url)
    s = s.replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" style="max-width:100%;border-radius:6px;margin:8px 0;display:block;" />');

    // Links: [text](url)
    s = s.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:none;">$1</a>');

    // Bold: **text**
    s = s.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Strikethrough: ~~text~~
    s = s.replace(/~~(.*?)~~/g, '<del style="color:#64748b;">$1</del>');

    // Italics: *text*
    s = s.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Inline code: `code`
    s = s.replace(/`([^`]+)`/g, '<code style="background:#f1f5f9;color:#0f172a;padding:2px 5px;border-radius:4px;font-family:\'JetBrains Mono\',monospace;font-size:0.9em;">$1</code>');

    return s;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    // Code blocks ```
    if (trimmed.startsWith('```')) {
      if (inCodeBlock) {
        // Close code block
        inCodeBlock = false;
        out.push(
          `<pre style="background:#0f172a;color:#f8fafc;padding:12px 14px;border-radius:8px;overflow-x:auto;font-family:'JetBrains Mono',monospace;font-size:12px;margin:12px 0;"><code>${escapeHtml(codeBuffer.join('\n'))}</code></pre>`
        );
        codeBuffer = [];
      } else {
        closeLists();
        closeTable();
        inCodeBlock = true;
        codeBuffer = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(rawLine);
      continue;
    }

    // GFM Table: | Col | Col |
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      closeLists();
      const cells = trimmed
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());

      // Check if separator line: | --- | --- |
      if (cells.every((c) => /^:?-+:?$/.test(c))) {
        // Header separator
        continue;
      }

      if (!inTable) {
        inTable = true;
        tableHeaderParsed = false;
        out.push('<div style="overflow-x:auto;margin:14px 0;"><table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left;">');
      }

      if (!tableHeaderParsed) {
        tableHeaderParsed = true;
        out.push('<thead style="background:#f8fafc;border-bottom:2px solid #e2e8f0;"><tr>');
        cells.forEach((c) => {
          out.push(`<th style="padding:8px 12px;font-weight:600;color:#0f172a;">${parseInline(c)}</th>`);
        });
        out.push('</tr></thead><tbody>');
      } else {
        out.push('<tr style="border-bottom:1px solid #f1f5f9;">');
        cells.forEach((c) => {
          out.push(`<td style="padding:8px 12px;color:#334155;">${parseInline(c)}</td>`);
        });
        out.push('</tr>');
      }
      continue;
    } else {
      closeTable();
    }

    // Empty line
    if (!trimmed) {
      closeLists();
      continue;
    }

    // Headings
    if (trimmed.startsWith('# ')) {
      closeLists();
      out.push(`<h1 style="font-size:24px;font-weight:700;color:#0f172a;margin:20px 0 10px 0;line-height:1.25;">${parseInline(trimmed.slice(2))}</h1>`);
      continue;
    }
    if (trimmed.startsWith('## ')) {
      closeLists();
      out.push(`<h2 style="font-size:20px;font-weight:700;color:#0f172a;margin:18px 0 8px 0;line-height:1.3;">${parseInline(trimmed.slice(3))}</h2>`);
      continue;
    }
    if (trimmed.startsWith('### ')) {
      closeLists();
      out.push(`<h3 style="font-size:16px;font-weight:600;color:#0f172a;margin:16px 0 6px 0;line-height:1.35;">${parseInline(trimmed.slice(4))}</h3>`);
      continue;
    }
    if (trimmed.startsWith('#### ')) {
      closeLists();
      out.push(`<h4 style="font-size:14px;font-weight:600;color:#0f172a;margin:14px 0 4px 0;">${parseInline(trimmed.slice(5))}</h4>`);
      continue;
    }

    // Blockquote: > Source: ...
    if (trimmed.startsWith('> ')) {
      closeLists();
      out.push(
        `<blockquote style="border-left:3px solid #cbd5e1;padding-left:12px;margin:12px 0;color:#64748b;font-size:13px;line-height:1.5;">${parseInline(trimmed.slice(2))}</blockquote>`
      );
      continue;
    }

    // Horizontal Rule: ---
    if (trimmed === '---' || trimmed === '***') {
      closeLists();
      out.push('<hr style="border:none;border-top:1px solid #e2e8f0;margin:18px 0;" />');
      continue;
    }

    // Unordered List: - item
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      if (inOl) {
        out.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        inUl = true;
        out.push('<ul style="margin:8px 0 12px 20px;padding:0;color:#334155;line-height:1.6;font-size:13.5px;">');
      }
      out.push(`<li style="margin-bottom:4px;">${parseInline(trimmed.slice(2))}</li>`);
      continue;
    }

    // Ordered List: 1. item
    const olMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (olMatch) {
      if (inUl) {
        out.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        inOl = true;
        out.push('<ol style="margin:8px 0 12px 20px;padding:0;color:#334155;line-height:1.6;font-size:13.5px;">');
      }
      out.push(`<li style="margin-bottom:4px;">${parseInline(olMatch[2])}</li>`);
      continue;
    }

    // Standard paragraph
    closeLists();
    out.push(`<p style="margin:8px 0;color:#334155;line-height:1.6;font-size:13.5px;">${parseInline(trimmed)}</p>`);
  }

  closeLists();
  closeTable();
  return out.join('\n');
}
