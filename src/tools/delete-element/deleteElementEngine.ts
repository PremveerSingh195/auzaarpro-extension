import { DeletedElement, DeletePreset } from './types';

// In-memory maps for detached elements and DOM anchor placeholders during active session
const placeholderMap = new Map<string, Comment>();
const elementMap = new Map<string, HTMLElement>();
const originalDisplayMap = new Map<string, string>();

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
 * Returns storage key for current domain's deleted elements list
 */
export function getStorageKey(domain?: string): string {
  return `auzaar_deleted_elements_${domain || getDomainKey()}`;
}

/**
 * Returns storage key for current domain's delete presets
 */
export function getPresetsStorageKey(domain?: string): string {
  return `auzaar_delete_presets_${domain || getDomainKey()}`;
}

/**
 * Returns storage key for active preset ID
 */
export function getActivePresetStorageKey(domain?: string): string {
  return `auzaar_delete_active_preset_${domain || getDomainKey()}`;
}

/**
 * Generates a stable, robust CSS selector for an element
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

    // Use clean, non-extension class names
    if (current.classList && current.classList.length > 0) {
      const cleanClasses = Array.from(current.classList)
        .filter((c) => !c.startsWith('auzaar-') && !c.startsWith('toolbox-') && !c.includes(':'))
        .slice(0, 2);
      if (cleanClasses.length > 0) {
        selector += `.${cleanClasses.map((c) => CSS.escape(c)).join('.')}`;
      }
    }

    // Add sibling index if needed for uniqueness
    if (current.parentElement) {
      const siblings = Array.from(current.parentElement.children);
      const sameTagSiblings = siblings.filter((s) => s.nodeName === current?.nodeName);
      if (sameTagSiblings.length > 1) {
        const index = sameTagSiblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }

    path.unshift(selector);

    // Stop early if current path is already unique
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
 * Generates a concise display selector label (e.g. "button#ref-picker-repos...", "div.header-nav")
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
 * Extracts visible readable text for an element, truncated for card display (e.g. "main", "Submit")
 */
export function getElementDisplayText(el: Element): string {
  let text = '';
  if (el instanceof HTMLElement) {
    text = (el.innerText || el.textContent || '').trim();
  } else {
    text = (el.textContent || '').trim();
  }

  text = text.replace(/\s+/g, ' ');

  if (!text) {
    text =
      el.getAttribute('aria-label') ||
      el.getAttribute('title') ||
      el.getAttribute('placeholder') ||
      el.getAttribute('alt') ||
      '';
  }

  if (!text) {
    text = el.tagName.toLowerCase();
  }

  if (text.length > 25) {
    return text.slice(0, 22) + '...';
  }
  return text;
}

/**
 * Deletes an element from the webpage's DOM.
 * Inserts a lightweight anchor comment placeholder in the DOM,
 * detaches the element, and retains it in memory for instant per-item undo or restore all.
 */
