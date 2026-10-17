import { MovedElement } from './types';

// In-memory cache of active moves for fast observer re-application
let activeMovedCache: MovedElement[] = [];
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
  return `toolbox_moved_elements_${domain || getDomainKey()}`;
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
    if (path.length >= 6) break;
  }

  return path.join(' > ');
}

/**
 * Generates a concise display selector label (e.g. "a", "div.header-nav")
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
 * Extracts visible readable text for an element, truncated for card display
 */
export function getElementDisplayText(el: Element): string {
  let text = '';
  if (el instanceof HTMLElement) {
    text = (el.innerText || el.textContent || '').trim();
  } else {
    text = (el.textContent || '').trim();
  }

  // Strip excessive internal whitespace/newlines
  text = text.replace(/\s+/g, ' ');

  if (!text) {
    // Check alt, title, aria-label, placeholder
    text =
      el.getAttribute('aria-label') ||
      el.getAttribute('title') ||
      el.getAttribute('placeholder') ||
      el.getAttribute('alt') ||
      '';
  }

  if (!text) {
    text = generateDisplaySelector(el);
  }

  if (text.length > 25) {
    return text.slice(0, 22) + '...';
  }
  return text;
}

/**
 * Strips any translate() or translate3d() from a transform string
 */
export function stripToolboxTranslate(transformStr: string): string {
  if (!transformStr || transformStr === 'none') return '';
  return transformStr
    .replace(/translate(?:3d)?\([^)]*\)/gi, '')
    .trim();
}

/**
 * Applies a move offset to the DOM element using CSS transform
 */
export function applyElementMove(moved: MovedElement): boolean {
  try {
    let el: HTMLElement | null = null;

    // 1. Try finding by data-toolbox-move-id
    el = document.querySelector(`[data-toolbox-move-id="${moved.id}"]`);

    // 2. Try finding by selector
    if (!el && moved.selector) {
      try {
        el = document.querySelector(moved.selector);
      } catch {}
    }

    if (!el || !(el instanceof HTMLElement)) return false;

    // 3. Stash original styles if not already stashed
    if (!el.hasAttribute('data-toolbox-orig-transform')) {
      el.setAttribute('data-toolbox-orig-transform', el.style.transform || '');
    }
    if (!el.hasAttribute('data-toolbox-orig-display')) {
      el.setAttribute('data-toolbox-orig-display', el.style.display || '');
    }
    if (!el.hasAttribute('data-toolbox-orig-zindex')) {
      el.setAttribute('data-toolbox-orig-zindex', el.style.zIndex || '');
    }

    // 4. If computed display is 'inline', convert to 'inline-block' so transform works
    try {
      const computed = window.getComputedStyle(el);
      if (computed.display === 'inline') {
        el.style.display = 'inline-block';
      }
    } catch {}

    // 5. Compose transform: preserve existing non-translate transforms
    const origTransform = el.getAttribute('data-toolbox-orig-transform') || moved.originalTransform || '';
    const cleanBaseTransform = stripToolboxTranslate(origTransform);

    const translateValue = `translate(${Math.round(moved.x)}px, ${Math.round(moved.y)}px)`;
    el.style.transform = cleanBaseTransform ? `${translateValue} ${cleanBaseTransform}` : translateValue;

    // 6. Set tracking attributes
    el.setAttribute('data-toolbox-move-id', moved.id);
    el.setAttribute('data-toolbox-move-x', String(Math.round(moved.x)));
    el.setAttribute('data-toolbox-move-y', String(Math.round(moved.y)));

    return true;
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to apply element move:', err);
    return false;
  }
}

/**
 * Restores a single element back to its original position & styles
 */
