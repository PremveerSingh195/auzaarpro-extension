/**
 * Sticky Notes Types & Palette Configuration
 */

export type StickyColor = 'yellow' | 'pink' | 'green' | 'blue' | 'purple' | 'white';

export type StickyFilterScope = 'site' | 'page';

export interface StickyNote {
  id: string;
  domain: string;
  pathname: string;
  text: string;
  color: StickyColor;
  x: number;
  y: number;
  width: number;
  height: number;
  createdAt: number;
  updatedAt: number;
}

export interface StickyColorConfig {
  id: StickyColor;
  name: string;
  swatch: string;
  bg: string;
  border: string;
  text: string;
  headerBg: string;
  badgeBg: string;
  badgeBorder: string;
}

export const STICKY_COLORS: Record<StickyColor, StickyColorConfig> = {
  yellow: {
    id: 'yellow',
    name: 'Yellow',
    swatch: '#fef08a',
    bg: '#fef9c3',
    border: '#facc15',
    text: '#1e293b',
    headerBg: 'rgba(250, 204, 21, 0.25)',
    badgeBg: 'rgba(250, 204, 21, 0.2)',
    badgeBorder: 'rgba(250, 204, 21, 0.5)',
  },
  pink: {
    id: 'pink',
    name: 'Pink',
    swatch: '#fbcfe8',
    bg: '#fdf2f8',
    border: '#f472b6',
    text: '#1e293b',
    headerBg: 'rgba(244, 114, 182, 0.25)',
    badgeBg: 'rgba(244, 114, 182, 0.2)',
    badgeBorder: 'rgba(244, 114, 182, 0.5)',
  },
  green: {
    id: 'green',
    name: 'Green',
    swatch: '#bbf7d0',
    bg: '#f0fdf4',
    border: '#4ade80',
    text: '#1e293b',
    headerBg: 'rgba(74, 222, 128, 0.25)',
    badgeBg: 'rgba(74, 222, 128, 0.2)',
    badgeBorder: 'rgba(74, 222, 128, 0.5)',
  },
  blue: {
    id: 'blue',
    name: 'Blue',
    swatch: '#bfdbfe',
    bg: '#eff6ff',
    border: '#60a5fa',
    text: '#1e293b',
    headerBg: 'rgba(96, 165, 250, 0.25)',
    badgeBg: 'rgba(96, 165, 250, 0.2)',
    badgeBorder: 'rgba(96, 165, 250, 0.5)',
  },
  purple: {
    id: 'purple',
    name: 'Purple',
    swatch: '#e9d5ff',
    bg: '#faf5ff',
    border: '#c084fc',
    text: '#1e293b',
    headerBg: 'rgba(192, 132, 252, 0.25)',
    badgeBg: 'rgba(192, 132, 252, 0.2)',
    badgeBorder: 'rgba(192, 132, 252, 0.5)',
  },
  white: {
    id: 'white',
    name: 'White',
    swatch: '#f1f5f9',
    bg: '#ffffff',
    border: '#cbd5e1',
    text: '#1e293b',
    headerBg: 'rgba(203, 213, 225, 0.35)',
    badgeBg: 'rgba(255, 255, 255, 0.2)',
    badgeBorder: 'rgba(255, 255, 255, 0.4)',
  },
};

export const COLOR_ORDER: StickyColor[] = ['yellow', 'pink', 'green', 'blue', 'purple', 'white'];
