import { FontUsage, FontsScanResult } from './types';

/**
 * Scans the entire active page DOM, extracts all rendered fonts,
 * their unique sizes, weights, element counts, and element references.
 */
export function scanPageFonts(): FontsScanResult {
  const fontMap = new Map<
    string,
    {
      cleanFamily: string;
      fullFamily: string;
      elements: Set<Element>;
      sizes: Set<number>;
      weights: Set<number>;
      lineHeights: Set<string>;
      isWebFont: boolean;
    }
  >();

  // Detect imported web fonts from stylesheets
  const detectedWebFonts = new Set<string>();
  try {
    for (let i = 0; i < document.styleSheets.length; i++) {
      const sheet = document.styleSheets[i];
      try {
        const rules = sheet.cssRules || sheet.rules;
        if (!rules) continue;
        for (let j = 0; j < rules.length; j++) {
          const rule = rules[j];
          if (rule instanceof CSSFontFaceRule) {
            const family = rule.style.fontFamily?.replace(/['"]/g, '').trim().toLowerCase();
            if (family) detectedWebFonts.add(family);
          }
        }
      } catch {
        // Cross-origin stylesheet
      }
    }
  } catch {}

  const allElements = document.querySelectorAll('*');
  let totalTextElements = 0;

  for (let i = 0; i < allElements.length; i++) {
    const el = allElements[i];

    // Exclude Auzaar Pro's internal UI elements
    if (el.closest('tool-box-root, auzaar-pro-root')) continue;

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

    if (!hasVisibleText(el)) continue;

    try {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;

      const rawFamily = style.fontFamily || 'system-ui';
      const cleanName = extractCleanFamilyName(rawFamily);
      const key = cleanName.toLowerCase();

      let entry = fontMap.get(key);
      if (!entry) {
        entry = {
          cleanFamily: cleanName,
          fullFamily: rawFamily,
          elements: new Set<Element>(),
          sizes: new Set<number>(),
          weights: new Set<number>(),
          lineHeights: new Set<string>(),
          isWebFont: detectedWebFonts.has(key),
        };
        fontMap.set(key, entry);
      }

      totalTextElements++;
      entry.elements.add(el);

      // Parse font size
      const sizePx = Math.round(parseFloat(style.fontSize) || 16);
      if (sizePx > 0) entry.sizes.add(sizePx);

      // Parse font weight
      const weightNum = parseFontWeight(style.fontWeight);
      if (weightNum > 0) entry.weights.add(weightNum);

      // Parse line height
      if (style.lineHeight && style.lineHeight !== 'normal') {
        entry.lineHeights.add(style.lineHeight);
      }
    } catch {}
  }

  // Convert to sorted FontUsage array
  const fonts: FontUsage[] = Array.from(fontMap.values())
    .map((item) => ({
      family: item.fullFamily,
      cleanFamily: item.cleanFamily,
      elementCount: item.elements.size,
      elements: Array.from(item.elements),
      sizes: Array.from(item.sizes).sort((a, b) => a - b),
      weights: Array.from(item.weights).sort((a, b) => a - b),
      lineHeights: Array.from(item.lineHeights),
      isWebFont: item.isWebFont,
    }))
    .sort((a, b) => b.elementCount - a.elementCount);

  return {
    totalFonts: fonts.length,
    totalTextElements,
    fonts,
    timestamp: Date.now(),
  };
}

/**
 * Checks if an element has rendered text or text input
 */
function hasVisibleText(el: Element): boolean {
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
 * Cleans raw font-family string and gets primary family name
 */
export function extractCleanFamilyName(familyStr: string): string {
  if (!familyStr) return 'system-ui';
  const first = familyStr.split(',')[0].trim();
  return first.replace(/^["']|["']$/g, '').trim() || 'system-ui';
}

function parseFontWeight(weight: string): number {
  if (!weight) return 400;
  if (weight === 'normal') return 400;
  if (weight === 'bold') return 700;
  if (weight === 'bolder') return 800;
  if (weight === 'lighter') return 300;
  const num = parseInt(weight, 10);
  return isNaN(num) ? 400 : num;
}
