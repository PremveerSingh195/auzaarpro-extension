export type DataCategoryKey =
  | 'cache'
  | 'cookies'
  | 'localStorage'
  | 'indexedDB'
  | 'cacheStorage'
  | 'serviceWorkers'
  | 'history'
  | 'downloads'
  | 'formData'
  | 'passwords'
  | 'fileSystems';

export type TimeRangeOption =
  | 'last-hour'
  | 'last-24h'
  | 'last-7d'
  | 'last-30d'
  | 'all-time';

export type BrowsingDataScope = 'this-site' | 'all-sites';

export interface CategoryDefinition {
  key: DataCategoryKey;
  label: string;
  isGlobalOnly?: boolean;
  description?: string;
  warning?: string;
}

export type SelectedCategoriesMap = Record<DataCategoryKey, boolean>;

export interface ClearBrowsingDataRequest {
  scope: BrowsingDataScope;
  origin?: string;
  domain?: string;
  timeRange: TimeRangeOption;
  categories: SelectedCategoriesMap;
}

export interface ClearBrowsingDataResult {
  success: boolean;
  clearedCount: number;
  clearedCategories: string[];
  error?: string;
}
