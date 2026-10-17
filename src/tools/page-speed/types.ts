export type MetricStatus = 'good' | 'needs-work' | 'poor';

export interface PerformanceMetric {
  id: string;
  label: string;
  value: string;
  numericValue: number;
  unit: string;
  status: MetricStatus;
}

export type ResourceCategory = 'other' | 'script' | 'css' | 'iframe' | 'xhr' | 'image';

export interface ResourceCategorySummary {
  category: ResourceCategory;
  label: string;
  color: string;
  count: number;
  totalBytes: number;
}

export interface ResourceItem {
  id: string;
  name: string;
  displayName: string;
  category: ResourceCategory;
  sizeBytes: number;
  durationMs: number;
  startTimeMs: number;
}

export type ResourceSortMode = 'largest' | 'slowest' | 'earliest';

export interface PageWeightStats {
  domNodes: number;
  stylesheets: number;
  iframes: number;
  scripts: number;
  images: number;
  jsHeapUsedMb?: number;
  jsHeapTotalMb?: number;
}

export interface PageSpeedAuditData {
  metrics: {
    ttfb: PerformanceMetric;
    fcp: PerformanceMetric;
    lcp: PerformanceMetric;
    cls: PerformanceMetric;
    domContentLoaded: PerformanceMetric;
    load: PerformanceMetric;
  };
  totalResourcesCount: number;
  totalResourcesBytes: number;
  resourceBreakdown: Record<ResourceCategory, ResourceCategorySummary>;
  topResources: ResourceItem[];
  pageWeight: PageWeightStats;
  url: string;
  timestamp: number;
}
