import { IndentType, JsonParseError, JsonStats } from './types';

export const SAMPLE_JSON = `{
  "app": "Auzaar Pro",
  "version": "1.0.0",
  "active": true,
  "settings": {
    "theme": "dark",
    "notifications": true,
    "syncIntervalMs": 5000,
    "editor": {
      "tabSize": 2,
      "wordWrap": true,
      "formatOnPaste": true
    }
  },
  "tools": [
    { "id": "json-formatter", "name": "JSON Formatter", "enabled": true },
    { "id": "picture-in-picture", "name": "Picture-in-Picture", "enabled": true },
    { "id": "qr-code", "name": "QR Code", "enabled": true },
    { "id": "world-clock", "name": "World Clock", "enabled": true },
    { "id": "color-picker", "name": "Color Picker", "enabled": true }
  ],
  "stats": {
    "totalUsers": 24890,
    "dailyActive": 8450,
    "rating": 4.95,
    "lastRelease": null
  }
}`;

/**
 * Recursively sort object keys alphabetically
 */
export function deepSortKeys(obj: any): any {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(deepSortKeys);
  }

  const sorted: Record<string, any> = {};
  const keys = Object.keys(obj).sort((a, b) => a.localeCompare(b));
  for (const key of keys) {
    sorted[key] = deepSortKeys(obj[key]);
  }
  return sorted;
}

/**
 * Extract line and column from JSON.parse error message or position
 */
export function extractParseError(raw: string, err: any): JsonParseError {
  const msg = err?.message || 'Invalid JSON syntax';

  // Check for position in error message (e.g. "at position 42" or "in JSON at line 2 column 5")
  const lineColMatch = msg.match(/line (\d+) column (\d+)/i);
  if (lineColMatch) {
    return {
      message: msg,
      line: parseInt(lineColMatch[1], 10),
      column: parseInt(lineColMatch[2], 10),
    };
  }

  const posMatch = msg.match(/position (\d+)/i);
  if (posMatch) {
    const pos = parseInt(posMatch[1], 10);
    const lines = raw.slice(0, pos).split('\n');
    return {
      message: msg,
      line: lines.length,
      column: lines[lines.length - 1].length + 1,
    };
  }

  return { message: msg };
}

/**
 * Format raw JSON string with specified indentation and key sorting
 */
export function formatJsonString(
  raw: string,
  indent: IndentType,
  sortKeys: boolean
): {
  formatted: string;
  parsed: any;
  error: JsonParseError | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { formatted: '', parsed: null, error: null };
  }

  try {
    let parsed = JSON.parse(trimmed);
    if (sortKeys) {
      parsed = deepSortKeys(parsed);
    }
    const space = indent === 'minify' ? 0 : indent === '4sp' ? 4 : 2;
    const formatted = JSON.stringify(parsed, null, space);
    return { formatted, parsed, error: null };
  } catch (err: any) {
    return {
      formatted: raw,
      parsed: null,
      error: extractParseError(raw, err),
    };
  }
}

/**
 * Auto-fix common syntax errors (single quotes, trailing commas, unquoted keys, JS comments)
 */
export function fixCommonJsonErrors(raw: string): string {
  let cleaned = raw;

  // 1. Remove single-line comments (// ...) and multi-line comments (/* ... */)
  cleaned = cleaned.replace(/\/\*[\s\S]*?\*\/|([^:]|^)\/\/.*$/gm, '$1');

  // 2. Remove trailing commas before } and ]
  cleaned = cleaned.replace(/,(\s*[}\]])/g, '$1');

  // 3. Fix unquoted keys e.g. { foo: "bar" } -> { "foo": "bar" }
  cleaned = cleaned.replace(/([{,]\s*)([a-zA-Z0-9_$-]+)\s*:/g, '$1"$2":');

  // 4. Convert single-quoted string values to double quotes
  // Matches 'something' where not escaped
  cleaned = cleaned.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, (match, group) => {
    return `"${group.replace(/"/g, '\\"')}"`;
  });

  return cleaned;
}

/**
 * Calculate statistics for JSON document
 */
export function calculateJsonStats(raw: string, parsed: any): JsonStats {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      valid: false,
      keysCount: 0,
      linesCount: 0,
      charsCount: 0,
      bytesCount: 0,
      depth: 0,
    };
  }

  const linesCount = raw.split('\n').length;
  const charsCount = raw.length;
  const bytesCount = new TextEncoder().encode(raw).length;

  if (parsed === null || parsed === undefined) {
    return {
      valid: false,
      keysCount: 0,
      linesCount,
      charsCount,
      bytesCount,
      depth: 0,
    };
  }

  let keysCount = 0;
  let maxDepth = 0;

  function traverse(item: any, depth: number) {
    if (depth > maxDepth) maxDepth = depth;
    if (item !== null && typeof item === 'object') {
      if (Array.isArray(item)) {
        for (const el of item) {
          traverse(el, depth + 1);
        }
      } else {
        const keys = Object.keys(item);
        keysCount += keys.length;
        for (const k of keys) {
          traverse(item[k], depth + 1);
        }
      }
    }
  }

  traverse(parsed, 1);

  return {
    valid: true,
    keysCount,
    linesCount,
    charsCount,
    bytesCount,
    depth: maxDepth,
  };
}

/**
 * Format bytes nicely (e.g. 1.2 KB)
 */
export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
