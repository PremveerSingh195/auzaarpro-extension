import { JSDOM } from 'jsdom';
import assert from 'assert';
import {
  parseHtmlTable,
  detectTables,
  tableToCsv,
  tableToTsv,
  tableToJson,
  tableToMarkdown,
  formatTableData,
} from './src/tools/table-capture/tableCaptureEngine.ts';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';

console.log('🧪 Starting Table Capture Tool Unit Tests...\n');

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

runTest('Registry', 'table-capture is registered in TOOLBOX_TOOLS list with proper metadata', () => {
  const tool = TOOLBOX_TOOLS.find((t) => t.id === 'table-capture');
  assert.ok(tool, 'table-capture tool should exist in TOOLBOX_TOOLS registry');
  assert.strictEqual(tool.name, 'Table Capture');
  assert.strictEqual(tool.category, 'Inspect');
  assert.strictEqual(tool.shortcut, '⌥⇧T');
  assert.strictEqual(tool.accentColor, '#84cc16');
  assert.strictEqual(tool.description, 'Every <table> · CSV · TSV · JSON · Markdown');
});

// ========================================================
// 2. Table Detection & Parsing
// ========================================================
console.log('--- 2. Table Detection & Parsing ---');

runTest('Detection', 'detects standard HTML tables and extracts headers and data', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html>
      <body>
        <table class="Table-module_container__3x9a">
          <thead>
            <tr>
              <th>ID</th>
              <th>Product</th>
              <th>Price</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td>
              <td>Laptop</td>
              <td>$999</td>
            </tr>
            <tr>
              <td>2</td>
              <td>Mouse</td>
              <td>$29</td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  `);

  const doc = dom.window.document;
  const tables = detectTables(doc);

  assert.strictEqual(tables.length, 1);
  const table = tables[0];
  assert.ok(table.displayName.includes('Table-module_'), 'Display name should use class prefix');
  assert.strictEqual(table.rowCount, 2);
  assert.strictEqual(table.colCount, 3);
  assert.deepStrictEqual(table.headers, ['ID', 'Product', 'Price']);
  assert.deepStrictEqual(table.rows, [
    ['1', 'Laptop', '$999'],
    ['2', 'Mouse', '$29'],
  ]);
});

runTest('Detection', 'uses caption or aria-label when available', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html>
      <body>
        <table>
          <caption>Quarterly Financial Report</caption>
          <tr>
            <th>Q1</th><th>Q2</th>
          </tr>
          <tr>
            <td>$100k</td><td>$150k</td>
          </tr>
        </table>
      </body>
    </html>
  `);

  const doc = dom.window.document;
  const tables = detectTables(doc);
  assert.strictEqual(tables.length, 1);
  assert.strictEqual(tables[0].displayName, 'Quarterly Financial Report');
});

runTest('Colspan & Rowspan', 'correctly maps merged cells across rows and columns', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html>
      <body>
        <table>
          <thead>
            <tr>
              <th colspan="2">Merged Header</th>
              <th>Normal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td rowspan="2">Span Row</td>
              <td>Cell B1</td>
              <td>Cell C1</td>
            </tr>
            <tr>
              <td>Cell B2</td>
              <td>Cell C2</td>
            </tr>
          </tbody>
        </table>
      </body>
    </html>
  `);

  const doc = dom.window.document;
  const tables = detectTables(doc);
  assert.strictEqual(tables.length, 1);
  const table = tables[0];

  assert.strictEqual(table.colCount, 3);
  assert.strictEqual(table.rowCount, 2);
  assert.strictEqual(table.headers[0], 'Merged Header');
  assert.strictEqual(table.headers[1], 'Merged Header');
  assert.strictEqual(table.headers[2], 'Normal');

  // Verify rowspan placed "Span Row" in row 2 as well
  assert.strictEqual(table.rows[0][0], 'Span Row');
  assert.strictEqual(table.rows[1][0], 'Span Row');
  assert.strictEqual(table.rows[1][1], 'Cell B2');
  assert.strictEqual(table.rows[1][2], 'Cell C2');
});

runTest('ARIA Grids', 'detects and parses custom role="grid" tables', () => {
  const dom = new JSDOM(`
    <!DOCTYPE html>
    <html>
      <body>
        <div role="grid">
          <div role="row">
            <span role="columnheader">User</span>
            <span role="columnheader">Role</span>
          </div>
          <div role="row">
            <span role="gridcell">Alice</span>
            <span role="gridcell">Admin</span>
          </div>
        </div>
      </body>
    </html>
  `);

  const doc = dom.window.document;
  const tables = detectTables(doc);
  assert.strictEqual(tables.length, 1);
  assert.deepStrictEqual(tables[0].headers, ['User', 'Role']);
  assert.deepStrictEqual(tables[0].rows, [['Alice', 'Admin']]);
});

// ========================================================
// 3. Export Formats (CSV, TSV, JSON, Markdown)
// ========================================================
console.log('--- 3. Export Formats ---');

const sampleTable = {
  id: 'test-1',
  index: 0,
  displayName: 'Sample Table',
  selector: 'table',
  rowCount: 2,
  colCount: 3,
  headers: ['Item', 'Description', 'Price'],
  rows: [
    ['Widget "A"', 'Red, large & fast', '$10.00'],
    ['Widget B', 'Line 1\nLine 2', '$20.00'],
  ],
};

runTest('CSV', 'escapes commas, quotes and newlines according to RFC 4180', () => {
  const csv = tableToCsv(sampleTable);
  assert.ok(csv.includes('Item,Description,Price'));
  // Quote escaping: Widget "A" -> "Widget ""A"""
  assert.ok(csv.includes('"Widget ""A"""'));
  // Comma escaping: Red, large & fast -> "Red, large & fast"
  assert.ok(csv.includes('"Red, large & fast"'));
  // Newline escaping
  assert.ok(csv.includes('"Line 1\nLine 2"'));
});

runTest('TSV', 'formats cells with tab delimiters and strips raw newlines', () => {
  const tsv = tableToTsv(sampleTable);
  assert.ok(tsv.includes('Item\tDescription\tPrice'));
  assert.ok(tsv.includes('Widget "A"\tRed, large & fast\t$10.00'));
});

runTest('JSON', 'produces structured JSON array of objects keyed by header', () => {
  const jsonStr = tableToJson(sampleTable);
  const parsed = JSON.parse(jsonStr);
  assert.strictEqual(parsed.length, 2);
  assert.strictEqual(parsed[0].Item, 'Widget "A"');
  assert.strictEqual(parsed[0].Price, '$10.00');
  assert.strictEqual(parsed[1].Description, 'Line 1\nLine 2');
});

runTest('Markdown', 'formats clean GitHub-flavored markdown table with headers and separators', () => {
  const md = tableToMarkdown(sampleTable);
  assert.ok(md.includes('| Item | Description | Price |'));
  assert.ok(md.includes('| --- | --- | --- |'));
  assert.ok(md.includes('| Widget "A" | Red, large & fast | $10.00 |'));
});

// ========================================================
// 4. Empty State
// ========================================================
console.log('--- 4. Empty State Handling ---');

runTest('Empty State', 'returns empty array when no tables exist on webpage', () => {
  const dom = new JSDOM(`<!DOCTYPE html><html><body><div>Just normal paragraphs</div></body></html>`);
  const tables = detectTables(dom.window.document);
  assert.strictEqual(tables.length, 0);
});

console.log(`\n🎉 All ${passedTests}/${totalTests} Table Capture tests passed successfully!\n`);
