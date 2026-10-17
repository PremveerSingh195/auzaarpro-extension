/**
 * Table Capture Types & Interfaces
 */

export type TableExportFormat = 'csv' | 'tsv' | 'json' | 'markdown';

export interface CapturedTable {
  id: string;
  index: number;
  displayName: string;
  selector: string;
  rowCount: number;
  colCount: number;
  headers: string[];
  rows: string[][];
  caption?: string;
  className?: string;
  idAttr?: string;
}

export interface TableCaptureConfig {
  selectedFormat: TableExportFormat;
  autoDetectDynamic: boolean;
}

export const DEFAULT_TABLE_CAPTURE_CONFIG: TableCaptureConfig = {
  selectedFormat: 'csv',
  autoDetectDynamic: true,
};
