import { CapturedTable, TableExportFormat } from './types';

/**
 * Strips script, style, and extension UI elements, and extracts trimmed clean text
 */
function cleanCellText(cell: Element): string {
  // Check if cell has form inputs
  const input = cell.querySelector('input:not([type="hidden"]), select, textarea') as
    | HTMLInputElement
    | HTMLSelectElement
    | HTMLTextAreaElement
    | null;
  if (input) {
    if (input instanceof HTMLSelectElement) {
      const selectedOption = input.options[input.selectedIndex];
      if (selectedOption) return selectedOption.text.trim();
    } else if (input.value) {
      return input.value.trim();
    }
  }

  // Clone to safely remove noise
  const clone = cell.cloneNode(true) as HTMLElement;
  clone
    .querySelectorAll('script, style, noscript, svg, button, [role="button"]')
    .forEach((el) => {
      // If button has text, keep the text, just remove icons
      if (el.tagName.toLowerCase() === 'svg') {
        el.remove();
      }
    });

  const text = clone.textContent || '';
  return text.replace(/\s+/g, ' ').trim();
}

/**
 * Generates an informative display name for a table matching Screenshot 2
 * E.g. `<table.Table-module_...` or `Table 2`
 */
function generateDisplayName(el: HTMLElement, index: number): string {
  // 1. Caption
  const caption = el.querySelector('caption')?.textContent?.trim();
  if (caption && caption.length <= 40) {
    return caption;
  }

  // 2. Aria Label
  const ariaLabel = el.getAttribute('aria-label')?.trim();
  if (ariaLabel && ariaLabel.length <= 40) {
    return ariaLabel;
  }

  // 3. Class name (like Screenshot 2: <table.Table-module_...)
  const className = (typeof el.className === 'string' ? el.className : '')
    .trim()
    .split(/\s+/)
    .filter((c) => c && !c.startsWith('auzaar') && !c.startsWith('toolbox'))[0];

  if (className) {
    const truncatedClass = className.length > 20 ? className.slice(0, 18) + '...' : className;
    return `<table.${truncatedClass}`;
  }

  // 4. ID
  if (el.id && el.id.length <= 30) {
    return `<table#${el.id}`;
  }

  // 5. Default fallback
  return `Table ${index + 1}`;
}

function escapeCss(str: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(str);
  }
  return str.replace(/[^\w-]/g, '\\$&');
}

/**
 * Generates a unique CSS selector for an element
 */
function generateUniqueSelector(el: HTMLElement, index: number): string {
  if (el.id) {
    return `#${escapeCss(el.id)}`;
  }
  const tag = el.tagName.toLowerCase();
  const classes = typeof el.className === 'string' ? el.className.trim().split(/\s+/).filter(Boolean) : [];
  if (classes.length > 0) {
    return `${tag}.${classes.map((c) => escapeCss(c)).join('.')}`;
  }
  return `table:nth-of-type(${index + 1})`;
}

/**
 * Parses an HTML table element into a structured 2D grid
 * Gracefully handles colspan and rowspan
 */
