import {
  OutlineConfig,
  OutlineTarget,
  OutlineTargetOption,
  PageOutlineHeading,
  PageOutlineLandmark,
  PageStructureReport,
} from './types';

export const OUTLINE_STYLE_ID = 'auzaar-page-outliner-style';
export const FLASH_HIGHLIGHT_ID = 'auzaar-flash-highlight-overlay';

export const TARGET_OPTIONS: OutlineTargetOption[] = [
  {
    id: 'all',
    label: 'All elements',
    subtext: '*',
    selector:
      '*:not(auzaar-pro-root):not(auzaar-pro-root *):not(tool-box-root):not(tool-box-root *):not(html):not(body):not(head):not(script):not(style):not(meta):not(link)',
  },
  {
    id: 'headings',
    label: 'Headings',
    subtext: 'h1, h2, h3, h4, h5, h6',
    selector: 'h1, h2, h3, h4, h5, h6',
  },
  {
    id: 'paragraphs',
    label: 'Paragraphs',
    subtext: 'p',
    selector: 'p',
  },
  {
    id: 'blocks',
    label: 'Block elements',
    subtext: 'div, section, article, header, footer, main...',
    selector: 'div, section, article, header, footer, main, aside, nav',
  },
  {
    id: 'text',
    label: 'Text elements',
    subtext: 'p, h1–h6, span, a, li',
    selector: 'p, h1, h2, h3, h4, h5, h6, span, a, li, em, strong, b, i, blockquote',
  },
  {
    id: 'media',
    label: 'Media',
    subtext: 'img, svg, video, picture, figure',
    selector: 'img, svg, video, picture, figure, canvas, audio, iframe',
  },
  {
    id: 'forms',
    label: 'Forms',
    subtext: 'input, textarea, select, button, label, form',
    selector: 'input, textarea, select, button, label, form, fieldset',
  },
  {
    id: 'tables',
    label: 'Tables',
    subtext: 'table, thead, tbody, tr, th, td',
    selector: 'table, thead, tbody, tr, th, td, caption',
  },
];

export const PRESET_COLORS = [
  '#ef4444', // Red
  '#f97316', // Orange
  '#22c55e', // Green
  '#3b82f6', // Blue
  '#a855f7', // Purple
];

/**
 * Converts a hex or rgb color and opacity percentage into an rgba() string
 */
export function colorToRgba(hexOrRgb: string, opacityPercent: number): string {
  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));

  let r = 239;
  let g = 68;
  let b = 68;

  if (hexOrRgb.startsWith('#')) {
    let clean = hexOrRgb.slice(1);
    if (clean.length === 3) {
      clean = clean
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (clean.length === 6) {
      r = parseInt(clean.slice(0, 2), 16) || 0;
      g = parseInt(clean.slice(2, 4), 16) || 0;
      b = parseInt(clean.slice(4, 6), 16) || 0;
    }
  } else if (hexOrRgb.startsWith('rgb')) {
    const match = hexOrRgb.match(/\d+/g);
    if (match && match.length >= 3) {
      r = parseInt(match[0], 10);
      g = parseInt(match[1], 10);
      b = parseInt(match[2], 10);
    }
  }

  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

/**
 * Resolves the CSS selector for a given OutlineConfig
 */
export function resolveSelector(config: OutlineConfig): string {
  if (config.target === 'custom' && config.customSelector.trim()) {
    return config.customSelector.trim();
  }
  const option = TARGET_OPTIONS.find((t) => t.id === config.target);
  return option ? option.selector : TARGET_OPTIONS[0].selector;
}

/**
 * Generates the clean CSS rule text for copy or injection
 */
export function generateOutlineCss(config: OutlineConfig): string {
  const selector = resolveSelector(config);
  const rgba = colorToRgba(config.color, config.opacity);
  const width = Math.max(1, config.width);

  return `${selector} {\n  outline: ${width}px solid ${rgba} !important;\n  outline-offset: -1px !important;\n}`;
}

/**
 * Injects or updates active CSS outline styles on the current webpage
 */
export function applyOutlines(config: OutlineConfig): void {
  if (!config.isActive) {
    clearOutlines();
    return;
  }

  const css = generateOutlineCss(config);
  let styleEl = document.getElementById(OUTLINE_STYLE_ID) as HTMLStyleElement | null;

  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = OUTLINE_STYLE_ID;
    (document.head || document.documentElement).appendChild(styleEl);
  }

  styleEl.textContent = css;
}

/**
 * Removes injected outline styles from the current webpage
 */
export function clearOutlines(): void {
  const styleEl = document.getElementById(OUTLINE_STYLE_ID);
  if (styleEl) {
    styleEl.remove();
  }
}

/**
 * Checks if an element is part of the Auzaar Pro extension UI
 */
export function isExtensionElement(el: Element | null): boolean {
  if (!el) return true;
  if (
    el.closest(
      'auzaar-pro-root, tool-box-root, #auzaar-pro-app-root, #tool-box-app-root, #auzaar-pro-mount, #tool-box-mount'
    )
  ) {
    return true;
  }
  try {
    const root = el.getRootNode();
    if (root instanceof ShadowRoot) return true;
  } catch {}
  return false;
}

/**
 * Generates a clean display selector for an element
 */
export function getElementSelector(el: Element): string {
  const tag = el.tagName.toLowerCase();
  if (el.id) return `${tag}#${el.id}`;
  if (el.classList && el.classList.length > 0) {
    const valid = Array.from(el.classList).filter(
      (c) => !c.startsWith('auzaar-') && !c.includes(':')
    );
    if (valid.length > 0) return `${tag}.${valid.slice(0, 2).join('.')}`;
  }
  return tag;
}

