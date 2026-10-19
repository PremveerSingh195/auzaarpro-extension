import { TabItem, TabFilterOptions, TabSortOption, CopyFormat, TabStats } from './types';

/**
 * Extracts a clean, display-friendly domain from a URL string.
 * Strips 'www.', handles browser internal schemes like 'chrome://extensions/' -> 'extensions'.
 */
export function extractDomain(url?: string): string {
  if (!url) return 'Unknown';

  try {
    // Handle browser internal schemes
    if (url.startsWith('chrome://')) {
      const parts = url.replace('chrome://', '').split('/');
      return parts[0] || 'chrome';
    }
    if (url.startsWith('edge://')) {
      const parts = url.replace('edge://', '').split('/');
      return parts[0] || 'edge';
    }
    if (url.startsWith('brave://')) {
      const parts = url.replace('brave://', '').split('/');
      return parts[0] || 'brave';
    }
    if (url.startsWith('chrome-extension://')) {
      return 'extension';
    }
    if (url.startsWith('about:')) {
      return url;
    }
    if (url.startsWith('file://')) {
      return 'local-file';
    }

    const parsed = new URL(url);
    let hostname = parsed.hostname;
    if (hostname.startsWith('www.')) {
      hostname = hostname.slice(4);
    }
    return hostname || 'Unknown';
  } catch {
    return 'Unknown';
  }
}

/**
 * Normalizes a URL for comparison / deduplication.
 * Strips hash and trailing slash.
 */
export function normalizeUrl(url?: string): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    // Ignore hash for deduplication
    parsed.hash = '';
    let normalized = parsed.toString();
    if (normalized.endsWith('/') && parsed.pathname === '/') {
      normalized = normalized.slice(0, -1);
    }
    return normalized.toLowerCase();
  } catch {
    return url.trim().toLowerCase();
  }
}

/**
 * Identifies duplicate URLs in the tab list.
 * Returns a Set of normalized URLs that appear 2 or more times.
 */
export function identifyDuplicateUrls(tabs: TabItem[]): Set<string> {
  const counts = new Map<string, number>();
  for (const tab of tabs) {
    const norm = normalizeUrl(tab.url);
    if (norm) {
      counts.set(norm, (counts.get(norm) || 0) + 1);
    }
  }

  const duplicates = new Set<string>();
  counts.forEach((count, url) => {
    if (count > 1) {
      duplicates.add(url);
    }
  });

  return duplicates;
}

/**
 * Filters tabs according to search query and filter toggles.
 */
export function filterTabs(
  tabs: TabItem[],
  filters: TabFilterOptions,
  duplicateUrls?: Set<string>
): TabItem[] {
  const dupes = duplicateUrls ?? identifyDuplicateUrls(tabs);
  const query = filters.searchQuery.trim().toLowerCase();

  return tabs.filter((tab) => {
    // Window Scope
    if (filters.windowScope === 'current' && !tab.isCurrentWindow) {
      return false;
    }

    // Pinned Filter
    if (filters.pinnedOnly && !tab.pinned) {
      return false;
    }

    // Audible Filter
    if (filters.audibleOnly && !tab.audible) {
      return false;
    }

    // Dedupe URLs Filter (shows tabs with duplicate URLs)
    if (filters.dedupeUrls) {
      const norm = normalizeUrl(tab.url);
      if (!dupes.has(norm)) {
        return false;
      }
    }

    // Search Query (matches title, URL, or domain)
    if (query) {
      const matchTitle = tab.title?.toLowerCase().includes(query);
      const matchUrl = tab.url?.toLowerCase().includes(query);
      const matchDomain = tab.domain?.toLowerCase().includes(query);
      if (!matchTitle && !matchUrl && !matchDomain) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Sorts tabs according to the selected sort option.
 */
export function sortTabs(tabs: TabItem[], sort: TabSortOption): TabItem[] {
  const cloned = [...tabs];

  switch (sort) {
    case 'domain':
      return cloned.sort((a, b) => {
        const domComp = (a.domain || '').localeCompare(b.domain || '', undefined, {
          sensitivity: 'base',
        });
        if (domComp !== 0) return domComp;
        return (a.title || '').localeCompare(b.title || '', undefined, {
          sensitivity: 'base',
        });
      });

    case 'title':
      return cloned.sort((a, b) =>
        (a.title || '').localeCompare(b.title || '', undefined, {
          sensitivity: 'base',
        })
      );

    case 'tab-order':
    default:
      return cloned.sort((a, b) => {
        if (a.windowId !== b.windowId) {
          return a.windowId - b.windowId;
        }
        return a.index - b.index;
      });
  }
}

/**
 * Groups tabs by domain.
 */
export function groupTabsByDomain(tabs: TabItem[]): Record<string, TabItem[]> {
  const groups: Record<string, TabItem[]> = {};

  for (const tab of tabs) {
    const domain = tab.domain || 'Other';
    if (!groups[domain]) {
      groups[domain] = [];
    }
    groups[domain].push(tab);
  }

  return groups;
}

/**
 * Formats tabs for clipboard export.
 */
export function formatTabExport(tabs: TabItem[], format: CopyFormat): string {
  switch (format) {
    case 'markdown':
      return tabs
        .map((t) => `[${(t.title || t.url || 'Untitled').replace(/[\[\]]/g, '')}](${t.url})`)
        .join('\n');

    case 'urls':
      return tabs.map((t) => t.url).join('\n');

    case 'titles':
      return tabs.map((t) => t.title || 'Untitled').join('\n');

    case 'title-url':
      return tabs.map((t) => `${t.title || 'Untitled'} - ${t.url}`).join('\n');

    case 'json':
      return JSON.stringify(
        tabs.map((t) => ({
          title: t.title,
          url: t.url,
          domain: t.domain,
          pinned: t.pinned,
          audible: t.audible,
        })),
        null,
        2
      );

    case 'html':
      return tabs
        .map(
          (t) =>
            `<a href="${escapeHtml(t.url)}">${escapeHtml(t.title || t.url || 'Untitled')}</a>`
        )
        .join('<br>\n');

    default:
      return tabs.map((t) => `[${t.title}](${t.url})`).join('\n');
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Calculates summary statistics for tabs.
 */
export function calculateTabStats(
  allTabs: TabItem[],
  filteredTabs: TabItem[],
  selectedIds: Set<number>
): TabStats {
  const dupes = identifyDuplicateUrls(allTabs);
  const domains = new Set(allTabs.map((t) => t.domain));

  let pinnedCount = 0;
  let audibleCount = 0;

  for (const tab of allTabs) {
    if (tab.pinned) pinnedCount++;
    if (tab.audible) audibleCount++;
  }

  return {
    totalCount: allTabs.length,
    filteredCount: filteredTabs.length,
    selectedCount: selectedIds.size,
    pinnedCount,
    audibleCount,
    duplicateCount: dupes.size,
    domainsCount: domains.size,
  };
}

/**
 * Returns a reliable favicon URL, with fallback to Google Favicon service.
 */
export function getFaviconUrl(tab: TabItem): string {
  if (tab.favIconUrl && !tab.favIconUrl.startsWith('chrome://')) {
    return tab.favIconUrl;
  }
  if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
      tab.domain
    )}&sz=32`;
  }
  return '';
}