export function parseHtmlTable(tableEl: HTMLElement, index: number): CapturedTable {
  const displayName = generateDisplayName(tableEl, index);
  const selector = generateUniqueSelector(tableEl, index);

  // Collect all tr elements, respecting thead / tbody / tfoot order
  const trElements = Array.from(tableEl.querySelectorAll('tr')).filter((tr) => {
    // Exclude rows that belong to nested tables
    return tr.closest('table') === tableEl;
  });

  const matrix: (string | null)[][] = [];
  let explicitHeaders: string[] | null = null;

  // Process rows and build 2D grid matrix accounting for colspan & rowspan
  trElements.forEach((tr, rowIndex) => {
    if (!matrix[rowIndex]) {
      matrix[rowIndex] = [];
    }

    const cells = Array.from(tr.children).filter((child) => {
      const tag = child.tagName.toLowerCase();
      return (tag === 'th' || tag === 'td') && child.closest('table') === tableEl;
    }) as HTMLElement[];

    let colIndex = 0;

    cells.forEach((cell) => {
      // Find next unoccupied slot in current row
      while (matrix[rowIndex][colIndex] !== undefined && matrix[rowIndex][colIndex] !== null) {
        colIndex++;
      }

      const text = cleanCellText(cell);
      const rowspan = Math.max(1, parseInt(cell.getAttribute('rowspan') || '1', 10) || 1);
      const colspan = Math.max(1, parseInt(cell.getAttribute('colspan') || '1', 10) || 1);

      // Fill slots in matrix for colspan & rowspan
      for (let r = 0; r < rowspan; r++) {
        const targetRow = rowIndex + r;
        if (!matrix[targetRow]) {
          matrix[targetRow] = [];
        }
        for (let c = 0; c < colspan; c++) {
          const targetCol = colIndex + c;
          matrix[targetRow][targetCol] = text;
        }
      }

      colIndex += colspan;
    });
  });

  // Normalize grid rows to equal column length
  let maxCols = 0;
  matrix.forEach((row) => {
    if (row.length > maxCols) maxCols = row.length;
  });

  const normalizedGrid: string[][] = matrix.map((row) => {
    const fullRow: string[] = [];
    for (let c = 0; c < maxCols; c++) {
      fullRow.push(row[c] ?? '');
    }
    return fullRow;
  });

  // Determine headers
  const theadThs = Array.from(tableEl.querySelectorAll('thead tr th, thead tr td')).filter(
    (el) => el.closest('table') === tableEl
  );

  let headers: string[] = [];
  let dataRows: string[][] = [];

  if (theadThs.length > 0 && normalizedGrid.length > 0) {
    // Explicit <thead> found
    headers = normalizedGrid[0];
    dataRows = normalizedGrid.slice(1);
  } else if (normalizedGrid.length > 1) {
    // Check if first row is made of <th> elements
    const firstTr = trElements[0];
    const isFirstRowAllTh =
      firstTr &&
      firstTr.querySelectorAll('th').length > 0 &&
      firstTr.querySelectorAll('th').length === firstTr.children.length;

    if (isFirstRowAllTh) {
      headers = normalizedGrid[0];
      dataRows = normalizedGrid.slice(1);
    } else {
      // No explicit header: generate Column 1, Column 2... and retain first row as data
      headers = Array.from({ length: maxCols }, (_, i) => `Column ${i + 1}`);
      dataRows = normalizedGrid;
    }
  } else if (normalizedGrid.length === 1) {
    headers = Array.from({ length: maxCols }, (_, i) => `Column ${i + 1}`);
    dataRows = normalizedGrid;
  }

  // If any header is blank, assign fallback Column N
  headers = headers.map((h, i) => (h && h.trim().length > 0 ? h : `Column ${i + 1}`));

  return {
    id: `table-capture-${index}-${Date.now()}`,
    index,
    displayName,
    selector,
    rowCount: dataRows.length,
    colCount: headers.length,
    headers,
    rows: dataRows,
    className: typeof tableEl.className === 'string' ? tableEl.className : undefined,
    idAttr: tableEl.id || undefined,
  };
}

/**
 * Parses ARIA grid / role="table" elements for modern web frameworks
 */
export function parseAriaGrid(gridEl: HTMLElement, index: number): CapturedTable | null {
  const rowElements = Array.from(gridEl.querySelectorAll('[role="row"]')).filter(
    (r) => r.closest('[role="grid"], [role="table"]') === gridEl
  );

  if (rowElements.length === 0) return null;

  const grid: string[][] = [];
  let headerRow: string[] | null = null;

  rowElements.forEach((r, idx) => {
    const cells = Array.from(
      r.querySelectorAll('[role="columnheader"], [role="gridcell"], [role="cell"]')
    ).filter((c) => c.closest('[role="row"]') === r);

    const rowTexts = cells.map((c) => cleanCellText(c));
    if (rowTexts.length === 0) return;

    if (idx === 0 && r.querySelector('[role="columnheader"]')) {
      headerRow = rowTexts;
    } else {
      grid.push(rowTexts);
    }
  });

  const headerLen = headerRow ? (headerRow as string[]).length : 0;
  const gridMaxCols = grid.length > 0 ? Math.max(...grid.map((r) => r.length)) : 0;
  const maxCols = Math.max(headerLen, gridMaxCols);
  if (maxCols === 0) return null;

  const headers: string[] =
    (headerRow as string[] | null) ||
    Array.from({ length: maxCols }, (_, i) => `Column ${i + 1}`);

  return {
    id: `aria-grid-${index}-${Date.now()}`,
    index,
    displayName: generateDisplayName(gridEl, index),
    selector: generateUniqueSelector(gridEl, index),
    rowCount: grid.length,
    colCount: headers.length,
    headers,
    rows: grid,
  };
}

