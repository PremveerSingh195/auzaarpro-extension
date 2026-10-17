export type PatternType =
  | 'dots'
  | 'grid'
  | 'lines'
  | 'diagonal'
  | 'checker'
  | 'crosshatch'
  | 'plus'
  | 'polka';

export interface PatternConfig {
  pattern: PatternType;
  patternColor: string;
  backgroundColor: string;
  size: number;
  spacing: number;
  opacity: number;
}

export interface PatternCssProperties {
  backgroundColor: string;
  backgroundImage: string;
  backgroundSize: string;
  backgroundPosition: string;
}

export interface PatternPreset {
  id: string;
  name: string;
  config: PatternConfig;
}
