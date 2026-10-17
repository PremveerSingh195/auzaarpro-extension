import { CodeSnippet, DEFAULT_TEMPLATES, InjectionType } from './types';

const SNIPPETS_STORAGE_KEY = 'auzaar_code_injection_snippets';

export function getDomainKey(hostname?: string): string {
  try {
    const rawHost = hostname || window.location.hostname || 'default';
    return rawHost.replace(/^www\./, '').toLowerCase();
  } catch {
    return 'default';
  }
}

/**
 * Injects and executes JavaScript in the page's MAIN world.
 */
export function injectJavaScript(code: string): { success: boolean; error?: string } {
  try {
    const script = document.createElement('script');
    script.setAttribute('type', 'text/javascript');
    // Wrapped in IIFE with error catching
    script.textContent = `
      try {
        ${code}
      } catch (err) {
        console.error('[Auzaar Pro Code Injection]:', err);
      }
    `;
    (document.head || document.documentElement).appendChild(script);
    script.remove();
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'JavaScript execution failed' };
  }
}

/**
 * Injects or updates scoped CSS into document.head.
 */
export function injectCss(code: string, domainKey: string): { success: boolean; error?: string } {
  try {
    const styleId = `auzaar-injected-css-${domainKey}`;
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = code;
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'CSS injection failed' };
  }
}

/**
 * Injects or updates custom HTML container in document.body.
 */
export function injectHtml(code: string, domainKey: string): { success: boolean; error?: string } {
  try {
    const containerId = `auzaar-injected-html-${domainKey}`;
    let container = document.getElementById(containerId);
    if (!container) {
      container = document.createElement('div');
      container.id = containerId;
      document.body.appendChild(container);
    }
    container.innerHTML = code;
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'HTML injection failed' };
  }
}

/**
 * Loads the active draft for a domain and type.
 */
export function loadDomainDraft(domain: string, type: InjectionType): string {
  const host = getDomainKey(domain);
  try {
    const saved = localStorage.getItem(`auzaar_draft_${host}_${type}`);
    if (saved !== null) {
      return saved;
    }
  } catch {}
  return DEFAULT_TEMPLATES[type];
}

/**
 * Saves draft for a domain and type.
 */
export function saveDomainDraft(domain: string, type: InjectionType, code: string): void {
  const host = getDomainKey(domain);
  try {
    localStorage.setItem(`auzaar_draft_${host}_${type}`, code);
  } catch {}
}

/**
 * Loads all saved user snippets from localStorage.
 */
export function loadSavedSnippets(): CodeSnippet[] {
  try {
    const raw = localStorage.getItem(SNIPPETS_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {}
  return [];
}

/**
 * Saves a new snippet to localStorage.
 */
export function saveSnippet(snippet: Omit<CodeSnippet, 'id' | 'createdAt'>): CodeSnippet {
  const all = loadSavedSnippets();
  const newSnippet: CodeSnippet = {
    ...snippet,
    id: 'snip_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
    createdAt: Date.now(),
  };
  const updated = [newSnippet, ...all];
  try {
    localStorage.setItem(SNIPPETS_STORAGE_KEY, JSON.stringify(updated));
  } catch {}
  return newSnippet;
}

/**
 * Deletes a snippet from localStorage.
 */
export function deleteSnippet(id: string): void {
  const all = loadSavedSnippets();
  const updated = all.filter((s) => s.id !== id);
  try {
    localStorage.setItem(SNIPPETS_STORAGE_KEY, JSON.stringify(updated));
  } catch {}
}
