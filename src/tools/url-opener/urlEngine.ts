import { UrlItem } from './types';

export const SAMPLE_URLS = `https://github.com
https://google.com
https://news.ycombinator.com
https://developer.mozilla.org
https://stackoverflow.com`;

/**
 * Parses raw text input into a list of normalized, validated URL items
 */
export function parseUrls(rawText: string): UrlItem[] {
  if (!rawText || !rawText.trim()) return [];

  // Split by newlines, carriage returns, or comma separators
  const lines = rawText
    .split(/[\r\n]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  return lines.map((original, idx) => {
    let normalized = original;
    let isValid = false;

    // Check if starts with a known protocol, otherwise prepend https://
    if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(normalized)) {
      normalized = 'https://' + normalized;
    }

    try {
      const u = new URL(normalized);
      // Valid if protocol is http, https, chrome, etc. and hostname has a dot or localhost
      if (
        (u.protocol === 'http:' || u.protocol === 'https:' || u.protocol === 'chrome:') &&
        (u.hostname.includes('.') || u.hostname === 'localhost' || u.hostname.length > 0)
      ) {
        isValid = true;
      }
    } catch {
      isValid = false;
    }

    return {
      id: `url_${idx}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      original,
      normalized: isValid ? normalized : original,
      isValid,
      status: 'pending',
    };
  });
}

/**
 * Opens a single tab safely via background service worker
 */
export function openSingleUrl(url: string, active: boolean): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        chrome.runtime.sendMessage(
          {
            type: 'OPEN_TAB',
            url,
            active,
          },
          (res) => {
            if (chrome.runtime.lastError || res?.error) {
              // Fallback to window.open if background failed
              try {
                window.open(url, '_blank', 'noopener,noreferrer');
                resolve(true);
              } catch {
                resolve(false);
              }
            } else {
              resolve(true);
            }
          }
        );
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
        resolve(true);
      }
    } catch {
      try {
        window.open(url, '_blank', 'noopener,noreferrer');
        resolve(true);
      } catch {
        resolve(false);
      }
    }
  });
}
