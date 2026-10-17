import { DarkModeConfig, DEFAULT_DARK_MODE_CONFIG } from './types';

const DARK_MODE_STYLE_ID = 'auzaar-dark-mode-style';

/**
 * Injects or updates the dark mode CSS in document head.
 */
export function applyDarkMode(config: DarkModeConfig): void {
  let styleEl = document.getElementById(DARK_MODE_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DARK_MODE_STYLE_ID;
    document.head.appendChild(styleEl);
  }

  const { brightness, contrast, preserveMedia } = config;

  styleEl.textContent = `
    html {
      filter: invert(100%) hue-rotate(180deg) brightness(${brightness}) contrast(${contrast}) !important;
      background-color: #121212 !important;
    }

    ${
      preserveMedia
        ? `
    img, video, canvas, svg, picture, iframe, [style*="background-image"], [role="img"] {
      filter: invert(100%) hue-rotate(180deg) !important;
    }
    `
        : ''
    }

    tool-box-root, auzaar-pro-root {
      filter: invert(100%) hue-rotate(180deg) !important;
    }
  `;
}

/**
 * Removes the dark mode CSS from document head.
 */
export function removeDarkMode(): void {
  const styleEl = document.getElementById(DARK_MODE_STYLE_ID);
  if (styleEl && styleEl.parentNode) {
    styleEl.parentNode.removeChild(styleEl);
  }
}

/**
 * Checks if dark mode style is currently present in the DOM.
 */
export function isDarkModeActive(): boolean {
  return !!document.getElementById(DARK_MODE_STYLE_ID);
}

/**
 * Returns clean hostname for domain-based settings.
 */
export function getDomainKey(hostname?: string): string {
  try {
    const rawHost = hostname || window.location.hostname || 'default';
    return rawHost.replace(/^www\./, '').toLowerCase();
  } catch {
    return 'default';
  }
}

/**
 * Loads the saved configuration for the specified domain.
 */
export function loadDomainConfig(domain?: string): DarkModeConfig {
  const host = getDomainKey(domain);
  try {
    const saved = localStorage.getItem(`auzaar_dark_mode_${host}`);
    if (saved) {
      return { ...DEFAULT_DARK_MODE_CONFIG, ...JSON.parse(saved) };
    }
  } catch {}
  return { ...DEFAULT_DARK_MODE_CONFIG };
}

/**
 * Saves the configuration for the specified domain.
 */
export function saveDomainConfig(domain: string, config: DarkModeConfig): void {
  const host = getDomainKey(domain);
  try {
    localStorage.setItem(`auzaar_dark_mode_${host}`, JSON.stringify(config));
  } catch {}
}

/**
 * Checks and auto-applies dark mode if previously enabled on this domain.
 */
export function initAutoApply(domain?: string): void {
  const config = loadDomainConfig(domain);
  if (config.enabled && config.autoApply) {
    applyDarkMode(config);
  }
}
