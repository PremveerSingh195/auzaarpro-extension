export interface TabItem {
  id: number;
  windowId: number;
  index: number;
  title: string;
  url: string;
  domain: string;
  favIconUrl?: string;
  active: boolean;
  pinned: boolean;
  audible?: boolean;
  muted?: boolean;
  status?: string;
  incognito?: boolean;
  isCurrentWindow?: boolean;
}

export type WindowScope = 'all' | 'current';

export type TabSortOption = 'tab-order' | 'domain' | 'title';

export interface TabFilterOptions {
  searchQuery: string;
  pinnedOnly: boolean;
  audibleOnly: boolean;
  dedupeUrls: boolean;
  windowScope: WindowScope;
}

export type CopyFormat =
  | 'markdown'
  | 'urls'
  | 'titles'
  | 'title-url'
  | 'json'
  | 'html';

export interface TabStats {
  totalCount: number;
  filteredCount: number;
  selectedCount: number;
  pinnedCount: number;
  audibleCount: number;
  duplicateCount: number;
  domainsCount: number;
}
