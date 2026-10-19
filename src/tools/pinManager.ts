/**
 * Auzaar Pro - Pin Tool Manager
 * Handles user pinned tools persistence across storage.local, storage.sync, and localStorage.
 */

export const STORAGE_PINNED_KEY = 'auzaar_pinned_tools';

export const DEFAULT_PINNED_TOOLS: string[] = [
  'screenshot',
  'color-picker',
  'responsive-viewer',
  'ai-assistant',
  'tab-manager',
  'clear-browsing-data',
];

let inMemoryPinned: string[] = (() => {
  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_PINNED_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch {}
  return [...DEFAULT_PINNED_TOOLS];
})();

const inMemorySubscribers = new Set<(pinnedIds: string[]) => void>();

function notifySubscribers(pinnedIds: string[]) {
  inMemorySubscribers.forEach((cb) => {
    try {
      cb(pinnedIds);
    } catch {}
  });
}

// Listen for external storage changes
if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.onChanged) {
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if ((area === 'local' || area === 'sync') && changes[STORAGE_PINNED_KEY]?.newValue) {
        const updated = changes[STORAGE_PINNED_KEY].newValue;
        if (Array.isArray(updated)) {
          inMemoryPinned = updated;
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem(STORAGE_PINNED_KEY, JSON.stringify(updated));
            }
          } catch {}
          notifySubscribers(updated);
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('auzaar_pinned_changed', { detail: updated }));
          }
        }
      }
    });
  } catch {}
}

/**
 * Initialize and load pinned tool IDs from storage
 */
export async function loadPinnedTools(): Promise<string[]> {
  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      const res = await chrome.storage.local.get([STORAGE_PINNED_KEY]);
      if (Array.isArray(res[STORAGE_PINNED_KEY])) {
        inMemoryPinned = res[STORAGE_PINNED_KEY];
        try {
          localStorage.setItem(STORAGE_PINNED_KEY, JSON.stringify(inMemoryPinned));
        } catch {}
        return inMemoryPinned;
      }
    }
  } catch {}

  try {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(STORAGE_PINNED_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          inMemoryPinned = parsed;
          return inMemoryPinned;
        }
      }
    }
  } catch {}

  return inMemoryPinned;
}

/**
 * Synchronous getter for zero-flicker React component initial state
 */
export function getPinnedToolsSync(): string[] {
  return [...inMemoryPinned];
}

/**
 * Check if a tool is currently pinned
 */
export function isToolPinned(toolId: string): boolean {
  return inMemoryPinned.includes(toolId);
}

/**
 * Save pinned tool IDs to local and Chrome storage
 */
export async function savePinnedTools(pinnedIds: string[]): Promise<void> {
  const unique = Array.from(new Set(pinnedIds));
  inMemoryPinned = unique;

  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_PINNED_KEY, JSON.stringify(unique));
    }
  } catch {}

  try {
    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      await chrome.storage.local.set({ [STORAGE_PINNED_KEY]: unique });
    }
    if (typeof chrome !== 'undefined' && chrome.storage?.sync) {
      chrome.storage.sync.set({ [STORAGE_PINNED_KEY]: unique }).catch(() => {});
    }
  } catch {}

  notifySubscribers(unique);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('auzaar_pinned_changed', { detail: unique }));
  }
}

/**
 * Toggle pin state for a given tool ID
 */
export async function togglePinTool(toolId: string): Promise<string[]> {
  const current = getPinnedToolsSync();
  const exists = current.includes(toolId);
  const updated = exists ? current.filter((id) => id !== toolId) : [...current, toolId];
  await savePinnedTools(updated);
  return updated;
}

/**
 * Subscribe to pinned tool changes
 */
export function subscribeToPinnedTools(callback: (pinnedIds: string[]) => void): () => void {
  inMemorySubscribers.add(callback);

  const handler = (e: Event) => {
    const custom = e as CustomEvent<string[]>;
    if (Array.isArray(custom.detail)) {
      callback(custom.detail);
    } else {
      callback(getPinnedToolsSync());
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('auzaar_pinned_changed', handler);
  }

  // Load from chrome.storage on initial subscribe
  loadPinnedTools().then(callback).catch(() => callback(getPinnedToolsSync()));

  return () => {
    inMemorySubscribers.delete(callback);
    if (typeof window !== 'undefined') {
      window.removeEventListener('auzaar_pinned_changed', handler);
    }
  };
}
