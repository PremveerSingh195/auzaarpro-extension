export interface DeletedElement {
  id: string;
  selector: string;
  displaySelector: string;
  displayText: string;
  tagName: string;
  timestamp: number;
  isHidden: boolean; // true = removed/hidden, false = temporarily revealed for preview
  originalDisplay?: string;
}

export interface DeletePreset {
  id: string;
  name: string;
  items: DeletedElement[];
  createdAt: number;
}

export interface HoveredElementInfo {
  element: HTMLElement;
  boundingRect: DOMRect;
  selector: string;
  displaySelector: string;
  displayText: string;
  tagName: string;
}
