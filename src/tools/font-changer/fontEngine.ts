import { ApplyTarget } from './types';

const STYLE_TAG_ID = 'auzaar-font-changer-style';

/**
 * Load Google Font link in document head if not already loaded
 */
export function loadGoogleFont(fontName: string, isLocal?: boolean): void {
  if (isLocal) return;

  const safeId = `auzaar-font-${fontName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
  if (document.getElementById(safeId)) return;

  const link = document.createElement('link');
  link.id = safeId;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
    fontName
  )}:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap`;
  document.head.appendChild(link);
}

/**
 * Maps an ApplyTarget to its CSS selector
 */
export function getTargetSelector(target: ApplyTarget, customSelector?: string): string {
  switch (target) {
    case 'full-page':
      return 'body, html, body *:not(tool-box-root *):not(auzaar-pro-root *)';
    case 'headings':
      return 'h1, h2, h3, h4, h5, h6, [class*="heading"], [class*="title"]';
    case 'paragraphs':
      return 'p, li, blockquote, dd, dt, article p';
    case 'buttons':
      return 'button, [role="button"], input[type="button"], input[type="submit"], .btn';
    case 'links':
      return 'a:not(tool-box-root a):not(auzaar-pro-root a)';
    case 'code':
      return 'pre, code, kbd, samp';
    case 'custom-element':
      return customSelector && customSelector.trim()
        ? customSelector.trim()
        : 'body';
    default:
      return 'body';
  }
}

/**
 * Apply live font-family override directly to the page
 */
export function applyFontOverride({
  fontName,
  fallback,
  target,
  customSelector,
  isEnabled,
}: {
  fontName: string;
  fallback: string;
  target: ApplyTarget;
  customSelector?: string;
  isEnabled: boolean;
}): void {
  let styleEl = document.getElementById(STYLE_TAG_ID) as HTMLStyleElement | null;

  if (!isEnabled) {
    if (styleEl) {
      styleEl.textContent = '';
    }
    return;
  }

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_TAG_ID;
    document.head.appendChild(styleEl);
  }

  const selector = getTargetSelector(target, customSelector);
  styleEl.textContent = `
    ${selector} {
      font-family: '${fontName}', ${fallback} !important;
    }
  `;
}

/**
 * Reset all injected font overrides
 */
export function resetFontOverrides(): void {
  const styleEl = document.getElementById(STYLE_TAG_ID);
  if (styleEl) {
    styleEl.remove();
  }
}

/**
 * Generate copyable CSS snippet for developer export
 */
export function generateCopyableCss({
  fontName,
  fallback,
  target,
  customSelector,
  isLocal,
}: {
  fontName: string;
  fallback: string;
  target: ApplyTarget;
  customSelector?: string;
  isLocal?: boolean;
}): string {
  const selector = getTargetSelector(target, customSelector);
  const formattedFont = `'${fontName}', ${fallback}`;

  if (isLocal) {
    return `${selector} {\n  font-family: ${formattedFont};\n}`;
  }

  const importUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
    fontName
  )}:wght@400;600;700&display=swap`;

  return `@import url('${importUrl}');\n\n${selector} {\n  font-family: ${formattedFont};\n}`;
}