/**
 * Analyzes the page to generate a complete structure and heading hierarchy report
 */
export function analyzePageStructure(): PageStructureReport {
  const headings: PageOutlineHeading[] = [];
  const landmarks: PageOutlineLandmark[] = [];
  const headingCountByLevel: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  let skippedLevelCount = 0;
  let previousLevel = 0;

  // 1. Traverse all headings
  const headingElements = Array.from(
    document.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"]')
  ).filter((el) => !isExtensionElement(el)) as HTMLElement[];

  headingElements.forEach((el, index) => {
    let level = 1;
    const tagName = el.tagName.toLowerCase();

    if (/^h[1-6]$/.test(tagName)) {
      level = parseInt(tagName[1], 10);
    } else {
      const ariaLevel = el.getAttribute('aria-level');
      if (ariaLevel && /^[1-6]$/.test(ariaLevel)) {
        level = parseInt(ariaLevel, 10);
      }
    }

    headingCountByLevel[level] = (headingCountByLevel[level] || 0) + 1;

    let isSkipped = false;
    let skippedFrom: number | undefined;

    // Check for skipped levels (e.g. H1 followed immediately by H3, skipping H2)
    if (previousLevel > 0 && level > previousLevel + 1) {
      isSkipped = true;
      skippedFrom = previousLevel;
      skippedLevelCount++;
    }

    previousLevel = level;

    const text = (el.innerText || el.textContent || '').trim().replace(/\s+/g, ' ');

    headings.push({
      id: `heading-${index}-${level}`,
      level,
      text: text || '(empty heading)',
      selector: getElementSelector(el),
      element: el,
      isSkipped,
      skippedFrom,
    });
  });

  // 2. Discover landmarks
  const landmarkQuery =
    'header, nav, main, section, article, aside, footer, [role="banner"], [role="navigation"], [role="main"], [role="region"], [role="contentinfo"], [role="complementary"]';
  const landmarkElements = Array.from(document.querySelectorAll(landmarkQuery)).filter(
    (el) => !isExtensionElement(el)
  ) as HTMLElement[];

  landmarkElements.forEach((el, index) => {
    const tag = el.tagName.toLowerCase();
    const role = el.getAttribute('role') || undefined;
    const ariaLabel =
      el.getAttribute('aria-label') ||
      el.getAttribute('title') ||
      el.querySelector('h1, h2, h3, h4, h5, h6')?.textContent?.trim() ||
      '';

    landmarks.push({
      id: `landmark-${index}-${tag}`,
      tag,
      role,
      label: ariaLabel ? ariaLabel.slice(0, 30) : tag,
      selector: getElementSelector(el),
      element: el,
    });
  });

  // 3. Document statistics
  const totalImages = Array.from(document.querySelectorAll('img, svg')).filter(
    (el) => !isExtensionElement(el)
  ).length;

  const totalLinks = Array.from(document.querySelectorAll('a[href]')).filter(
    (el) => !isExtensionElement(el)
  ).length;

  const totalForms = Array.from(document.querySelectorAll('form, input, select, textarea')).filter(
    (el) => !isExtensionElement(el)
  ).length;

  const totalTables = Array.from(document.querySelectorAll('table')).filter(
    (el) => !isExtensionElement(el)
  ).length;

  const h1Count = headingCountByLevel[1] || 0;

  return {
    headings,
    landmarks,
    totalHeadings: headings.length,
    headingCountByLevel,
    skippedLevelCount,
    missingH1: h1Count === 0,
    multipleH1: h1Count > 1,
    totalLandmarks: landmarks.length,
    totalImages,
    totalLinks,
    totalForms,
    totalTables,
  };
}

/**
 * Smoothly scrolls to an element and flashes a temporary visual highlight
 */
export function scrollToAndHighlightElement(el: HTMLElement, color = '#10b981'): void {
  if (!el || !el.isConnected) return;

  // 1. Smooth scroll into center of viewport
  el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

  // 2. Remove existing flash highlight if active
  const existing = document.getElementById(FLASH_HIGHLIGHT_ID);
  if (existing) existing.remove();

  // 3. Create pulsing overlay
  const overlay = document.createElement('div');
  overlay.id = FLASH_HIGHLIGHT_ID;
  const rect = el.getBoundingClientRect();

  overlay.style.position = 'fixed';
  overlay.style.top = `${rect.top}px`;
  overlay.style.left = `${rect.left}px`;
  overlay.style.width = `${rect.width}px`;
  overlay.style.height = `${rect.height}px`;
  overlay.style.border = `3px solid ${color}`;
  overlay.style.borderRadius = '4px';
  overlay.style.backgroundColor = `${colorToRgba(color, 25)}`;
  overlay.style.boxShadow = `0 0 20px ${colorToRgba(color, 60)}`;
  overlay.style.pointerEvents = 'none';
  overlay.style.zIndex = '2147483645';
  overlay.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
  overlay.style.opacity = '1';

  document.body.appendChild(overlay);

  // Update rect if user is scrolling
  const updatePos = () => {
    if (!el.isConnected) return;
    const r = el.getBoundingClientRect();
    overlay.style.top = `${r.top}px`;
    overlay.style.left = `${r.left}px`;
    overlay.style.width = `${r.width}px`;
    overlay.style.height = `${r.height}px`;
  };

  window.addEventListener('scroll', updatePos, { passive: true });

  // Fade out and cleanup
  setTimeout(() => {
    overlay.style.opacity = '0';
    setTimeout(() => {
      overlay.remove();
      window.removeEventListener('scroll', updatePos);
    }, 600);
  }, 1400);
}
