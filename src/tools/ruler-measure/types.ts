export type MeasureMode = 'element' | 'rectangle' | 'distance';

export interface Measurement {
  id: string;
  type: MeasureMode;
  width?: number;
  height?: number;
  x: number;
  y: number;
  selector?: string;
  distance?: number;
  angle?: number;
  deltaX?: number;
  deltaY?: number;
  x2?: number;
  y2?: number;
  timestamp: number;
}

export type GridSize = 20 | 50 | 100;

export interface GridConfig {
  enabled: boolean;
  size: GridSize;
}
