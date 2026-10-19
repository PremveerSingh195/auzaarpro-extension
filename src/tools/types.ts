export type ToolCategory = 'Capture' | 'Design' | 'Inspect' | 'Code' | 'Productivity';

export type UseCaseCategory =
  | 'Developer Tools'
  | 'SEO & Website Analysis'
  | 'Web Scraping & Data Extraction'
  | 'Design & Visual Tools'
  | 'Accessibility & Reading'
  | 'Reddit & Social Media'
  | 'Productivity & Organization'
  | 'Content & Export'
  | 'Browser Utilities'
  | 'AI Tools';

export interface ToolBoxTool {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  useCaseCategory?: UseCaseCategory;
  accentColor: string;
  status: 'active' | 'coming-soon';
  badge?: string;
  shortcut?: string;
}

export type AuzaarTool = ToolBoxTool;