/**
 * Automatically discovers all eligible tables on the webpage
 */
export function detectTables(doc: Document = document): CapturedTable[] {
  const results: CapturedTable[] = [];

  // 1. Standard HTML tables
  const tables = Array.from(doc.querySelectorAll('table')).filter((t) => {
    // Exclude extension UI shadow roots or docks
    if (t.closest('auzaar-pro-root, tool-box-root, #auzaar-pro-app-root')) return false;

    // Filter out invisible or empty tables
    const rows = t.querySelectorAll('tr');
    if (rows.length === 0) return false;

    return true;
  });

  tables.forEach((t, i) => {
    try {
      const parsed = parseHtmlTable(t as HTMLElement, i);
      if (parsed.colCount > 0 && (parsed.rowCount > 0 || parsed.headers.length > 0)) {
        results.push(parsed);
      }
    } catch (err) {
      console.warn('[Auzaar Pro] Table parsing error:', err);
    }
  });

  // 2. ARIA grids / tables (if not already captured as HTML table)
  const ariaGrids = Array.from(doc.querySelectorAll('[role="grid"], [role="table"]')).filter((g) => {
    if (g.tagName.toLowerCase() === 'table') return false;
    if (g.closest('auzaar-pro-root, tool-box-root, #auzaar-pro-app-root')) return false;
    return true;
  });

  ariaGrids.forEach((g) => {
    try {
      const parsed = parseAriaGrid(g as HTMLElement, results.length);
      if (parsed && parsed.colCount > 0 && parsed.rowCount > 0) {
        results.push(parsed);
      }
    } catch {
      // Ignore
    }
  });

  return results;
}

/**
 * Formats table into RFC 4180 CSV
 */
