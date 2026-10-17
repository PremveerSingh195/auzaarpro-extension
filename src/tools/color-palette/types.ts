export type ColorUsageType = 'Text' | 'Background' | 'Border' | 'Outline' | 'Fill' | 'Stroke';

export interface ExtractedColor {
  hex: string;
  rgb: string;
  hsl: string;
  alpha: number;
  count: number;
  types: ColorUsageType[];
  typeCounts: Record<ColorUsageType, number>;
  elements: Element[];
  isDark: boolean;
}

export interface PaletteScanResult {
  totalColors: number;
  totalOccurrences: number;
  colors: ExtractedColor[];
  typeCounts: Record<ColorUsageType | 'All', number>;
  timestamp: number;
}
