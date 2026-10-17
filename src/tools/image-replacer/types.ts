export interface ImageReplacement {
  id: string;
  selector: string;
  displaySelector: string;
  originalSrc: string;
  originalSrcset?: string;
  replacementSrc: string;
  sourceType: 'local' | 'url';
  label: string;
  dimensions?: { width: number; height: number };
  timestamp: number;
  isBackground?: boolean;
}

export interface SelectedImageInfo {
  element: HTMLElement;
  selector: string;
  displaySelector: string;
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  renderedWidth: number;
  renderedHeight: number;
  isBackground: boolean;
}
