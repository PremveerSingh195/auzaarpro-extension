export type ReaderTheme = 'light' | 'sepia' | 'dark';
export type ReaderFont = 'serif' | 'sans' | 'mono';
export type ReaderSize = 'S' | 'M' | 'L' | 'XL';
export type ReaderWidth = 'Narrow' | 'Wide';

export interface ArticleData {
  title: string;
  byline: string | null;
  publishedTime: string | null;
  formattedDate: string | null;
  siteName: string | null;
  featuredImage: string | null;
  contentHtml: string;
  textContent: string;
  wordCount: number;
  readingTimeMinutes: number;
  url: string;
  hasSubstantialContent: boolean;
}

export interface ReaderPreferences {
  theme: ReaderTheme;
  font: ReaderFont;
  size: ReaderSize;
  width: ReaderWidth;
}

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = {
  theme: 'light',
  font: 'serif',
  size: 'M',
  width: 'Narrow',
};
