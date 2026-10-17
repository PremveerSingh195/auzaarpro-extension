export type IndentType = '2sp' | '4sp' | 'minify';

export type ViewMode = 'tree' | 'text';

export interface JsonParseError {
  message: string;
  line?: number;
  column?: number;
}

export interface JsonStats {
  valid: boolean;
  keysCount: number;
  linesCount: number;
  charsCount: number;
  bytesCount: number;
  depth: number;
}
