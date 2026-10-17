import { PatternConfig, PatternPreset, PatternType } from './types';

export const DEFAULT_PATTERN_CONFIG: PatternConfig = {
  pattern: 'grid',
  patternColor: '#a78bfa',
  backgroundColor: '#0c0c0e',
  size: 2,
  spacing: 18,
  opacity: 0.5,
};

export const PATTERN_PRESETS: PatternPreset[] = [
  {
    id: 'graph-paper',
    name: 'Graph paper',
    config: {
      pattern: 'grid',
      patternColor: '#93c5fd',
      backgroundColor: '#ffffff',
      size: 1,
      spacing: 20,
      opacity: 0.7,
    },
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    config: {
      pattern: 'grid',
      patternColor: '#38bdf8',
      backgroundColor: '#0d1b2a',
      size: 1,
      spacing: 20,
      opacity: 0.45,
    },
  },
  {
    id: 'ticker-tape',
    name: 'Ticker tape',
    config: {
      pattern: 'diagonal',
      patternColor: '#f59e0b',
      backgroundColor: '#18181b',
      size: 10,
      spacing: 22,
      opacity: 0.9,
    },
  },
  {
    id: 'stippled',
    name: 'Stippled',
    config: {
      pattern: 'dots',
      patternColor: '#e2e8f0',
      backgroundColor: '#09090b',
      size: 2,
      spacing: 12,
      opacity: 0.5,
    },
  },
  {
    id: 'lattice',
    name: 'Lattice',
    config: {
      pattern: 'grid',
      patternColor: '#84cc16',
      backgroundColor: '#0c0c0e',
      size: 2,
      spacing: 28,
      opacity: 0.85,
    },
  },
  {
    id: 'stitched',
    name: 'Stitched',
    config: {
      pattern: 'crosshatch',
      patternColor: '#f43f5e',
      backgroundColor: '#0c0c0e',
      size: 1,
      spacing: 16,
      opacity: 0.7,
    },
  },
];

const RANDOM_PALETTES = [
  { patternColor: '#38bdf8', backgroundColor: '#090d16' },
  { patternColor: '#a78bfa', backgroundColor: '#0f0e17' },
  { patternColor: '#f43f5e', backgroundColor: '#140c10' },
  { patternColor: '#10b981', backgroundColor: '#061712' },
  { patternColor: '#f59e0b', backgroundColor: '#181206' },
  { patternColor: '#ec4899', backgroundColor: '#120a13' },
  { patternColor: '#84cc16', backgroundColor: '#0d140a' },
  { patternColor: '#06b6d4', backgroundColor: '#07161b' },
  { patternColor: '#6366f1', backgroundColor: '#0b0c1c' },
  { patternColor: '#e2e8f0', backgroundColor: '#1e293b' },
];

const PATTERN_TYPES: PatternType[] = [
  'dots',
  'grid',
  'lines',
  'diagonal',
  'checker',
  'crosshatch',
  'plus',
  'polka',
];

export function getRandomPatternConfig(): PatternConfig {
  const palette = RANDOM_PALETTES[Math.floor(Math.random() * RANDOM_PALETTES.length)];
  const pattern = PATTERN_TYPES[Math.floor(Math.random() * PATTERN_TYPES.length)];
  const size = Math.floor(Math.random() * 6) + 1;
  const spacing = Math.floor(Math.random() * 32) + 12;
  const opacity = parseFloat((Math.random() * 0.6 + 0.3).toFixed(2));

  return {
    pattern,
    patternColor: palette.patternColor,
    backgroundColor: palette.backgroundColor,
    size,
    spacing,
    opacity,
  };
}
