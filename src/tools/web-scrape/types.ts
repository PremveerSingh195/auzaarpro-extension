export type PatternType = 'table' | 'list' | 'feed' | 'grid';

export interface ScrapedColumn {
  id: string;
  name: string;
  type: 'text' | 'url' | 'image' | 'number';
  preview?: string;
  selected?: boolean;
  selector?: string;
  sourceAttr?: 'text' | 'href' | 'src';
  elementIndex?: number;
}

export interface ScrapedRow {
  [columnId: string]: string;
}

export interface DetectedPattern {
  type: PatternType;
  typeName: string;
  count: number;
  selector: string;
  elements: Element[];
  columnNames: string[];
  columns: ScrapedColumn[];
  sampleData: ScrapedRow[];
}

export interface ScrapedDataset {
  url: string;
  hostname: string;
  pageTitle: string;
  patternType: PatternType;
  typeName: string;
  columns: ScrapedColumn[];
  rows: ScrapedRow[];
  timestamp: number;
  formattedDate: string;
}

export type ScrapeToolView = 'idle' | 'detecting' | 'selected' | 'scrolling' | 'results';
export type ScrapeDepth = 'this-page' | 'auto-scroll' | 'next-pages';