export function tableToCsv(table: CapturedTable): string {
  const escapeCsvCell = (val: string): string => {
    if (val === null || val === undefined) return '""';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const allRows = [table.headers, ...table.rows];
  return allRows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

/**
 * Formats table into Tab-Separated Values (TSV)
 */
export function tableToTsv(table: CapturedTable): string {
  const escapeTsvCell = (val: string): string => {
    if (val === null || val === undefined) return '';
    return String(val).replace(/[\t\r\n]+/g, ' ');
  };

  const allRows = [table.headers, ...table.rows];
  return allRows.map((row) => row.map(escapeTsvCell).join('\t')).join('\n');
}

/**
 * Formats table into structured JSON
 */
export function tableToJson(table: CapturedTable): string {
  const jsonData = table.rows.map((row) => {
    const obj: Record<string, string> = {};
    table.headers.forEach((h, colIdx) => {
      const key = h || `col_${colIdx + 1}`;
      obj[key] = row[colIdx] ?? '';
    });
    return obj;
  });

  return JSON.stringify(jsonData, null, 2);
}

/**
 * Formats table into GitHub-flavored Markdown
 */
export function tableToMarkdown(table: CapturedTable): string {
  const escapeMd = (str: string) => String(str || '').replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ');

  const headers = table.headers.map((h) => escapeMd(h));
  const separator = table.headers.map(() => '---');
  const rows = table.rows.map((r) => r.map((c) => escapeMd(c)));

  const lines = [
    `| ${headers.join(' | ')} |`,
    `| ${separator.join(' | ')} |`,
    ...rows.map((r) => `| ${r.join(' | ')} |`),
  ];

  return lines.join('\n');
}

/**
 * Generates formatted text based on selected format
 */
export function formatTableData(table: CapturedTable, format: TableExportFormat): string {
  switch (format) {
    case 'csv':
      return tableToCsv(table);
    case 'tsv':
      return tableToTsv(table);
    case 'json':
      return tableToJson(table);
    case 'markdown':
      return tableToMarkdown(table);
    default:
      return tableToCsv(table);
  }
}

/**
 * Triggers file download for table in specified format
 */
export function downloadTableFile(table: CapturedTable, format: TableExportFormat): void {
  const content = formatTableData(table, format);
  const extensions: Record<TableExportFormat, string> = {
    csv: 'csv',
    tsv: 'tsv',
    json: 'json',
    markdown: 'md',
  };

  const mimeTypes: Record<TableExportFormat, string> = {
    csv: 'text/csv;charset=utf-8',
    tsv: 'text/tab-separated-values;charset=utf-8',
    json: 'application/json;charset=utf-8',
    markdown: 'text/markdown;charset=utf-8',
  };

  const ext = extensions[format] || 'csv';
  const mime = mimeTypes[format] || 'text/plain';

  // Sanitize filename
  const cleanName = (table.displayName || 'table')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  const filename = `${cleanName || 'table'}-${table.rowCount}x${table.colCount}.${ext}`;

  const blob = new Blob([content], { type: mime });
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
 * Copies table data in specified format to clipboard
 */
export async function copyTableData(table: CapturedTable, format: TableExportFormat): Promise<boolean> {
  const content = formatTableData(table, format);
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(content);
      return true;
    }
  } catch (err) {
    console.warn('[Auzaar Pro] Clipboard API write failed, falling back to execCommand:', err);
  }

  // Fallback
  try {
    const textarea = document.createElement('textarea');
    textarea.value = content;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand('copy');
    textarea.remove();
    return success;
  } catch {
    return false;
  }
}

let activeHighlightEl: HTMLElement | null = null;
let activeHighlightTimer: any = null;

/**
 * Highlights a table on the webpage with a pulsing lime green outline
 */
export function highlightTableElement(table: CapturedTable, doc: Document = document): void {
  clearTableHighlight();

  let target: HTMLElement | null = null;
  try {
    if (table.selector) {
      target = doc.querySelector(table.selector) as HTMLElement | null;
    }
  } catch {
    // Fallback query
  }

  if (!target) {
    const allTables = doc.querySelectorAll('table, [role="grid"], [role="table"]');
    target = (allTables[table.index] as HTMLElement) || null;
  }

  if (!target) return;

  // Scroll into view
  target.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // Create pulsing highlight overlay
  const overlay = doc.createElement('div');
  overlay.id = 'auzaar-pro-table-highlight-overlay';
  const rect = target.getBoundingClientRect();

  overlay.style.position = 'absolute';
  overlay.style.top = `${rect.top + window.scrollY - 3}px`;
  overlay.style.left = `${rect.left + window.scrollX - 3}px`;
  overlay.style.width = `${rect.width + 6}px`;
  overlay.style.height = `${rect.height + 6}px`;
  overlay.style.border = '2.5px solid #84cc16';
  overlay.style.borderRadius = '6px';
  overlay.style.boxShadow = '0 0 0 4px rgba(132, 204, 22, 0.35), 0 0 25px rgba(132, 204, 22, 0.25)';
  overlay.style.pointerEvents = 'none';
  overlay.style.zIndex = '2147483646';
  overlay.style.transition = 'all 0.2s ease-out';
  overlay.style.animation = 'auzaar-pulse-lime 1.5s infinite';

  // Badge tag showing table dimensions
  const badge = doc.createElement('div');
  badge.textContent = `${table.displayName} (${table.rowCount} × ${table.colCount})`;
  badge.style.position = 'absolute';
  badge.style.top = '-26px';
  badge.style.left = '0';
  badge.style.background = '#84cc16';
  badge.style.color = '#000000';
  badge.style.fontSize = '11px';
  badge.style.fontWeight = '600';
  badge.style.padding = '2px 8px';
  badge.style.borderRadius = '4px';
  badge.style.fontFamily = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  badge.style.whiteSpace = 'nowrap';
  badge.style.boxShadow = '0 2px 6px rgba(0,0,0,0.3)';

  overlay.appendChild(badge);
  doc.body.appendChild(overlay);
  activeHighlightEl = overlay;

  activeHighlightTimer = setTimeout(() => {
    clearTableHighlight();
  }, 3500);
}

/**
 * Removes active table highlight overlay
 */
export function clearTableHighlight(): void {
  if (activeHighlightTimer) {
    clearTimeout(activeHighlightTimer);
    activeHighlightTimer = null;
  }
  if (activeHighlightEl) {
    activeHighlightEl.remove();
    activeHighlightEl = null;
  }
  const existing = document.getElementById('auzaar-pro-table-highlight-overlay');
  if (existing) {
    existing.remove();
  }
}
