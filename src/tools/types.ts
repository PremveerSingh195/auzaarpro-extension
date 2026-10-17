export type ToolCategory = 'Capture' | 'Design' | 'Inspect' | 'Code' | 'Productivity';

export interface ToolBoxTool {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  accentColor: string;
  status: 'active' | 'coming-soon';
  badge?: string;
  shortcut?: string;
}

export type AuzaarTool = ToolBoxTool;
