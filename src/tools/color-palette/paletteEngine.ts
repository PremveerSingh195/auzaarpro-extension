import { ExtractedColor, ColorUsageType, PaletteScanResult } from './types';

interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

/**
 * Scans the entire active document and extracts every distinct color used,
 * along with its usage types (Text, Background, Border, Outline, Fill, Stroke)
 * and references to the DOM elements.
 */
export function scanPageColorPalette(): PaletteScanResult {
  const colorMap = new Map<
    string,
    {
      rgba: RGBA;
      hex: string;
      rgb: string;
      hsl: string;
      alpha: number;
      count: number;
      types: Set<ColorUsageType>;
      typeCounts: Record<ColorUsageType, number>;
      elements: Set<Element>;
      isDark: boolean;
    }
  >();

  const typeCounts: Record<ColorUsageType | 'All', number> = {
    All: 0,
    Text: 0,
    Background: 0,
    Border: 0,
    Outline: 0,
    Fill: 0,
    Stroke: 0,
  };

  // 1. Gather all document elements, strictly excluding Auzaar Pro internals
  const allElements = document.querySelectorAll('*');

  for (let i = 0; i < allElements.length; i++) {
    const el = allElements[i];

    // Ignore Auzaar Pro root and its children
    if (el.closest('tool-box-root, auzaar-pro-root')) continue;

    // Ignore non-visual metadata tags
    const tagName = el.tagName.toLowerCase();
    if (
      tagName === 'script' ||
      tagName === 'style' ||
      tagName === 'link' ||
      tagName === 'meta' ||
      tagName === 'noscript' ||
      tagName === 'template' ||
      tagName === 'br' ||
      tagName === 'wbr'
    ) {
      continue;
    }

    try {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;

      // A. Text Color
      // Only count text color if element has direct text nodes or is an input/button
      const hasText = hasRenderedText(el);
      if (hasText) {
        addColor(style.color, 'Text', el);
      }

      // B. Background Color
      if (style.backgroundColor) {
        addColor(style.backgroundColor, 'Background', el);
      }

      // C. Border Colors
      if (style.borderTopStyle !== 'none' && parseFloat(style.borderTopWidth) > 0) {
        addColor(style.borderTopColor, 'Border', el);
      }
      if (
        style.borderRightStyle !== 'none' &&
        parseFloat(style.borderRightWidth) > 0 &&
        style.borderRightColor !== style.borderTopColor
      ) {
        addColor(style.borderRightColor, 'Border', el);
      }
      if (
        style.borderBottomStyle !== 'none' &&
        parseFloat(style.borderBottomWidth) > 0 &&
        style.borderBottomColor !== style.borderTopColor
      ) {
        addColor(style.borderBottomColor, 'Border', el);
      }
      if (
        style.borderLeftStyle !== 'none' &&
        parseFloat(style.borderLeftWidth) > 0 &&
        style.borderLeftColor !== style.borderTopColor
      ) {
        addColor(style.borderLeftColor, 'Border', el);
      }

      // D. Outline Color
      if (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0) {
        addColor(style.outlineColor, 'Outline', el);
      }

      // E. SVG Fill & Stroke
      if (el instanceof SVGElement) {
        if (style.fill && style.fill !== 'none') {
          addColor(style.fill, 'Fill', el);
        }
        if (style.stroke && style.stroke !== 'none') {
          addColor(style.stroke, 'Stroke', el);
        }
      }
    } catch {
      // Ignore security errors or detached nodes
    }
  }

  function addColor(colorStr: string, type: ColorUsageType, el: Element) {
    if (!colorStr || colorStr === 'transparent' || colorStr === 'inherit' || colorStr === 'currentColor') {
      return;
    }

    const rgba = parseRgba(colorStr);
    if (!rgba || rgba.a === 0) return; // Ignore fully transparent

    const hex = rgbaToHex(rgba);
    const key = hex;

    let entry = colorMap.get(key);
    if (!entry) {
      const rgb = rgba.a < 1 ? `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${rgba.a})` : `rgb(${rgba.r}, ${rgba.g}, ${rgba.b})`;
      const hsl = rgbaToHsl(rgba);
      const isDark = isColorDark(rgba);

      entry = {
        rgba,
        hex,
        rgb,
        hsl,
        alpha: rgba.a,
        count: 0,
        types: new Set<ColorUsageType>(),
        typeCounts: {
          Text: 0,
          Background: 0,
          Border: 0,
          Outline: 0,
          Fill: 0,
          Stroke: 0,
        },
        elements: new Set<Element>(),
        isDark,
      };
      colorMap.set(key, entry);
    }

    entry.count++;
    entry.types.add(type);
    entry.typeCounts[type]++;
    entry.elements.add(el);
  }

  // Convert to sorted array
  const colors: ExtractedColor[] = Array.from(colorMap.values())
    .map((e) => {
      // Order types predictably
      const order: ColorUsageType[] = ['Text', 'Background', 'Border', 'Outline', 'Fill', 'Stroke'];
      const sortedTypes = order.filter((t) => e.types.has(t));

      // Accumulate type counts
      sortedTypes.forEach((t) => {
        typeCounts[t]++;
      });

      return {
        hex: e.hex,
        rgb: e.rgb,
        hsl: e.hsl,
        alpha: e.alpha,
        count: e.count,
        types: sortedTypes,
        typeCounts: e.typeCounts,
        elements: Array.from(e.elements),
        isDark: e.isDark,
      };
    })
    .sort((a, b) => b.count - a.count);

  typeCounts.All = colors.length;

  return {
    totalColors: colors.length,
    totalOccurrences: colors.reduce((acc, c) => acc + c.count, 0),
    colors,
    typeCounts,
    timestamp: Date.now(),
  };
}