export function deleteElementFromDom(el: HTMLElement): DeletedElement {
  const id = `del_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const selector = generateElementSelector(el);
  const displaySelector = generateDisplaySelector(el);
  const displayText = getElementDisplayText(el);
  const tagName = el.tagName.toLowerCase();
  const originalDisplay = el.style.display || '';

  originalDisplayMap.set(id, originalDisplay);
  elementMap.set(id, el);

  // Create anchor placeholder in the DOM right where the element was
  const placeholder = document.createComment(`auzaar-deleted:${id}`);
  if (el.parentNode) {
    el.parentNode.insertBefore(placeholder, el);
    placeholderMap.set(id, placeholder);
  }

  el.setAttribute('data-auzaar-delete-id', id);

  // Detach element from DOM
  el.remove();

  const item: DeletedElement = {
    id,
    selector,
    displaySelector,
    displayText,
    tagName,
    timestamp: Date.now(),
    isHidden: true,
    originalDisplay,
  };

  return item;
}

/**
 * Restores a single deleted element back to its exact original place in the DOM
 */
export function restoreSingleElement(item: DeletedElement): boolean {
  const el = elementMap.get(item.id) || (document.querySelector(`[data-auzaar-delete-id="${item.id}"]`) as HTMLElement | null);
  const placeholder = placeholderMap.get(item.id);

  if (placeholder && placeholder.parentNode && el) {
    placeholder.parentNode.insertBefore(el, placeholder);
    placeholder.remove();
    placeholderMap.delete(item.id);
  } else if (el && !el.isConnected) {
    // Fallback: if placeholder was lost, try inserting via stored parent selector
    try {
      const target = document.querySelector(item.selector);
      if (!target && el) {
        document.body.appendChild(el);
      }
    } catch {}
  }

  if (el) {
    el.removeAttribute('data-auzaar-delete-id');
    el.style.removeProperty('outline');
    el.style.removeProperty('outline-offset');
    const origDisplay = originalDisplayMap.get(item.id) || item.originalDisplay || '';
    if (origDisplay) {
      el.style.display = origDisplay;
    } else {
      el.style.removeProperty('display');
    }
  }

  elementMap.delete(item.id);
  originalDisplayMap.delete(item.id);
  return true;
}

/**
 * Toggles visibility of a deleted element (preview mode).
 * If isHidden is false, element is temporarily placed back with a red dashed outline.
 * If isHidden is true, element is detached again.
 */
export function toggleElementVisibility(item: DeletedElement, isHidden: boolean): void {
  const el = elementMap.get(item.id) || (document.querySelector(`[data-auzaar-delete-id="${item.id}"]`) as HTMLElement | null);
  const placeholder = placeholderMap.get(item.id);

  if (!el || !placeholder) return;

  if (!isHidden) {
    // Show preview: insert back into DOM with dashed indicator
    if (placeholder.parentNode && !el.isConnected) {
      placeholder.parentNode.insertBefore(el, placeholder);
    }
    el.style.outline = '2px dashed #ef4444';
    el.style.outlineOffset = '2px';
  } else {
    // Re-hide: detach from DOM
    el.style.removeProperty('outline');
    el.style.removeProperty('outline-offset');
    if (el.isConnected) {
      el.remove();
    }
  }
}

/**
 * Restores all currently deleted elements in reverse order
 */
export function restoreAllElements(items: DeletedElement[]): void {
  const reversed = [...items].reverse();
  reversed.forEach((item) => {
    restoreSingleElement(item);
  });
}

/**
 * Loads presets from storage for current domain
 */
export async function loadPresets(domain?: string): Promise<DeletePreset[]> {
  try {
    const key = getPresetsStorageKey(domain);
    const result = await chrome.storage.local.get([key]);
    const presets = result[key] as DeletePreset[] | undefined;
    if (Array.isArray(presets) && presets.length > 0) {
      return presets;
    }
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to load delete presets:', err);
  }

  // Default initial preset
  return [
    {
      id: 'default',
      name: 'Default',
      items: [],
      createdAt: Date.now(),
    },
  ];
}

/**
 * Saves presets to storage for current domain
 */
export async function savePresets(presets: DeletePreset[], domain?: string): Promise<void> {
  try {
    const key = getPresetsStorageKey(domain);
    await chrome.storage.local.set({ [key]: presets });
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to save delete presets:', err);
  }
}

/**
 * Loads active preset ID from storage
 */
export async function loadActivePresetId(domain?: string): Promise<string> {
  try {
    const key = getActivePresetStorageKey(domain);
    const result = await chrome.storage.local.get([key]);
    return (result[key] as string) || 'default';
  } catch {
    return 'default';
  }
}

/**
 * Saves active preset ID to storage
 */
export async function saveActivePresetId(id: string, domain?: string): Promise<void> {
  try {
    const key = getActivePresetStorageKey(domain);
    await chrome.storage.local.set({ [key]: id });
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to save active preset id:', err);
  }
}

/**
 * Loads saved deleted elements list from storage
 */
export async function loadSavedDeletedElements(domain?: string): Promise<DeletedElement[]> {
  try {
    const key = getStorageKey(domain);
    const result = await chrome.storage.local.get([key]);
    return (result[key] as DeletedElement[]) || [];
  } catch {
    return [];
  }
}

/**
 * Saves deleted elements list to storage
 */
export async function saveDeletedElementsToStorage(items: DeletedElement[], domain?: string): Promise<void> {
  try {
    const key = getStorageKey(domain);
    await chrome.storage.local.set({ [key]: items });
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to save deleted elements to storage:', err);
  }
}
