export type OutlineTarget =
  | 'all'
  | 'headings'
  | 'paragraphs'
  | 'blocks'
  | 'text'
  | 'media'
  | 'forms'
  | 'tables'
  | 'custom';

export interface OutlineTargetOption {
  id: OutlineTarget;
  label: string;
  subtext: string;
  selector: string;
}

export interface OutlineConfig {
  target: OutlineTarget;
  customSelector: string;
  color: string;
  opacity: number; // 0 - 100
  width: number; // in px
  isActive: boolean;
}

export interface PageOutlineHeading {
  id: string;
  level: number; // 1 to 6
  text: string;
  selector: string;
  element: HTMLElement;
  isSkipped: boolean;
  skippedFrom?: number;
}

export interface PageOutlineLandmark {
  id: string;
  tag: string;
  role?: string;
  label: string;
  selector: string;
  element: HTMLElement;
}

export interface PageStructureReport {
  headings: PageOutlineHeading[];
  landmarks: PageOutlineLandmark[];
  totalHeadings: number;
  headingCountByLevel: Record<number, number>;
  skippedLevelCount: number;
  missingH1: boolean;
  multipleH1: boolean;
  totalLandmarks: number;
  totalImages: number;
  totalLinks: number;
  totalForms: number;
  totalTables: number;
}