export function restoreSingleElementMove(moved: MovedElement): boolean {
  try {
    let el: HTMLElement | null = null;

    el = document.querySelector(`[data-toolbox-move-id="${moved.id}"]`);
    if (!el && moved.selector) {
      try {
        el = document.querySelector(moved.selector);
      } catch {}
    }

    if (!el || !(el instanceof HTMLElement)) return false;

    // Restore original transform
    if (el.hasAttribute('data-toolbox-orig-transform')) {
      const orig = el.getAttribute('data-toolbox-orig-transform');
      if (orig) {
        el.style.transform = orig;
      } else {
        el.style.removeProperty('transform');
      }
      el.removeAttribute('data-toolbox-orig-transform');
    } else {
      el.style.removeProperty('transform');
    }

    // Restore original display
    if (el.hasAttribute('data-toolbox-orig-display')) {
      const origDisp = el.getAttribute('data-toolbox-orig-display');
      if (origDisp) {
        el.style.display = origDisp;
      } else {
        el.style.removeProperty('display');
      }
      el.removeAttribute('data-toolbox-orig-display');
    }

    // Restore original zIndex
    if (el.hasAttribute('data-toolbox-orig-zindex')) {
      const origZ = el.getAttribute('data-toolbox-orig-zindex');
      if (origZ) {
        el.style.zIndex = origZ;
      } else {
        el.style.removeProperty('z-index');
      }
      el.removeAttribute('data-toolbox-orig-zindex');
    }

    // Remove tracking attributes
    el.removeAttribute('data-toolbox-move-id');
    el.removeAttribute('data-toolbox-move-x');
    el.removeAttribute('data-toolbox-move-y');

    return true;
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to restore element move:', err);
    return false;
  }
}

/**
 * Restores all moved elements back to original
 */
export function restoreAllElementMoves(movedList: MovedElement[]): void {
  for (const m of movedList) {
    restoreSingleElementMove(m);
  }

  // Also clean up any lingering elements marked with data-toolbox-move-id
  document.querySelectorAll('[data-toolbox-move-id]').forEach((el) => {
    if (el instanceof HTMLElement) {
      const orig = el.getAttribute('data-toolbox-orig-transform');
      if (orig) {
        el.style.transform = orig;
      } else {
        el.style.removeProperty('transform');
      }

      const origDisp = el.getAttribute('data-toolbox-orig-display');
      if (origDisp) {
        el.style.display = origDisp;
      } else {
        el.style.removeProperty('display');
      }

      const origZ = el.getAttribute('data-toolbox-orig-zindex');
      if (origZ) {
        el.style.zIndex = origZ;
      } else {
        el.style.removeProperty('z-index');
      }

      el.removeAttribute('data-toolbox-move-id');
      el.removeAttribute('data-toolbox-move-x');
      el.removeAttribute('data-toolbox-move-y');
      el.removeAttribute('data-toolbox-orig-transform');
      el.removeAttribute('data-toolbox-orig-display');
      el.removeAttribute('data-toolbox-orig-zindex');
    }
  });
}

/**
 * Loads saved moved elements from chrome.storage.local or localStorage
 */
export async function loadSavedMovedElements(domain?: string): Promise<MovedElement[]> {
  const key = getStorageKey(domain);
  return new Promise((resolve) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.get([key], (res) => {
          if (res?.[key] && Array.isArray(res[key])) {
            activeMovedCache = res[key];
            resolve(res[key]);
          } else {
            resolve([]);
          }
        });
      } else {
        const storage = typeof localStorage !== 'undefined' ? localStorage : typeof window !== 'undefined' ? window.localStorage : null;
        const item = storage ? storage.getItem(key) : null;
        const parsed = item ? JSON.parse(item) : [];
        activeMovedCache = parsed;
        resolve(parsed);
      }
    } catch {
      resolve([]);
    }
  });
}

/**
 * Saves moved elements to chrome.storage.local or localStorage
 */
export async function saveMovedElementsToStorage(
  movedList: MovedElement[],
  domain?: string
): Promise<void> {
  const key = getStorageKey(domain);
  activeMovedCache = movedList;
  return new Promise((resolve) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage?.local) {
        chrome.storage.local.set({ [key]: movedList }, () => resolve());
      } else {
        const storage = typeof localStorage !== 'undefined' ? localStorage : typeof window !== 'undefined' ? window.localStorage : null;
        if (storage) {
          storage.setItem(key, JSON.stringify(movedList));
        }
        resolve();
      }
    } catch {
      resolve();
    }
  });
}

/**
 * Initializer that runs on page load / content script mount to auto-apply saved moved elements
 */
export function initAutoApplyMoveElements(): () => void {
  // Load and apply moves for current page
  loadSavedMovedElements().then((list) => {
    if (list && list.length > 0) {
      for (const m of list) {
        applyElementMove(m);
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
        if (activeMovedCache.length > 0) {
          for (const m of activeMovedCache) {
            applyElementMove(m);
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
