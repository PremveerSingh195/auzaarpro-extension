export interface FontUsage {
  family: string;
  cleanFamily: string;
  elementCount: number;
  elements: Element[];
  sizes: number[];
  weights: number[];
  lineHeights: string[];
  isWebFont?: boolean;
}

export interface FontsScanResult {
  totalFonts: number;
  totalTextElements: number;
  fonts: FontUsage[];
  timestamp: number;
}
