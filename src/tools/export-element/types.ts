export interface ExtractedElementData {
  tagName: string;
  selector: string;
  title: string;
  html: string;
  css: string;
  externalCssUrls: string[];
  dimensions: {
    width: number;
    height: number;
  };
  elementCount: number;
  timestamp: number;
}

export interface ExportOptions {
  includeInherited: boolean;
  includeCentering: boolean;
  includeWebFonts: boolean;
}
