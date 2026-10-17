export type StyleCategory =
  | 'all'
  | 'pointer'
  | 'interaction'
  | 'typography'
  | 'colors'
  | 'box-model'
  | 'effects'
  | 'layout'
  | 'raw';

export interface CssPropertyItem {
  name: string;
  value: string;
  category: StyleCategory;
  enabled: boolean;
  isCustom?: boolean;
}

export interface InspectedElementInfo {
  el: Element;
  tagName: string;
  selector: string;
  width: number;
  height: number;
  originalStyle: string;
  properties: CssPropertyItem[];
}
