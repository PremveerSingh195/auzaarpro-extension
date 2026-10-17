export type SeoAuditStatus = 'pass' | 'warning' | 'fail' | 'info';
export type SeoCategory = 'content' | 'social' | 'images' | 'links' | 'tech';

export interface SeoCheckItem {
  id: string;
  category: SeoCategory;
  title: string;
  status: SeoAuditStatus;
  details: string;
  recommendation?: string;
}

export interface HeadingItem {
  tag: string;
  text: string;
  level: number;
}

export interface ImageAuditItem {
  src: string;
  alt: string;
  hasAlt: boolean;
  isMissingAlt: boolean;
  naturalWidth?: number;
  naturalHeight?: number;
}

export interface LinkAuditItem {
  href: string;
  text: string;
  isInternal: boolean;
  isExternal: boolean;
  isEmpty: boolean;
  isNofollow: boolean;
}

export interface StructuredDataItem {
  type: string;
  raw: any;
}

export interface SeoPageData {
  title: string;
  titleLength: number;
  description: string;
  descriptionLength: number;
  canonical: string;
  canonicalMatches: boolean;
  robots: string;
  viewport: string;
  lang: string;
  charset: string;
  author: string;
  keywords: string;
  headings: HeadingItem[];
  headingCounts: {
    h1: number;
    h2: number;
    h3: number;
    h4: number;
    h5: number;
    h6: number;
  };
  totalWords: number;
  readingTimeMinutes: number;
  topKeywords: { word: string; count: number }[];
  openGraph: Record<string, string>;
  twitter: Record<string, string>;
  images: ImageAuditItem[];
  imageStats: {
    total: number;
    withAlt: number;
    missingAlt: number;
  };
  links: LinkAuditItem[];
  linkStats: {
    total: number;
    internal: number;
    external: number;
    emptyText: number;
    nofollow: number;
  };
  structuredData: StructuredDataItem[];
  favicon: string;
  domain: string;
  url: string;
  protocol: string;
}

export interface SeoAuditResult {
  overallScore: number;
  passedCount: number;
  warningsCount: number;
  failedCount: number;
  infoCount: number;
  checks: SeoCheckItem[];
  pageData: SeoPageData;
}

export type SeoTab = 'audit' | 'content' | 'social' | 'images' | 'links' | 'tech';
export type SeoAuditFilter = 'all' | 'fail' | 'warning' | 'pass' | 'info';
