export type ColorFormat = 'HEX' | 'RGB' | 'RGBA' | 'HSL' | 'HSLA';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface PickedColor {
  id: string;
  hex: string;
  rgb: RgbColor;
  hsl: HslColor;
  alpha: number;
  timestamp: number;
}

// Convert HEX string to RGB
export function hexToRgb(hex: string): RgbColor {
  let clean = hex.replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean.split('').map((c) => c + c).join('');
  }
  const num = parseInt(clean, 16);
  if (isNaN(num)) return { r: 0, g: 0, b: 0 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

// Convert RGB to HEX
export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (val: number) => Math.max(0, Math.min(255, Math.round(val)));
  const toHex = (val: number) => clamp(val).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

// Convert RGB to HSL
export function rgbToHsl(r: number, g: number, b: number): HslColor {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = (gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0);
        break;
      case gNorm:
        h = (bNorm - rNorm) / d + 2;
        break;
      case bNorm:
        h = (rNorm - gNorm) / d + 4;
        break;
    }
    h = h / 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

// Create a PickedColor object from a hex string
export function createPickedColor(hexStr: string, alpha: number = 1): PickedColor {
  let hex = hexStr.toLowerCase();
  if (!hex.startsWith('#')) hex = `#${hex}`;
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  return {
    id: `color-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    hex,
    rgb,
    hsl,
    alpha,
    timestamp: Date.now(),
  };
}

// Format a color according to active format
export function formatColorString(color: PickedColor, format: ColorFormat): string {
  const { r, g, b } = color.rgb;
  const { h, s, l } = color.hsl;
  const a = color.alpha ?? 1;

  switch (format) {
    case 'HEX':
      return color.hex;
    case 'RGB':
      return `rgb(${r}, ${g}, ${b})`;
    case 'RGBA':
      return `rgba(${r}, ${g}, ${b}, ${a})`;
    case 'HSL':
      return `hsl(${h}, ${s}%, ${l}%)`;
    case 'HSLA':
      return `hsla(${h}, ${s}%, ${l}%, ${a})`;
    default:
      return color.hex;
  }
}

// Calculate relative luminance for WCAG contrast
export function getLuminance(r: number, g: number, b: number): number {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

// Return '#000000' or '#ffffff' text color depending on background contrast
export function getContrastTextColor(r: number, g: number, b: number): string {
  const lum = getLuminance(r, g, b);
  // Threshold around 0.38 provides strong, comfortable legibility
  return lum > 0.38 ? '#0f172a' : '#ffffff';
}
