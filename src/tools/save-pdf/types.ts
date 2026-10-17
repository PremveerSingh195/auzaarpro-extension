export type PdfSource = 'full' | 'body' | 'reader' | 'pick';
export type PdfPaperSize = 'auto' | 'a4' | 'letter';
export type PdfOrientation = 'portrait' | 'landscape';

export interface PdfConfig {
  source: PdfSource;
  includeImages: boolean;
  stripNavFooter: boolean;
  paperSize: PdfPaperSize;
  orientation: PdfOrientation;
  marginMm: number;
  pickedSelector?: string | null;
  pickedHtml?: string | null;
}

export interface PdfDocumentData {
  title: string;
  sourceUrl: string;
  formattedTimestamp: string;
  filename: string;
  contentHtml: string;
  rawText: string;
}

export const DEFAULT_PDF_CONFIG: PdfConfig = {
  source: 'body',
  includeImages: true,
  stripNavFooter: true,
  paperSize: 'auto',
  orientation: 'portrait',
  marginMm: 16,
  pickedSelector: null,
  pickedHtml: null,
};
