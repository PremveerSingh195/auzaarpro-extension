import {
  CategoryDefinition,
  DataCategoryKey,
  SelectedCategoriesMap,
  TimeRangeOption,
  BrowsingDataScope,
} from './types';

/**
 * 11 Browsing Data Categories in exact visual order matching Screenshot 2.
 */
export const BROWSING_DATA_CATEGORIES: CategoryDefinition[] = [
  {
    key: 'cache',
    label: 'Cache',
    isGlobalOnly: true,
    description: 'Cached images, scripts, and media files',
    warning: 'Browser cache is cleared globally across all sites',
  },
  {
    key: 'cookies',
    label: 'Cookies',
    description: 'Cookies, login sessions, and site preferences',
    warning: 'May sign you out of websites',
  },
  {
    key: 'localStorage',
    label: 'Local storage',
    description: 'HTML5 local storage data stored by the website',
  },
  {
    key: 'indexedDB',
    label: 'IndexedDB',
    description: 'Client-side structured database records',
  },
  {
    key: 'cacheStorage',
    label: 'Cache Storage',
    description: 'Service worker cache storage entries',
  },
  {
    key: 'serviceWorkers',
    label: 'Service workers',
    description: 'Registered background service workers and PWA workers',
  },
  {
    key: 'history',
    label: 'History',
    isGlobalOnly: true,
    description: 'Browsing history records and visited page logs',
  },
  {
    key: 'downloads',
    label: 'Downloads',
    isGlobalOnly: true,
    description: 'History list of downloaded files (files on disk are kept)',
  },
  {
    key: 'formData',
    label: 'Form data',
    isGlobalOnly: true,
    description: 'Saved autofill form inputs and contact suggestions',
  },
  {
    key: 'passwords',
    label: 'Passwords',
    isGlobalOnly: true,
    description: 'Saved website login credentials in Chrome',
    warning: 'Removes saved passwords for sites',
  },
  {
    key: 'fileSystems',
    label: 'File systems',
    description: 'Sandboxed browser file system API entries',
  },
];

/**
 * Default categories selection matching Screenshot 2.
 * The top 6 web developer items are checked, user data items are unchecked.
 */
export const DEFAULT_SELECTED_CATEGORIES: SelectedCategoriesMap = {
  cache: true,
  cookies: true,
  localStorage: true,
  indexedDB: true,
  cacheStorage: true,
  serviceWorkers: true,
  history: false,
  downloads: false,
  formData: false,
  passwords: false,
  fileSystems: false,
};

/**
 * Time range options matching Screenshot 2.
 */
export const TIME_RANGE_OPTIONS: { id: TimeRangeOption; label: string }[] = [
  { id: 'last-hour', label: 'Last hour' },
  { id: 'last-24h', label: 'Last 24 hours' },
  { id: 'last-7d', label: 'Last 7 days' },
  { id: 'last-30d', label: 'Last 30 days' },
  { id: 'all-time', label: 'All time' },
];

/**
 * Calculates cutoff timestamp in milliseconds according to selected time range.
 */
export function getTimeRangeCutoff(
  timeRange: TimeRangeOption,
  nowMs = Date.now()
): number {
  switch (timeRange) {
    case 'last-hour':
      return nowMs - 60 * 60 * 1000;
    case 'last-24h':
      return nowMs - 24 * 60 * 60 * 1000;
    case 'last-7d':
      return nowMs - 7 * 24 * 60 * 60 * 1000;
    case 'last-30d':
      return nowMs - 30 * 24 * 60 * 60 * 1000;
    case 'all-time':
    default:
      return 0;
  }
}

export function getTimeRangeLabel(timeRange: TimeRangeOption): string {
  const found = TIME_RANGE_OPTIONS.find((t) => t.id === timeRange);
  return found ? found.label : 'Last hour';
}

/**
 * Set of data types that Chrome allows with options.origins.
 */
const ORIGIN_SUPPORTED_KEYS = new Set<DataCategoryKey>([
  'cookies',
  'localStorage',
  'indexedDB',
  'cacheStorage',
  'serviceWorkers',
  'fileSystems',
]);

/**
 * Partitions selected categories into:
 * 1. originSupported: can be passed with options.origins
 * 2. globalOnly: Chrome browsingData API requires global scope for these
 */
export function partitionCategories(categories: SelectedCategoriesMap): {
  originSupported: Partial<Record<DataCategoryKey, boolean>>;
  globalOnly: Partial<Record<DataCategoryKey, boolean>>;
} {
  const originSupported: Partial<Record<DataCategoryKey, boolean>> = {};
  const globalOnly: Partial<Record<DataCategoryKey, boolean>> = {};

  (Object.keys(categories) as DataCategoryKey[]).forEach((key) => {
    if (categories[key]) {
      if (ORIGIN_SUPPORTED_KEYS.has(key)) {
        originSupported[key] = true;
      } else {
        globalOnly[key] = true;
      }
    }
  });

  return { originSupported, globalOnly };
}

/**
 * Returns clean confirmation summary details before executing data clear.
 */
export function formatConfirmationSummary(
  scope: BrowsingDataScope,
  domain: string,
  timeRange: TimeRangeOption,
  categories: SelectedCategoriesMap
): {
  selectedCount: number;
  labels: string[];
  scopeLabel: string;
  timeRangeLabel: string;
} {
  const activeKeys = (Object.keys(categories) as DataCategoryKey[]).filter(
    (k) => categories[k]
  );

  const labels = activeKeys.map((k) => {
    const found = BROWSING_DATA_CATEGORIES.find((c) => c.key === k);
    return found ? found.label : k;
  });

  const scopeLabel =
    scope === 'this-site' ? domain || 'Current Site' : 'All Websites';

  const timeRangeLabel = getTimeRangeLabel(timeRange);

  return {
    selectedCount: activeKeys.length,
    labels,
    scopeLabel,
    timeRangeLabel,
  };
}
