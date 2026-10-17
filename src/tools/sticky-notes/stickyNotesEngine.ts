import { StickyNote, StickyColor, StickyFilterScope } from './types';

export const STORAGE_KEY = 'auzaar_sticky_notes';
export const VISIBILITY_KEY = 'auzaar_sticky_notes_visible';

// Memory cache & reactive listeners
let cachedNotes: StickyNote[] | null = null;
const notesListeners = new Set<(notes: StickyNote[]) => void>();
const visibilityListeners = new Set<(visible: boolean) => void>();

/**
 * Extracts and cleans the current page's hostname (e.g. 'chatgpt.com')
 */
export function getCurrentDomain(): string {
  try {
    if (typeof window !== 'undefined' && window.location?.hostname) {
      const host = window.location.hostname.toLowerCase();
      return host.replace(/^www\./, '');
    }
  } catch {
    // Fallback
  }
  return 'general';
}

/**
 * Extracts the current page pathname (e.g. '/api/edge')
 */
export function getCurrentPathname(): string {
  try {
    if (typeof window !== 'undefined' && window.location?.pathname) {
      return window.location.pathname;
    }
  } catch {
    // Fallback
  }
  return '/';
}

/**
 * Loads notes from localStorage
 */
export function loadStickyNotesFromStorage(): StickyNote[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    }
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to load sticky notes from storage:', err);
  }
  return [];
}

/**
 * Retrieves cached notes, loading from storage if not yet initialized
 */
export function getStickyNotes(): StickyNote[] {
  if (cachedNotes === null) {
    cachedNotes = loadStickyNotesFromStorage();
  }
  return cachedNotes;
}

/**
 * Resets the in-memory cache and clears storage (useful for testing)
 */
export function resetStickyNotesCacheForTesting(): void {
  cachedNotes = null;
  notesListeners.clear();
  visibilityListeners.clear();
}

/**
 * Subscribes to changes in sticky notes list. Returns unsubscription callback.
 */
export function subscribeStickyNotes(listener: (notes: StickyNote[]) => void): () => void {
  notesListeners.add(listener);
  try {
    listener(getStickyNotes());
  } catch (e) {
    console.error('[Auzaar Pro] Error in sticky note listener call:', e);
  }
  return () => {
    notesListeners.delete(listener);
  };
}

/**
 * Notifies all active subscribers of updated sticky notes
 */
function notifyNotesListeners(notes: StickyNote[]): void {
  cachedNotes = notes;
  notesListeners.forEach((fn) => {
    try {
      fn(notes);
    } catch (e) {
      console.error('[Auzaar Pro] Error notifying sticky notes listener:', e);
    }
  });

  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(
        new CustomEvent('auzaar_sticky_notes_updated', { detail: notes })
      );
    }
  } catch {}
}

/**
 * Saves notes to localStorage, synchronizes with chrome.storage, and alerts all subscribers
 */
export function saveStickyNotesToStorage(notes: StickyNote[]): void {
  cachedNotes = notes;
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    }
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to save sticky notes to localStorage:', err);
  }

  if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
    try {
      chrome.storage.local.set({ [STORAGE_KEY]: notes });
    } catch {
      // Ignore background sync errors
    }
  }

  notifyNotesListeners(notes);
}

/**
 * Checks whether on-page sticky notes are visible or hidden
 */
export function getStickyNotesVisibility(): boolean {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(VISIBILITY_KEY);
      if (raw !== null) {
        return raw === 'true';
      }
    }
  } catch {}
  return true;
}

/**
 * Toggles or sets on-page sticky notes visibility
 */
export function setStickyNotesVisibility(visible: boolean): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(VISIBILITY_KEY, String(visible));
    }
  } catch {}

  visibilityListeners.forEach((fn) => {
    try {
      fn(visible);
    } catch (e) {
      console.error('[Auzaar Pro] Error notifying visibility listener:', e);
    }
  });
}

/**
 * Subscribes to visibility changes (e.g. eye icon toggle). Returns unsubscription callback.
 */
export function subscribeStickyVisibility(listener: (visible: boolean) => void): () => void {
  visibilityListeners.add(listener);
  listener(getStickyNotesVisibility());
  return () => {
    visibilityListeners.delete(listener);
  };
}

/**
 * Creates a new sticky note positioned on screen (pure functional)
 */
export function createStickyNote(
  notes: StickyNote[],
  domain: string,
  pathname: string,
  color: StickyColor = 'yellow',
  x = 100,
  y = 100,
  width = 240,
  height = 200
): StickyNote[] {
  const windowWidth = typeof window !== 'undefined' ? window.innerWidth : 1920;
  const windowHeight = typeof window !== 'undefined' ? window.innerHeight : 1080;

  const newNote: StickyNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    domain: domain.toLowerCase(),
    pathname,
    text: '',
    color,
    x: Math.max(20, Math.min(x, windowWidth - width - 40)),
    y: Math.max(20, Math.min(y, windowHeight - height - 40)),
    width: Math.max(180, width),
    height: Math.max(140, height),
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const updated = [newNote, ...notes];
  saveStickyNotesToStorage(updated);
  return updated;
}

/**
 * Creates a new note on the current page and updates reactive store
 */
export function createStickyNoteOnPage(
  domain?: string,
  pathname?: string,
  color: StickyColor = 'yellow',
  x = 120,
  y = 120,
  width = 240,
  height = 200
): StickyNote[] {
  const currentDomain = domain || getCurrentDomain();
  const currentPath = pathname || getCurrentPathname();
  const currentNotes = getStickyNotes();
  return createStickyNote(currentNotes, currentDomain, currentPath, color, x, y, width, height);
}