/**
 * Checks if an element contains visible non-empty text
 */
function hasRenderedText(el: Element): boolean {
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'BUTTON') {
    return true;
  }
  for (let i = 0; i < el.childNodes.length; i++) {
    const node = el.childNodes[i];
    if (node.nodeType === Node.TEXT_NODE && node.textContent && node.textContent.trim().length > 0) {
      return true;
    }
  }
  return false;
}

/**
 * Parses color strings into RGBA values
 */
function parseRgba(str: string): RGBA | null {
  const clean = str.trim().toLowerCase();

  // Handle rgb(r, g, b) or rgba(r, g, b, a)
  const rgbMatch = clean.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (rgbMatch) {
    return {
      r: parseInt(rgbMatch[1], 10),
      g: parseInt(rgbMatch[2], 10),
      b: parseInt(rgbMatch[3], 10),
      a: rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1,
    };
  }

  // Handle space-separated rgb(r g b / a)
  const modernRgbMatch = clean.match(/^rgba?\(\s*(\d+)\s+(\d+)\s+(\d+)(?:\s*\/\s*([\d.%]+))?\s*\)$/);
  if (modernRgbMatch) {
    let alpha = 1;
    if (modernRgbMatch[4]) {
      alpha = modernRgbMatch[4].endsWith('%')
        ? parseFloat(modernRgbMatch[4]) / 100
        : parseFloat(modernRgbMatch[4]);
    }
    return {
      r: parseInt(modernRgbMatch[1], 10),
      g: parseInt(modernRgbMatch[2], 10),
      b: parseInt(modernRgbMatch[3], 10),
      a: alpha,
    };
  }

  // Handle hex string #rgb, #rgba, #rrggbb, #rrggbbaa
  if (clean.startsWith('#')) {
    const hex = clean.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      const r = parseInt(hex[0] + hex[0], 16);
      const g = parseInt(hex[1] + hex[1], 16);
      const b = parseInt(hex[2] + hex[2], 16);
      const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
      return { r, g, b, a };
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      return { r, g, b, a };
    }
  }

  return null;
}

function rgbaToHex(rgba: RGBA): string {
  const r = rgba.r.toString(16).padStart(2, '0').toUpperCase();
  const g = rgba.g.toString(16).padStart(2, '0').toUpperCase();
  const b = rgba.b.toString(16).padStart(2, '0').toUpperCase();

  if (rgba.a < 1) {
    const a = Math.round(rgba.a * 255).toString(16).padStart(2, '0').toUpperCase();
    return `#${r}${g}${b}${a}`;
  }
  return `#${r}${g}${b}`;
}

function rgbaToHsl(rgba: RGBA): string {
  const r = rgba.r / 255;
  const g = rgba.g / 255;
  const b = rgba.b / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  const hDeg = Math.round(h * 360);
  const sPct = Math.round(s * 100);
  const lPct = Math.round(l * 100);

  if (rgba.a < 1) {
    return `hsla(${hDeg}, ${sPct}%, ${lPct}%, ${rgba.a})`;
  }
  return `hsl(${hDeg}, ${sPct}%, ${lPct}%)`;
}

function isColorDark(rgba: RGBA): boolean {
  // Relative luminance formula
  const yiq = (rgba.r * 299 + rgba.g * 587 + rgba.b * 114) / 1000;
  return yiq < 140;
}

/**
 * Generates exportable CSS variables snippet
 */
export function generateCssVariables(colors: ExtractedColor[]): string {
  const lines = [':root {'];
  colors.forEach((c, idx) => {
    lines.push(`  --color-${idx + 1}: ${c.hex}; /* ${c.types.join(', ')} (${c.count}x) */`);
  });
  lines.push('}');
  return lines.join('\n');
}

/**
 * Generates exportable JSON palette snippet
 */
export function generateJsonPalette(colors: ExtractedColor[]): string {
  const palette = colors.map((c) => ({
    hex: c.hex,
    rgb: c.rgb,
    hsl: c.hsl,
    alpha: c.alpha,
    occurrences: c.count,
    types: c.types,
  }));
  return JSON.stringify(palette, null, 2);
}
