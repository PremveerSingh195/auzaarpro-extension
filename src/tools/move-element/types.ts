export interface MovedElement {
  id: string;
  selector: string;
  displaySelector: string;
  displayText: string;
  tagName: string;
  x: number;
  y: number;
  originalTransform: string;
  originalPosition?: string;
  originalDisplay?: string;
  originalZIndex?: string;
  timestamp: number;
}

export interface SelectedElementInfo {
  element: HTMLElement;
  selector: string;
  displaySelector: string;
  displayText: string;
  tagName: string;
  currentX: number;
  currentY: number;
  initialX: number;
  initialY: number;
  boundingRect: DOMRect;
  originalTransform: string;
  isApplied: boolean;
}

export type MoveDirection = 'up' | 'down' | 'left' | 'right';
