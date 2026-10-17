import { ImageReplacement, SelectedImageInfo } from './types';

// In-memory cache of active replacements for quick access
let activeReplacementsCache: ImageReplacement[] = [];
let autoApplyObserver: MutationObserver | null = null;
let isObserverScheduled = false;

/**
 * Returns clean domain key for current window location
 */
export function getDomainKey(): string {
  try {
    return window.location.hostname || 'localhost';
  } catch {
    return 'localhost';
  }
}

/**
 * Returns storage key for current domain
 */
export function getStorageKey(domain?: string): string {
  return `toolbox_image_replacements_${domain || getDomainKey()}`;
}

/**
 * Generates a stable CSS selector for an element
 */
export function generateElementSelector(el: Element): string {
  if (!(el instanceof Element)) return '';

  // 1. If element has unique ID, use it
  if (el.id && !el.id.match(/\d{4,}/)) {
    const idSelector = `#${CSS.escape(el.id)}`;
    try {
      if (document.querySelectorAll(idSelector).length === 1) {
        return idSelector;
      }
    } catch {}
  }

  // 2. Build hierarchical path
  const path: string[] = [];
  let current: Element | null = el;

  while (current && current !== document.documentElement && current !== document.body) {
    let selector = current.nodeName.toLowerCase();

    // Use class names if clean and meaningful
    if (current.classList && current.classList.length > 0) {
      const cleanClasses = Array.from(current.classList)
        .filter((c) => !c.startsWith('auzaar-') && !c.startsWith('toolbox-') && !c.includes(':'))
        .slice(0, 2);
      if (cleanClasses.length > 0) {
        selector += `.${cleanClasses.map((c) => CSS.escape(c)).join('.')}`;
      }
    }

    // Check sibling index if needed
    if (current.parentElement) {
      const siblings = Array.from(current.parentElement.children);
      const sameTagSiblings = siblings.filter((s) => s.nodeName === current?.nodeName);
      if (sameTagSiblings.length > 1) {
        const index = sameTagSiblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }

    path.unshift(selector);

    // Stop early if current path is already globally unique
    try {
      const fullSelector = path.join(' > ');
      if (document.querySelectorAll(fullSelector).length === 1) {
        return fullSelector;
      }
    } catch {}

    current = current.parentElement;
    if (path.length >= 5) break; // Keep selector reasonably compact
  }

  return path.join(' > ');
}

/**
 * Generates a concise display selector label (e.g. "img.media-object.adapti...")
 */
export function generateDisplaySelector(el: Element): string {
  const tagName = el.tagName.toLowerCase();
  const classes = Array.from(el.classList || [])
    .filter((c) => !c.startsWith('auzaar-') && !c.startsWith('toolbox-'))
    .join('.');

  let label = classes ? `${tagName}.${classes}` : tagName;
  if (el.id) {
    label = `${tagName}#${el.id}`;
  }

  if (label.length > 28) {
    return label.slice(0, 25) + '...';
  }
  return label;
}

/**
 * Extracts image details from an element
 */
export function extractImageDetails(target: Element): SelectedImageInfo | null {
  if (!target || !(target instanceof HTMLElement)) return null;

  // 1. If inside a <picture>, target the <img> inside
  let imgEl: HTMLElement | null = target;
  if (target.tagName.toLowerCase() === 'picture') {
    imgEl = target.querySelector('img') || target;
  }

  let src = '';
  let naturalWidth = 0;
  let naturalHeight = 0;
  let isBackground = false;

  const rect = imgEl.getBoundingClientRect();
  const renderedWidth = Math.round(rect.width);
  const renderedHeight = Math.round(rect.height);

  if (imgEl instanceof HTMLImageElement) {
    src = imgEl.currentSrc || imgEl.src || imgEl.getAttribute('src') || '';
    naturalWidth = imgEl.naturalWidth || renderedWidth;
    naturalHeight = imgEl.naturalHeight || renderedHeight;
  } else if (imgEl.tagName.toLowerCase() === 'svg' || imgEl.querySelector('svg')) {
    src = 'data:image/svg+xml;utf8,' + encodeURIComponent(imgEl.outerHTML);
    naturalWidth = renderedWidth;
    naturalHeight = renderedHeight;
  } else {
    // Check computed background-image
    const computed = window.getComputedStyle(imgEl);
    const bg = computed.backgroundImage;
    if (bg && bg !== 'none') {
      const match = bg.match(/url\(['"]?(.*?)['"]?\)/i);
      if (match && match[1]) {
        src = match[1];
        isBackground = true;
        naturalWidth = renderedWidth;
        naturalHeight = renderedHeight;
      }
    }
  }

  if (!src) return null;

  // Resolve absolute URL
  try {
    if (!src.startsWith('data:')) {
      src = new URL(src, window.location.href).href;
    }
  } catch {}

  const selector = generateElementSelector(imgEl);
  const displaySelector = generateDisplaySelector(imgEl);

  return {
    element: imgEl,
    selector,
    displaySelector,
    src,
    naturalWidth,
    naturalHeight,
    renderedWidth,
    renderedHeight,
    isBackground,
  };
}

/**
 * Applies a replacement to the DOM element
 */
export function applyImageReplacement(replacement: ImageReplacement): boolean {
  try {
    let el: HTMLElement | null = null;

    // 1. Try finding by data-toolbox-replaced-id
    el = document.querySelector(`[data-toolbox-replaced-id="${replacement.id}"]`);

    // 2. Try finding by selector
    if (!el && replacement.selector) {
      try {
        el = document.querySelector(replacement.selector);
      } catch {}
    }

    // 3. Fallback: Search by original src
    if (!el && replacement.originalSrc) {
      const cleanOrig = replacement.originalSrc.trim();
      const allImages = Array.from(document.querySelectorAll('img'));
      const foundImg = allImages.find((img) => {
        return (
          img.src === cleanOrig ||
          img.getAttribute('src') === cleanOrig ||
          img.getAttribute('data-toolbox-orig-src') === cleanOrig
        );
      });
      if (foundImg) el = foundImg;
    }

    if (!el) return false;

    // Mark element with replacement ID
    el.setAttribute('data-toolbox-replaced-id', replacement.id);

    // Save original src if not already saved
    if (!el.getAttribute('data-toolbox-orig-src')) {
      const orig =
        el instanceof HTMLImageElement
          ? el.src || el.getAttribute('src') || ''
          : window.getComputedStyle(el).backgroundImage;
      el.setAttribute('data-toolbox-orig-src', orig);
    }

    if (el instanceof HTMLImageElement) {
      // Save and clear srcset to prevent browser override
      if (el.hasAttribute('srcset') && !el.getAttribute('data-toolbox-orig-srcset')) {
        el.setAttribute('data-toolbox-orig-srcset', el.getAttribute('srcset') || '');
      }
      el.removeAttribute('srcset');

      // If inside picture, update or disable <source> tags
      const pictureParent = el.closest('picture');
      if (pictureParent) {
        pictureParent.querySelectorAll('source').forEach((source) => {
          if (!source.getAttribute('data-toolbox-orig-srcset')) {
            source.setAttribute('data-toolbox-orig-srcset', source.getAttribute('srcset') || '');
          }
          source.srcset = replacement.replacementSrc;
        });
      }

      el.src = replacement.replacementSrc;
    } else {
      // Background image replacement
      el.style.backgroundImage = `url("${replacement.replacementSrc}")`;
      el.style.backgroundSize = 'cover';
    }

    return true;
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to apply image replacement:', err);
    return false;
  }
}

/**
 * Restores a single replacement back to original
 */
export function restoreSingleImageReplacement(replacement: ImageReplacement): boolean {
  try {
    let el: HTMLElement | null = document.querySelector(
      `[data-toolbox-replaced-id="${replacement.id}"]`
    );

    if (!el && replacement.selector) {
      try {
        el = document.querySelector(replacement.selector);
      } catch {}
    }

    if (el) {
      const origSrc = el.getAttribute('data-toolbox-orig-src') || replacement.originalSrc;
      const origSrcset =
        el.getAttribute('data-toolbox-orig-srcset') || replacement.originalSrcset;

      if (el instanceof HTMLImageElement) {
        if (origSrc) el.src = origSrc;
        if (origSrcset) {
          el.setAttribute('srcset', origSrcset);
        } else {
          el.removeAttribute('srcset');
        }

        // Restore <source> tags if in <picture>
        const pictureParent = el.closest('picture');
        if (pictureParent) {
          pictureParent.querySelectorAll('source').forEach((source) => {
            const sourceOrig = source.getAttribute('data-toolbox-orig-srcset');
            if (sourceOrig) {
              source.setAttribute('srcset', sourceOrig);
              source.removeAttribute('data-toolbox-orig-srcset');
            }
          });
        }
      } else {
        if (origSrc) {
          el.style.backgroundImage = origSrc.startsWith('url(') ? origSrc : `url("${origSrc}")`;
        } else {
          el.style.backgroundImage = '';
        }
      }

      el.removeAttribute('data-toolbox-replaced-id');
      el.removeAttribute('data-toolbox-orig-src');
      el.removeAttribute('data-toolbox-orig-srcset');
    }

    return true;
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to restore image replacement:', err);
    return false;
  }
}

/**
 * Restores all image replacements back to original
 */
export function restoreAllImageReplacements(replacements: ImageReplacement[]): void {
  for (const r of replacements) {
    restoreSingleImageReplacement(r);
  }
  // Also clean up any lingering elements marked with replaced attribute
  document.querySelectorAll('[data-toolbox-replaced-id]').forEach((el) => {
    const orig = el.getAttribute('data-toolbox-orig-src');
    if (orig && el instanceof HTMLImageElement) {
      el.src = orig;
    }
    el.removeAttribute('data-toolbox-replaced-id');
    el.removeAttribute('data-toolbox-orig-src');
    el.removeAttribute('data-toolbox-orig-srcset');
  });
}

/**
 * Loads saved replacements from chrome.storage.local
 */
export async function loadSavedReplacements(domain?: string): Promise<ImageReplacement[]> {
  const key = getStorageKey(domain);
  return new Promise((resolve) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.get([key], (res) => {
          if (res?.[key] && Array.isArray(res[key])) {
            activeReplacementsCache = res[key];
            resolve(res[key]);
          } else {
            resolve([]);
          }
        });
      } else {
        const item = localStorage.getItem(key);
        const parsed = item ? JSON.parse(item) : [];
        activeReplacementsCache = parsed;
        resolve(parsed);
      }
    } catch {
      resolve([]);
    }
  });
}

/**
 * Saves replacements to chrome.storage.local
 */
export async function saveReplacementsToStorage(
  replacements: ImageReplacement[],
  domain?: string
): Promise<void> {
  const key = getStorageKey(domain);
  activeReplacementsCache = replacements;
  return new Promise((resolve) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.set({ [key]: replacements }, () => resolve());
      } else {
        localStorage.setItem(key, JSON.stringify(replacements));
        resolve();
      }
    } catch {
      resolve();
    }
  });
}

/**
 * Initializer that runs on page load / content script mount to auto-apply saved replacements!
 */
export function initAutoApplyImageReplacements(): () => void {
  // Load and apply replacements for current page
  loadSavedReplacements().then((list) => {
    if (list && list.length > 0) {
      for (const r of list) {
        applyImageReplacement(r);
      }
    }
  });

  // Watch for dynamic/SPA DOM additions
  if (!autoApplyObserver && typeof MutationObserver !== 'undefined') {
    autoApplyObserver = new MutationObserver(() => {
      if (isObserverScheduled) return;
      isObserverScheduled = true;
      requestAnimationFrame(() => {
        isObserverScheduled = false;
        if (activeReplacementsCache.length > 0) {
          for (const r of activeReplacementsCache) {
            applyImageReplacement(r);
          }
        }
      });
    });

    const targetNode = document.body || document.documentElement;
    if (targetNode) {
      autoApplyObserver.observe(targetNode, {
        childList: true,
        subtree: true,
      });
    }
  }

  return () => {
    if (autoApplyObserver) {
      autoApplyObserver.disconnect();
      autoApplyObserver = null;
    }
  };
}
