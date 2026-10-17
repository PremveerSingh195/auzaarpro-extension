import { PatternConfig, PatternCssProperties } from './types';

const STYLE_TAG_ID = 'auzaar-pattern-bg-style';

/**
 * Converts a hex color string and opacity to an rgba(...) string.
 * Output formatted with 3 decimal places (e.g. rgba(167, 139, 250, 0.500))
 * matching the extension's reference CSS.
 */
export function hexToRgba(hex: string, opacity: number): string {
  let cleanHex = hex.trim().replace(/^#/, '');

  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split('')
      .map((c) => c + c)
      .join('');
  }

  if (cleanHex.length !== 6) {
    cleanHex = 'a78bfa'; // Fallback
  }

  const num = parseInt(cleanHex, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const clampedAlpha = Math.max(0, Math.min(1, opacity));

  return `rgba(${r}, ${g}, ${b}, ${clampedAlpha.toFixed(3)})`;
}

/**
 * Generates the CSS properties for the specified pattern configuration.
 */
export function generatePatternCss(config: PatternConfig): PatternCssProperties {
  const { pattern, patternColor, backgroundColor, size, spacing, opacity } = config;
  const rgba = hexToRgba(patternColor, opacity);

  let backgroundImage = '';
  let backgroundSize = `${spacing}px ${spacing}px`;
  let backgroundPosition = '0 0';

  switch (pattern) {
    case 'grid': {
      backgroundImage = `linear-gradient(${rgba} ${size}px, transparent ${size}px), linear-gradient(90deg, ${rgba} ${size}px, transparent ${size}px)`;
      backgroundSize = `${spacing}px ${spacing}px`;
      backgroundPosition = '0 0';
      break;
    }

    case 'dots': {
      backgroundImage = `radial-gradient(circle, ${rgba} ${size}px, transparent ${size}px)`;
      backgroundSize = `${spacing}px ${spacing}px`;
      backgroundPosition = '0 0';
      break;
    }

    case 'lines': {
      backgroundImage = `repeating-linear-gradient(0deg, ${rgba}, ${rgba} ${size}px, transparent ${size}px, transparent ${spacing}px)`;
      backgroundSize = `100% 100%`;
      backgroundPosition = '0 0';
      break;
    }

    case 'diagonal': {
      backgroundImage = `repeating-linear-gradient(45deg, ${rgba}, ${rgba} ${size}px, transparent ${size}px, transparent ${spacing}px)`;
      backgroundSize = `100% 100%`;
      backgroundPosition = '0 0';
      break;
    }

    case 'checker': {
      const checkerSize = Math.max(spacing * 2, 8);
      backgroundImage = `conic-gradient(${rgba} 90deg, transparent 90deg 180deg, ${rgba} 180deg 270deg, transparent 270deg)`;
      backgroundSize = `${checkerSize}px ${checkerSize}px`;
      backgroundPosition = '0 0';
      break;
    }

    case 'crosshatch': {
      backgroundImage = `repeating-linear-gradient(45deg, ${rgba} 0, ${rgba} ${size}px, transparent 0, transparent ${spacing}px), repeating-linear-gradient(-45deg, ${rgba} 0, ${rgba} ${size}px, transparent 0, transparent ${spacing}px)`;
      backgroundSize = `100% 100%`;
      backgroundPosition = '0 0';
      break;
    }

    case 'plus': {
      const half = spacing / 2;
      const pLen = Math.max(size * 3, 6);
      const pHalf = pLen / 2;
      const encodedRgba = encodeURIComponent(rgba);
      backgroundImage = `url("data:image/svg+xml,%3Csvg width='${spacing}' height='${spacing}' viewBox='0 0 ${spacing} ${spacing}' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M${half - pHalf} ${half}h${pLen}M${half} ${half - pHalf}v${pLen}' stroke='${encodedRgba}' stroke-width='${size}' stroke-linecap='square'/%3E%3C/svg%3E")`;
      backgroundSize = `${spacing}px ${spacing}px`;
      backgroundPosition = '0 0';
      break;
    }

    case 'polka': {
      const half = spacing / 2;
      backgroundImage = `radial-gradient(${rgba} ${size}px, transparent ${size}px), radial-gradient(${rgba} ${size}px, transparent ${size}px)`;
      backgroundSize = `${spacing}px ${spacing}px`;
      backgroundPosition = `0 0, ${half}px ${half}px`;
      break;
    }

    default:
      backgroundImage = `none`;
  }

  return {
    backgroundColor,
    backgroundImage,
    backgroundSize,
    backgroundPosition,
  };
}

/**
 * Generates formatted copyable CSS text matching the exact styling in screenshot 3.
 */
export function formatCssBlock(config: PatternConfig): string {
  const css = generatePatternCss(config);
  return `body {
  background-color: ${css.backgroundColor};
  background-image: ${css.backgroundImage};
  background-size: ${css.backgroundSize};
  background-position: ${css.backgroundPosition};
}`;
}

/**
 * Applies the generated pattern background to the live host webpage.
 */
export function applyPatternToPage(config: PatternConfig): void {
  const css = generatePatternCss(config);

  let styleEl = document.getElementById(STYLE_TAG_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_TAG_ID;
    document.head.appendChild(styleEl);
  }

  styleEl.textContent = `
    html, body {
      background-color: ${css.backgroundColor} !important;
      background-image: ${css.backgroundImage} !important;
      background-size: ${css.backgroundSize} !important;
      background-position: ${css.backgroundPosition} !important;
      background-attachment: fixed !important;
    }
  `;
}

/**
 * Removes the injected pattern background style from the host document.
 */
export function removePatternFromPage(): void {
  const styleEl = document.getElementById(STYLE_TAG_ID);
  if (styleEl && styleEl.parentNode) {
    styleEl.parentNode.removeChild(styleEl);
  }
}

/**
 * Checks if the pattern is currently active on the page.
 */
export function isPatternAppliedToPage(): boolean {
  return !!document.getElementById(STYLE_TAG_ID);
}