/**
 * Updates text of a sticky note (pure functional)
 */
export function updateStickyNoteText(notes: StickyNote[], id: string, text: string): StickyNote[] {
  const updated = notes.map((n) =>
    n.id === id ? { ...n, text, updatedAt: Date.now() } : n
  );
  saveStickyNotesToStorage(updated);
  return updated;
}

/**
 * Updates note text by id in reactive store
 */
export function updateStickyNoteTextById(id: string, text: string): StickyNote[] {
  return updateStickyNoteText(getStickyNotes(), id, text);
}

/**
 * Updates color of a sticky note (pure functional)
 */
export function updateStickyNoteColor(notes: StickyNote[], id: string, color: StickyColor): StickyNote[] {
  const updated = notes.map((n) =>
    n.id === id ? { ...n, color, updatedAt: Date.now() } : n
  );
  saveStickyNotesToStorage(updated);
  return updated;
}

/**
 * Updates note color by id in reactive store
 */
export function updateStickyNoteColorById(id: string, color: StickyColor): StickyNote[] {
  return updateStickyNoteColor(getStickyNotes(), id, color);
}

/**
 * Updates on-screen position of a sticky note (pure functional)
 */
export function updateStickyNotePosition(notes: StickyNote[], id: string, x: number, y: number): StickyNote[] {
  const updated = notes.map((n) =>
    n.id === id ? { ...n, x, y, updatedAt: Date.now() } : n
  );
  saveStickyNotesToStorage(updated);
  return updated;
}

/**
 * Updates note position by id in reactive store
 */
export function updateStickyNotePositionById(id: string, x: number, y: number): StickyNote[] {
  return updateStickyNotePosition(getStickyNotes(), id, x, y);
}

/**
 * Updates dimensions of a sticky note (pure functional)
 */
export function updateStickyNoteSize(notes: StickyNote[], id: string, width: number, height: number): StickyNote[] {
  const updated = notes.map((n) =>
    n.id === id
      ? {
          ...n,
          width: Math.max(160, width),
          height: Math.max(120, height),
          updatedAt: Date.now(),
        }
      : n
  );
  saveStickyNotesToStorage(updated);
  return updated;
}

/**
 * Updates note size by id in reactive store
 */
export function updateStickyNoteSizeById(id: string, width: number, height: number): StickyNote[] {
  return updateStickyNoteSize(getStickyNotes(), id, width, height);
}

/**
 * Deletes an individual sticky note (pure functional)
 */
export function deleteStickyNote(notes: StickyNote[], id: string): StickyNote[] {
  const updated = notes.filter((n) => n.id !== id);
  saveStickyNotesToStorage(updated);
  return updated;
}

/**
 * Deletes note by id from reactive store
 */
export function deleteStickyNoteById(id: string): StickyNote[] {
  return deleteStickyNote(getStickyNotes(), id);
}

/**
 * Clears notes for the given site or page (pure functional)
 */
export function clearAllStickyNotes(
  notes: StickyNote[],
  domain: string,
  pathname: string,
  scope: StickyFilterScope
): StickyNote[] {
  const targetDomain = domain.toLowerCase();
  const updated = notes.filter((n) => {
    if (scope === 'page') {
      return !(n.domain === targetDomain && n.pathname === pathname);
    }
    // 'site' scope
    return n.domain !== targetDomain;
  });

  saveStickyNotesToStorage(updated);
  return updated;
}

/**
 * Clears notes for scope from reactive store
 */
export function clearStickyNotesByScope(domain: string, pathname: string, scope: StickyFilterScope): StickyNote[] {
  return clearAllStickyNotes(getStickyNotes(), domain, pathname, scope);
}

/**
 * Filters notes based on 'site' or 'page' scope
 */
export function filterStickyNotes(
  notes: StickyNote[],
  domain: string,
  pathname: string,
  scope: StickyFilterScope
): StickyNote[] {
  const targetDomain = domain.toLowerCase();
  return notes.filter((n) => {
    if (n.domain !== targetDomain) return false;
    if (scope === 'page') {
      return n.pathname === pathname;
    }
    return true;
  });
}

/**
 * Formats relative timestamp for note cards (e.g. 'just now', '2m ago', '1h ago')
 */
export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 45) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Scrolls the webpage to locate a note on screen and flashes a highlight
 */
export function locateStickyNote(id: string): void {
  try {
    const root = typeof document !== 'undefined'
      ? (document.querySelector('auzaar-pro-root') || document.querySelector('tool-box-root'))
      : null;
    const shadowMount =
      root?.shadowRoot?.getElementById('auzaar-pro-mount') ||
      root?.shadowRoot?.getElementById('tool-box-mount');

    const el =
      (shadowMount?.querySelector(`#sticky-note-box-${id}`) as HTMLElement | null) ||
      (typeof document !== 'undefined' ? (document.getElementById(`sticky-note-box-${id}`) as HTMLElement | null) : null);

    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.style.transition = 'transform 0.2s ease, box-shadow 0.2s ease';
      el.style.transform = 'scale(1.05)';
      el.style.boxShadow = '0 0 0 4px #3b82f6, 0 15px 35px rgba(0,0,0,0.3)';

      setTimeout(() => {
        el.style.transform = 'scale(1)';
        el.style.boxShadow = '0 10px 25px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.05)';
      }, 800);
    }
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to locate sticky note:', err);
  }
}

// Cross-tab and window event listener setup
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        if (Array.isArray(parsed)) {
          notifyNotesListeners(parsed);
        }
      } catch {}
    }
  });
}
