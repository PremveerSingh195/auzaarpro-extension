import { DetectedPattern, PatternType, ScrapedColumn, ScrapedRow } from './types';

/**
 * Clean up text for column names or cell values
 */
export function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Convert string to clean Title Case header
 */
export function toHeaderCase(str: string): string {
  const cleaned = str
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
  if (!cleaned) return 'Column';
  return cleaned
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Format timestamp into DD/MM/YYYY at HH:mm
 */
export function formatScrapeTimestamp(timestamp: number): string {
  const d = new Date(timestamp);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `Scraped ${day}/${month}/${year} at ${hours}:${minutes}`;
}

/**
 * Generate a friendly column label from an element's attributes and role
 */
export function inferColumnLabel(el: Element, fallback: string): string {
  // Check aria-label
  const aria = el.getAttribute('aria-label');
  if (aria && aria.length < 35) return toHeaderCase(aria);

  // Check data attributes
  const testId = el.getAttribute('data-testid') || el.getAttribute('data-field');
  if (testId && testId.length < 30) return toHeaderCase(testId);

  // Check class name tokens
  if (typeof el.className === 'string' && el.className.trim()) {
    const classes = el.className.trim().split(/\s+/);
    for (const cls of classes) {
      const lower = cls.toLowerCase();
      if (lower.includes('category') || lower.includes('section') || lower.includes('kicker') || lower.includes('badge')) {
        return 'Category';
      }
      if (lower.includes('title') || lower.includes('headline') || lower.includes('heading')) {
        return 'Title';
      }
      if (lower.includes('author') || lower.includes('byline') || lower.includes('writer')) {
        return 'Author';
      }
      if (lower.includes('date') || lower.includes('time') || lower.includes('timestamp')) {
        return 'Date';
      }
      if (lower.includes('img') || lower.includes('image') || lower.includes('photo') || lower.includes('thumb')) {
        return 'Image';
      }
      if (lower.includes('price')) return 'Price';
      if (lower.includes('desc') || lower.includes('summary') || lower.includes('excerpt')) return 'Description';
    }
  }

  // Tag checks
  const tag = el.tagName.toLowerCase();
  if (tag.startsWith('h') && tag.length === 2) return 'Title';
  if (tag === 'time') return 'Date';
  if (tag === 'img') return 'Image';
  if (tag === 'a') return 'URL';

  return fallback;
}

interface DiscoveredField {
  id: string;
  name: string;
  type: 'text' | 'url' | 'image' | 'number';
  sourceAttr: 'text' | 'href' | 'src';
  selector?: string;
  elementIndex?: number;
}

/**
 * Extract structured rows and columns from an array of repeating container elements
 */
export function extractDataFromElements(
  elements: Element[],
  patternType: PatternType,
  columnFilter?: ScrapedColumn[]
): { columns: ScrapedColumn[]; rows: ScrapedRow[]; columnNames: string[] } {
  if (elements.length === 0) {
    return { columns: [], rows: [], columnNames: [] };
  }

  // 1. TABLE HANDLING
  if (patternType === 'table') {
    const tableEl = elements[0].closest('table');
    const headerCells = tableEl
      ? Array.from(tableEl.querySelectorAll('thead th, thead td, tr:first-child th'))
      : [];

    let columnHeaders: string[] = [];
    if (headerCells.length > 0) {
      columnHeaders = headerCells.map((th, i) => cleanText(th.textContent || '') || `Column ${i + 1}`);
    }

    const maxCols = Math.max(
      columnHeaders.length,
      ...elements.map((row) => row.querySelectorAll('td, th').length)
    );

    const columns: ScrapedColumn[] = [];
    for (let i = 0; i < maxCols; i++) {
      const name = columnHeaders[i] || `Column ${i + 1}`;
      columns.push({
        id: `col_${i}`,
        name,
        type: 'text',
        selected: true,
      });
    }

    const rows: ScrapedRow[] = [];
    elements.forEach((rowEl) => {
      const cells = Array.from(rowEl.querySelectorAll('td, th'));
      if (cells.length === 0) return;
      const rowData: ScrapedRow = {};
      columns.forEach((col, idx) => {
        const cell = cells[idx];
        if (cell) {
          const img = cell.querySelector('img');
          const link = cell.querySelector('a');
          if (img) {
            rowData[col.id] = img.src || img.getAttribute('src') || '';
            col.type = 'image';
          } else if (link && !cleanText(cell.textContent || '')) {
            rowData[col.id] = link.href || link.getAttribute('href') || '';
            col.type = 'url';
          } else {
            rowData[col.id] = cleanText(cell.textContent || '');
          }
        } else {
          rowData[col.id] = '';
        }
      });
      rows.push(rowData);
    });

    // Populate preview for columns
    if (rows.length > 0) {
      columns.forEach((c) => {
        c.preview = rows[0][c.id] || '';
      });
    }

    return {
      columns,
      rows,
      columnNames: columns.map((c) => c.name),
    };
  }

  // 2. REPEATING CARDS, LISTS, FEEDS & ARTICLES
  // Inspect the first sample elements to discover fields accurately
  const sampleItems = elements.slice(0, 5);
  const discoveredFields: DiscoveredField[] = [];
  const usedNamesCount: Record<string, number> = {};

  const registerField = (
    baseName: string,
    type: 'text' | 'url' | 'image' | 'number',
    sourceAttr: 'text' | 'href' | 'src',
    selector?: string,
    elementIndex?: number
  ): DiscoveredField => {
    let finalName = baseName;
    if (usedNamesCount[baseName]) {
      usedNamesCount[baseName] += 1;
      finalName = `${baseName} ${usedNamesCount[baseName]}`;
    } else {
      usedNamesCount[baseName] = 1;
    }
    const field: DiscoveredField = {
      id: `field_${discoveredFields.length}`,
      name: finalName,
      type,
      sourceAttr,
      selector,
      elementIndex,
    };
    discoveredFields.push(field);
    return field;
  };

  // Inspect the first sample element to find structured sub-elements
  const primarySample = sampleItems[0];
  if (primarySample) {
    // 1. Category / Section kicker
    const categoryLink = primarySample.querySelector<HTMLAnchorElement>(
      'a[class*="category"], a[class*="section"], a[class*="kicker"], [class*="category"] a, [class*="section"] a, [class*="tag"] a, [class*="kicker"] a'
    );
    if (categoryLink) {
      const textVal = cleanText(categoryLink.textContent || '');
      if (textVal) {
        registerField('Category', 'text', 'text', 'category-link');
      }
      if (categoryLink.href) {
        registerField('Category URL', 'url', 'href', 'category-link');
      }
    } else {
      const categoryText = primarySample.querySelector(
        '[class*="category"], [class*="section"], [class*="kicker"], [class*="tag"], [class*="badge"]'
      );
      if (categoryText && cleanText(categoryText.textContent || '')) {
        registerField('Category', 'text', 'text', 'category-text');
      }
    }

    // 2. Title / Headline
    const headingEl = primarySample.querySelector('h1, h2, h3, h4, h5, h6, [class*="title"], [class*="headline"]');
    if (headingEl) {
      const headingLink = headingEl.tagName.toLowerCase() === 'a'
        ? (headingEl as HTMLAnchorElement)
        : headingEl.querySelector<HTMLAnchorElement>('a');

      registerField('Title', 'text', 'text', 'heading');
      if (headingLink && headingLink.href) {
        registerField('Title URL', 'url', 'href', 'heading-link');
      }
    }

    // 3. Images and Image Links
    const imgEl = primarySample.querySelector<HTMLImageElement>('img');
    if (imgEl) {
      const parentLink = imgEl.closest('a');
      if (parentLink && parentLink.href) {
        registerField('Image URL', 'url', 'href', 'img-link');
      }
      registerField('Image', 'image', 'src', 'img');
    }

    // 4. Author / Byline
    const authorEl = primarySample.querySelector(
      '[class*="author"], [class*="byline"], [class*="writer"], [rel="author"], [class*="user"]'
    );
    if (authorEl) {
      registerField('Author', 'text', 'text', 'author');
      const authorLink = authorEl.tagName.toLowerCase() === 'a'
        ? (authorEl as HTMLAnchorElement)
        : authorEl.querySelector<HTMLAnchorElement>('a');
      if (authorLink && authorLink.href && !discoveredFields.some((f) => f.name === 'Author URL')) {
        registerField('Author URL', 'url', 'href', 'author-link');
      }
    }

    // 5. Date / Time
    const timeEl = primarySample.querySelector('time, [datetime], [class*="time"], [class*="date"]');
    if (timeEl && cleanText(timeEl.textContent || '')) {
      registerField('Date', 'text', 'text', 'time');
    }

    // 6. Summary / Description
    const descEl = primarySample.querySelector('p, [class*="desc"], [class*="summary"], [class*="excerpt"], [class*="intro"]');
    if (descEl && cleanText(descEl.textContent || '') && !descEl.querySelector('h1, h2, h3, h4')) {
      registerField('Description', 'text', 'text', 'desc');
    }

    // 7. General Links (check for any uncaptured main links)
    const allLinks = Array.from(primarySample.querySelectorAll<HTMLAnchorElement>('a[href]'));
    allLinks.forEach((a, idx) => {
      const text = cleanText(a.textContent || '');
      const href = a.href || '';
      if (!href || href.startsWith('javascript:')) return;

      // Don't duplicate if already extracted
      const label = inferColumnLabel(a, 'Link');
      const textColName = label;
      const urlColName = `${label} URL`;

      if (text && text.length > 1 && !discoveredFields.some((f) => f.name === textColName || f.name.startsWith(label))) {
        registerField(textColName, 'text', 'text', undefined, idx);
        registerField(urlColName, 'url', 'href', undefined, idx);
      } else if (!discoveredFields.some((f) => f.name === urlColName || f.name === 'URL')) {
        registerField(urlColName, 'url', 'href', undefined, idx);
      }
    });
  }

  // Fallback if no specific fields discovered
  if (discoveredFields.length === 0) {
    registerField('Text', 'text', 'text');
    const firstLink = primarySample?.querySelector('a[href]');
    if (firstLink) {
      registerField('URL', 'url', 'href');
    }
  }

  // Convert to ScrapedColumn objects
  const columns: ScrapedColumn[] = discoveredFields.map((f) => ({
    id: f.id,
    name: f.name,
    type: f.type,
    selector: f.selector,
    sourceAttr: f.sourceAttr,
    elementIndex: f.elementIndex,
    selected: columnFilter ? (columnFilter.find((c) => c.name === f.name)?.selected ?? true) : true,
  }));

  // Extract row values from all elements
  const rows: ScrapedRow[] = elements.map((item) => {
    const row: ScrapedRow = {};

    columns.forEach((col) => {
      const lower = col.name.toLowerCase();

      // CATEGORY
      if (lower.startsWith('category')) {
        const catLink = item.querySelector<HTMLAnchorElement>(
          'a[class*="category"], a[class*="section"], a[class*="kicker"], [class*="category"] a, [class*="section"] a, [class*="tag"] a, [class*="kicker"] a'
        );
        const catText = catLink || item.querySelector('[class*="category"], [class*="section"], [class*="kicker"], [class*="tag"], [class*="badge"]');

        if (lower.includes('url')) {
          row[col.id] = catLink?.href || '';
        } else {
          row[col.id] = catText ? cleanText(catText.textContent || '') : '';
        }
        return;
      }

      // TITLE / HEADLINE
      if (lower.startsWith('title') || lower.startsWith('headline')) {
        const headingEl = item.querySelector('h1, h2, h3, h4, h5, h6, [class*="title"], [class*="headline"]');
        const headingLink = headingEl?.tagName.toLowerCase() === 'a'
          ? (headingEl as HTMLAnchorElement)
          : headingEl?.querySelector<HTMLAnchorElement>('a');

        if (lower.includes('url')) {
          row[col.id] = headingLink?.href || '';
        } else {
          row[col.id] = headingEl ? cleanText(headingEl.textContent || '') : '';
        }
        return;
      }

      // IMAGE
      if (lower.startsWith('image')) {
        const img = item.querySelector<HTMLImageElement>('img');
        const parentLink = img?.closest<HTMLAnchorElement>('a');

        if (lower.includes('url')) {
          row[col.id] = parentLink?.href || '';
        } else {
          row[col.id] = img ? (img.currentSrc || img.src || img.getAttribute('data-src') || img.getAttribute('src') || '') : '';
        }
        return;
      }

      // AUTHOR
      if (lower.startsWith('author')) {
        const authorEl = item.querySelector(
          '[class*="author"], [class*="byline"], [class*="writer"], [rel="author"], [class*="user"]'
        );
        const authorLink = authorEl?.tagName.toLowerCase() === 'a'
          ? (authorEl as HTMLAnchorElement)
          : authorEl?.querySelector<HTMLAnchorElement>('a');

        if (lower.includes('url')) {
          row[col.id] = authorLink?.href || '';
        } else {
          row[col.id] = authorEl ? cleanText(authorEl.textContent || '') : '';
        }
        return;
      }

      // DATE
      if (lower.startsWith('date') || lower.startsWith('time')) {
        const timeEl = item.querySelector('time, [datetime], [class*="time"], [class*="date"]');
        row[col.id] = timeEl ? cleanText(timeEl.textContent || '') : '';
        return;
      }

      // DESCRIPTION
      if (lower.startsWith('description') || lower.startsWith('summary')) {
        const p = item.querySelector('p, [class*="desc"], [class*="summary"], [class*="excerpt"], [class*="intro"]');
        row[col.id] = p ? cleanText(p.textContent || '') : '';
        return;
      }

      // GENERIC URL / TEXT BY INDEX
      if (col.type === 'url' || lower.includes('url') || lower.includes('link')) {
        const links = Array.from(item.querySelectorAll<HTMLAnchorElement>('a[href]'));
        const idx = col.elementIndex !== undefined ? col.elementIndex : 0;
        const targetLink = links[idx] || links[0];
        row[col.id] = targetLink?.href || '';
        return;
      }

      // FALLBACK TEXT
      const p = item.querySelector('p, span') || item;
      row[col.id] = cleanText(p.textContent || '');
    });

    return row;
  });

  // Assign preview values from the first row
  if (rows.length > 0) {
    columns.forEach((col) => {
      col.preview = rows[0][col.id] || '';
    });
  }

  return {
    columns,
    rows,
    columnNames: columns.map((c) => c.name),
  };
}

/**
 * Generate a unique CSS selector for an element
 */
function getUniqueSelector(el: Element): string {
  if (el.id) return `#${CSS.escape(el.id)}`;
  const tag = el.tagName.toLowerCase();
  if (typeof el.className === 'string' && el.className.trim()) {
    const validClasses = el.className
      .trim()
      .split(/\s+/)
      .filter((c) => !c.startsWith('auzaar') && !c.includes(':') && !c.includes('/'))
      .slice(0, 2);
    if (validClasses.length > 0) {
      return `${tag}.${validClasses.map((c) => CSS.escape(c)).join('.')}`;
    }
  }
  return tag;
}

/**
 * Detect a repeating list, table, feed, or grid pattern from an element on the webpage
 */
export function detectRepeatingPattern(target: Element | null): DetectedPattern | null {
  if (!target || target.closest('tool-box-root, auzaar-pro-root')) return null;

  // 1. Table Detection
  const table = target.closest('table');
  if (table) {
    const rows = Array.from(table.querySelectorAll('tr')).filter((tr) => {
      return tr.querySelectorAll('td').length > 0;
    });
    if (rows.length >= 2) {
      const extracted = extractDataFromElements(rows, 'table');
      return {
        type: 'table',
        typeName: 'Table',
        count: rows.length,
        selector: `${getUniqueSelector(table)} tr`,
        elements: rows,
        columnNames: extracted.columnNames,
        columns: extracted.columns,
        sampleData: extracted.rows,
      };
    }
  }

  // 2. HTML Lists (ul, ol)
  const list = target.closest('ul, ol');
  if (list) {
    const items = Array.from(list.children).filter((c) => c.tagName.toLowerCase() === 'li');
    if (items.length >= 2) {
      const extracted = extractDataFromElements(items, 'list');
      return {
        type: 'list',
        typeName: 'List',
        count: items.length,
        selector: `${getUniqueSelector(list)} > li`,
        elements: items,
        columnNames: extracted.columnNames,
        columns: extracted.columns,
        sampleData: extracted.rows,
      };
    }
  }

  // 3. Upward ancestor traversal to find repeating cards, articles, news items, and grids
  let current: Element | null = target;
  interface Candidate {
    element: Element;
    siblings: Element[];
    score: number;
  }
  const candidates: Candidate[] = [];

  for (let depth = 0; depth < 8 && current && current !== document.body && current !== document.documentElement; depth++) {
    const parent: HTMLElement | null = current.parentElement;
    if (!parent || parent.closest('tool-box-root, auzaar-pro-root')) {
      current = current.parentElement;
      continue;
    }

    const validChildren = Array.from(parent.children).filter((c) => {
      const tag = c.tagName.toLowerCase();
      return tag !== 'script' && tag !== 'style' && tag !== 'noscript' && !c.closest('tool-box-root, auzaar-pro-root');
    });

    if (validChildren.length >= 2) {
      const currentClasses = typeof current.className === 'string'
        ? current.className.trim().split(/\s+/).filter((cls) => cls && !cls.startsWith('auzaar'))
        : [];

      let matchingSiblings: Element[] = [];

      // A. Match by shared primary class
      if (currentClasses.length > 0) {
        const primaryClass = currentClasses[0];
        const classMatched = validChildren.filter(
          (c) => c.tagName === current!.tagName && c.classList.contains(primaryClass)
        );
        if (classMatched.length >= 2) {
          matchingSiblings = classMatched;
        }
      }

      // B. Fallback to same tag name
      if (matchingSiblings.length < 2) {
        const tagMatched = validChildren.filter((c) => c.tagName === current!.tagName);
        if (tagMatched.length >= 2) {
          matchingSiblings = tagMatched;
        }
      }

      // Check if matching siblings have structured content
      if (matchingSiblings.length >= 2) {
        const hasStructuredContent = matchingSiblings.some(
          (s) =>
            s.querySelector('a, img, h1, h2, h3, h4, h5, h6, p') !== null ||
            (s.textContent?.trim().length || 0) > 10
        );

        if (hasStructuredContent) {
          const hasLinks = matchingSiblings.some((s) => s.querySelector('a') !== null);
          const hasHeadings = matchingSiblings.some((s) => s.querySelector('h1, h2, h3, h4, h5, h6') !== null);
          const hasImgs = matchingSiblings.some((s) => s.querySelector('img') !== null);
          const avgTextLen =
            matchingSiblings.reduce((acc, s) => acc + (s.textContent?.trim().length || 0), 0) /
            matchingSiblings.length;

          let score = matchingSiblings.length;
          if (hasHeadings) score += 35;
          if (hasLinks) score += 25;
          if (hasImgs) score += 20;
          if (avgTextLen > 15 && avgTextLen < 2000) score += 25;

          candidates.push({
            element: current,
            siblings: matchingSiblings,
            score,
          });
        }
      }
    }

    current = current.parentElement;
  }

  if (candidates.length > 0) {
    // Pick the best candidate with highest score
    candidates.sort((a, b) => b.score - a.score);
    const best = candidates[0];

    const type: PatternType = best.siblings.length >= 4 ? 'grid' : 'list';
    const extracted = extractDataFromElements(best.siblings, type);

    let typeName = 'Articles';
    const tag = best.element.tagName.toLowerCase();
    const cls = typeof best.element.className === 'string' ? best.element.className.toLowerCase() : '';

    if (tag === 'article' || cls.includes('story') || cls.includes('article') || cls.includes('news')) {
      typeName = 'Article Feed';
    } else if (type === 'grid' || cls.includes('card') || cls.includes('grid')) {
      typeName = 'Cards';
    } else {
      typeName = 'List';
    }

    return {
      type,
      typeName,
      count: best.siblings.length,
      selector: getUniqueSelector(best.siblings[0]),
      elements: best.siblings,
      columnNames: extracted.columnNames,
      columns: extracted.columns,
      sampleData: extracted.rows,
    };
  }

  return null;
}

/**
 * Detect a repeating list, table, feed, or grid pattern at the given viewport coordinates
 */
export function detectPatternFromPoint(x: number, y: number): DetectedPattern | null {
  const hit = document.elementFromPoint(x, y);
  return detectRepeatingPattern(hit);
}

/**
 * Export rows to CSV file download
 */
export function exportToCsv(columns: ScrapedColumn[], rows: ScrapedRow[], filename?: string): void {
  const activeCols = columns.filter((c) => c.selected !== false);
  const headerRow = activeCols.map((c) => `"${c.name.replace(/"/g, '""')}"`).join(',');
  const dataRows = rows.map((row) =>
    activeCols
      .map((col) => {
        const val = row[col.id] || '';
        return `"${val.replace(/"/g, '""')}"`;
      })
      .join(',')
  );

  const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const hostname = window.location.hostname || 'site';
  const dateStr = new Date().toISOString().slice(0, 10);
  a.download = filename || `scrape-${hostname}-${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Export rows to JSON file download
 */
export function exportToJson(columns: ScrapedColumn[], rows: ScrapedRow[], filename?: string): void {
  const activeCols = columns.filter((c) => c.selected !== false);
  const formatted = rows.map((row) => {
    const obj: Record<string, string> = {};
    activeCols.forEach((col) => {
      obj[col.name] = row[col.id] || '';
    });
    return obj;
  });

  const jsonContent = JSON.stringify(formatted, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const hostname = window.location.hostname || 'site';
  const dateStr = new Date().toISOString().slice(0, 10);
  a.download = filename || `scrape-${hostname}-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Export rows to TSV file download (for Excel / Google Sheets)
 */
export function exportToTsv(columns: ScrapedColumn[], rows: ScrapedRow[], filename?: string): void {
  const activeCols = columns.filter((c) => c.selected !== false);
  const headerRow = activeCols.map((c) => c.name.replace(/\t/g, ' ')).join('\t');
  const dataRows = rows.map((row) =>
    activeCols
      .map((col) => (row[col.id] || '').replace(/\t/g, ' '))
      .join('\t')
  );

  const tsvContent = '\uFEFF' + [headerRow, ...dataRows].join('\r\n');
  const blob = new Blob([tsvContent], { type: 'text/tab-separated-values;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const hostname = window.location.hostname || 'site';
  const dateStr = new Date().toISOString().slice(0, 10);
  a.download = filename || `scrape-${hostname}-${dateStr}.tsv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Copy data to clipboard in CSV format
 */
export async function copyToClipboard(columns: ScrapedColumn[], rows: ScrapedRow[], asJson = false): Promise<boolean> {
  try {
    const activeCols = columns.filter((c) => c.selected !== false);
    if (asJson) {
      const formatted = rows.map((row) => {
        const obj: Record<string, string> = {};
        activeCols.forEach((col) => {
          obj[col.name] = row[col.id] || '';
        });
        return obj;
      });
      await navigator.clipboard.writeText(JSON.stringify(formatted, null, 2));
      return true;
    }

    const headerLine = activeCols.map((c) => `"${c.name.replace(/"/g, '""')}"`).join(',');
    const rowLines = rows.map((row) =>
      activeCols
        .map((col) => `"${(row[col.id] || '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csvContent = [headerLine, ...rowLines].join('\n');
    await navigator.clipboard.writeText(csvContent);
    return true;
  } catch (err) {
    console.error('Failed to copy to clipboard:', err);
    return false;
  }
}

/**
 * Auto-scroll page to capture infinite scrolling items
 */
export async function autoScrollScrape(
  pattern: DetectedPattern,
  activeColumns: ScrapedColumn[],
  onProgress: (currentCount: number) => void,
  shouldStop: () => boolean
): Promise<{ columns: ScrapedColumn[]; rows: ScrapedRow[]; totalCount: number }> {
  let allElements = [...pattern.elements];
  let scrollAttempts = 0;
  const maxAttempts = 25;

  while (scrollAttempts < maxAttempts && !shouldStop()) {
    const prevScroll = window.scrollY;
    window.scrollBy({ top: 800, behavior: 'smooth' });

    // Wait for content to load
    await new Promise((resolve) => setTimeout(resolve, 600));

    if (shouldStop()) break;

    // Re-query elements matching selector
    if (pattern.selector) {
      try {
        const found = Array.from(document.querySelectorAll(pattern.selector)).filter(
          (el) => !el.closest('tool-box-root, auzaar-pro-root')
        );
        if (found.length > allElements.length) {
          allElements = found;
          onProgress(allElements.length);
        }
      } catch {
        // Fallback
      }
    }

    // Stop if reached bottom
    if (window.scrollY === prevScroll || window.innerHeight + window.scrollY >= document.body.offsetHeight - 50) {
      break;
    }

    scrollAttempts += 1;
  }

  const result = extractDataFromElements(allElements, pattern.type, activeColumns);
  return {
    columns: result.columns,
    rows: result.rows,
    totalCount: allElements.length,
  };
}
