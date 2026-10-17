export interface TrackedEdit {
  id: string;
  element: HTMLElement;
  selector: string;
  tagName: string;
  originalText: string;
  newText: string;
  timestamp: number;
}

export type EditorMode = 'editing' | 'paused';
