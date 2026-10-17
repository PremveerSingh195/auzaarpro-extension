export type ImageType = 'image' | 'favicon' | 'svg' | 'background';
export type SizeFilter = 'all' | 'small' | 'medium' | 'large';

export interface ExtractedImage {
  id: string;
  src: string;
  type: ImageType;
  alt: string;
  title?: string;
  width: number;
  height: number;
  sizeCategory: 'small' | 'medium' | 'large';
  filename: string;
  format: string;
  fileSizeBytes?: number;
  dataUrl?: string;
  element?: Element | null;
}

export interface ImageFilterState {
  searchQuery: string;
  typeFilter: 'all' | ImageType;
  sizeFilter: SizeFilter;
}