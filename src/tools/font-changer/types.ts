export type FontCategory =
  | 'sans'
  | 'serif'
  | 'mono'
  | 'display'
  | 'script'
  | 'local';

export type ApplyTarget =
  | 'full-page'
  | 'headings'
  | 'paragraphs'
  | 'buttons'
  | 'links'
  | 'code'
  | 'custom-element';

export interface FontItem {
  name: string;
  category: FontCategory;
  fallback: string;
  isLocal?: boolean;
}
