export interface SideValues {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface BoxModelValues {
  margin: SideValues;
  border: SideValues;
  padding: SideValues;
  content: {
    width: number;
    height: number;
  };
  rect: {
    top: number;
    left: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
  };
}

export interface LayoutProperty {
  label: string;
  value: string;
}

export interface HierarchyItem {
  el: Element;
  selector: string;
  tagName: string;
  width: number;
  height: number;
}

export interface InspectedLayoutElement {
  el: Element;
  selector: string;
  boxModel: BoxModelValues;
  properties: LayoutProperty[];
  parents: HierarchyItem[];
  children: HierarchyItem[];
}
