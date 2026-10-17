export type CaptureMode = 'visible' | 'area' | 'fullPage' | 'element';

export type CaptureFormat = 'png' | 'jpeg' | 'webp';

export interface CaptureSettings {
  format: CaptureFormat;
  quality: number; // 0.3 - 1.0 (default 0.9)
  delaySeconds: number; // 0, 3, 5
}

export interface CaptureProgress {
  currentSlice: number;
  totalSlices: number;
  percentage: number;
  statusText: string;
}

export interface CaptureResult {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  format: CaptureFormat;
  timestamp: number;
  sourceUrl: string;
  pageTitle: string;
}

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}
