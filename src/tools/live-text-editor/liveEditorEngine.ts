import { TrackedEdit } from './types';

const STYLE_TAG_ID = 'auzaar-live-editor-style';

let activeCallback: ((edit: TrackedEdit) => void) | null = null;
const originalContentMap = new WeakMap<HTMLElement, string>();

function getElementSelector(el: HTMLElement): string {
  if (el.id) return `#${el.id}`;
  let path = el.tagName.toLowerCase();
  if (el.className && typeof el.className === 'string') {
    const classes = el.className
      .trim()
      .split(/\s+/)
      .filter((c) => !c.startsWith('auzaar-'))
      .slice(0, 2)
      .join('.');
    if (classes) path += `.${classes}`;
  }
  return path;
}

function handleFocusIn(e: FocusEvent) {
  const target = e.target as HTMLElement | null;
  if (!target || target.closest('tool-box-root, auzaar-pro-root')) return;

  if (!originalContentMap.has(target)) {
    originalContentMap.set(target, target.innerHTML);
  }
}

function handleFocusOut(e: FocusEvent) {
  const target = e.target as HTMLElement | null;
  if (!target || target.closest('tool-box-root, auzaar-pro-root')) return;

  const original = originalContentMap.get(target);
  if (original !== undefined && original !== target.innerHTML) {
    const edit: TrackedEdit = {
      id: 'edit_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      element: target,
      selector: getElementSelector(target),
      tagName: target.tagName.toLowerCase(),
      originalText: original,
      newText: target.innerHTML,
      timestamp: Date.now(),
    };

    activeCallback?.(edit);
    // Update map to current
    originalContentMap.set(target, target.innerHTML);
  }
}

function handleKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    const activeEl = document.activeElement as HTMLElement | null;
    if (activeEl && !activeEl.closest('tool-box-root, auzaar-pro-root')) {
      activeEl.blur();
    }
  }
}

/**
 * Activates live text editing on the webpage.
 */
export function enableLiveEditor(onEdit: (edit: TrackedEdit) => void): void {
  activeCallback = onEdit;

  // 1. Enable designMode
  try {
    document.designMode = 'on';
  } catch {}

  // 2. Shield Auzaar Pro root from editing
  const host = (document.querySelector('auzaar-pro-root') || document.querySelector('tool-box-root')) as HTMLElement | null;
  if (host) {
    host.setAttribute('contenteditable', 'false');
  }

  // 3. Inject outline style
  let styleEl = document.getElementById(STYLE_TAG_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = STYLE_TAG_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `
    tool-box-root, tool-box-root *, auzaar-pro-root, auzaar-pro-root * {
      -webkit-user-modify: read-only !important;
      user-select: none !important;
    }
    *:not(tool-box-root):not(tool-box-root *):not(auzaar-pro-root):not(auzaar-pro-root *):hover {
      cursor: text;
    }
  `;

  // 4. Attach event listeners
  document.addEventListener('focusin', handleFocusIn, true);
  document.addEventListener('focusout', handleFocusOut, true);
  document.addEventListener('keydown', handleKeyDown, true);
}

/**
 * Pauses or disables live text editing.
 */
export function disableLiveEditor(): void {
  activeCallback = null;

  try {
    document.designMode = 'off';
  } catch {}

  const styleEl = document.getElementById(STYLE_TAG_ID);
  if (styleEl && styleEl.parentNode) {
    styleEl.parentNode.removeChild(styleEl);
  }

  document.removeEventListener('focusin', handleFocusIn, true);
  document.removeEventListener('focusout', handleFocusOut, true);
  document.removeEventListener('keydown', handleKeyDown, true);
}

/**
 * Reverts a single tracked edit.
 */
export function revertEdit(edit: TrackedEdit): void {
  try {
    if (edit.element && document.contains(edit.element)) {
      edit.element.innerHTML = edit.originalText;
      originalContentMap.set(edit.element, edit.originalText);
    }
  } catch (err) {
    console.error('[Live Text Editor] Revert failed:', err);
  }
}

/**
 * Reverts all edits back to their original state.
 */
export function revertAllEdits(edits: TrackedEdit[]): void {
  // Revert in reverse order
  const reversed = [...edits].reverse();
  for (const edit of reversed) {
    revertEdit(edit);
  }
}

/**
 * Returns clean HTML of the entire page without Auzaar Pro markup.
 */
export function getCleanPageHtml(): string {
  const clone = document.documentElement.cloneNode(true) as HTMLElement;

  // Remove Auzaar Pro elements
  const toolBoxRoots = clone.querySelectorAll('tool-box-root, auzaar-pro-root, [id^="tool-box-"], [id^="auzaar-"]');
  toolBoxRoots.forEach((el) => el.parentNode?.removeChild(el));

  return '<!DOCTYPE html>\n' + clone.outerHTML;
}

/**
 * Downloads the current edited page HTML as a file.
 */
export function downloadPageHtml(filename?: string): void {
  const html = getCleanPageHtml();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const host = window.location.hostname.replace(/^www\./, '') || 'page';
  a.download = filename || `${host}-edited.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
