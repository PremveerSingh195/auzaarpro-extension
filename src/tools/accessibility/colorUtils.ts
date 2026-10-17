export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

const NAMED_COLORS: Record<string, [number, number, number]> = {
  transparent: [0, 0, 0],
  black: [0, 0, 0],
  white: [255, 255, 255],
  red: [255, 0, 0],
  green: [0, 128, 0],
  blue: [0, 0, 255],
  yellow: [255, 255, 0],
  gray: [128, 128, 128],
  grey: [128, 128, 128],
  silver: [192, 192, 192],
  maroon: [128, 0, 0],
  purple: [128, 0, 128],
  fuchsia: [255, 0, 255],
  lime: [0, 255, 0],
  olive: [128, 128, 0],
  navy: [0, 0, 128],
  teal: [0, 128, 128],
  aqua: [0, 255, 255],
  orange: [255, 165, 0],
};

/**
 * Parse any CSS color string into normalized RGBA (0-255 for RGB, 0-1 for Alpha)
 */
export function parseCssColor(colorStr: string): RGBA | null {
  if (!colorStr) return null;
  const str = colorStr.trim().toLowerCase();

  // 1. Transparent
  if (str === 'transparent') {
    return { r: 0, g: 0, b: 0, a: 0 };
  }

  // 2. Named color
  if (NAMED_COLORS[str]) {
    const [r, g, b] = NAMED_COLORS[str];
    return { r, g, b, a: 1 };
  }

  // 3. rgb() or rgba()
  const rgbMatch = str.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (rgbMatch) {
    return {
      r: Math.min(255, Math.max(0, parseFloat(rgbMatch[1]))),
      g: Math.min(255, Math.max(0, parseFloat(rgbMatch[2]))),
      b: Math.min(255, Math.max(0, parseFloat(rgbMatch[3]))),
      a: rgbMatch[4] !== undefined ? Math.min(1, Math.max(0, parseFloat(rgbMatch[4]))) : 1,
    };
  }

  // 4. Space-separated rgb(r g b / a)
  const rgbSpaceMatch = str.match(/rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.%]+))?\s*\)/i);
  if (rgbSpaceMatch) {
    let alpha = 1;
    if (rgbSpaceMatch[4]) {
      alpha = rgbSpaceMatch[4].endsWith('%')
        ? parseFloat(rgbSpaceMatch[4]) / 100
        : parseFloat(rgbSpaceMatch[4]);
    }
    return {
      r: Math.min(255, Math.max(0, parseFloat(rgbSpaceMatch[1]))),
      g: Math.min(255, Math.max(0, parseFloat(rgbSpaceMatch[2]))),
      b: Math.min(255, Math.max(0, parseFloat(rgbSpaceMatch[3]))),
      a: Math.min(1, Math.max(0, alpha)),
    };
  }

  // 5. Hex #RGB, #RGBA, #RRGGBB, #RRGGBBAA
  if (str.startsWith('#')) {
    const hex = str.slice(1);
    if (hex.length === 3) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
        a: 1,
      };
    }
    if (hex.length === 4) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
        a: parseInt(hex[3] + hex[3], 16) / 255,
      };
    }
    if (hex.length === 6) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: 1,
      };
    }
    if (hex.length === 8) {
      return {
        r: parseInt(hex.slice(0, 2), 16),
        g: parseInt(hex.slice(2, 4), 16),
        b: parseInt(hex.slice(4, 6), 16),
        a: parseInt(hex.slice(6, 8), 16) / 255,
      };
    }
  }

  // 6. hsl / hsla
  const hslMatch = str.match(/hsla?\(\s*([\d.]+)(?:deg)?\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (hslMatch) {
    const h = parseFloat(hslMatch[1]) % 360;
    const s = parseFloat(hslMatch[2]) / 100;
    const l = parseFloat(hslMatch[3]) / 100;
    const a = hslMatch[4] !== undefined ? parseFloat(hslMatch[4]) : 1;
    const [r, g, b] = hslToRgb(h, s, l);
    return { r, g, b, a };
  }

  return null;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;

  if (h >= 0 && h < 60) {
    [r, g, b] = [c, x, 0];
  } else if (h >= 60 && h < 120) {
    [r, g, b] = [x, c, 0];
  } else if (h >= 120 && h < 180) {
    [r, g, b] = [0, c, x];
  } else if (h >= 180 && h < 240) {
    [r, g, b] = [0, x, c];
  } else if (h >= 240 && h < 300) {
    [r, g, b] = [x, 0, c];
  } else {
    [r, g, b] = [c, 0, x];
  }

  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

/**
 * Composite top RGBA over bottom RGBA (Alpha compositing)
 */
export function compositeColors(top: RGBA, bottom: RGBA): RGBA {
  const a = top.a + bottom.a * (1 - top.a);
  if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };

  const r = Math.round((top.r * top.a + bottom.r * bottom.a * (1 - top.a)) / a);
  const g = Math.round((top.g * top.a + bottom.g * bottom.a * (1 - top.a)) / a);
  const b = Math.round((top.b * top.a + bottom.b * bottom.a * (1 - top.a)) / a);

  return {
    r: Math.min(255, Math.max(0, r)),
    g: Math.min(255, Math.max(0, g)),
    b: Math.min(255, Math.max(0, b)),
    a: Math.min(1, Math.max(0, a)),
  };
}

/**
 * Compute official WCAG 2.1/2.2 relative luminance
 * https://www.w3.org/WAI/GL/wiki/Relative_luminance
 */
export function getRelativeLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

/**
 * Compute contrast ratio between two colors (L1 + 0.05) / (L2 + 0.05)
 */
export function getContrastRatio(c1: RGBA, c2: RGBA): number {
  const l1 = getRelativeLuminance(c1.r, c1.g, c1.b);
  const l2 = getRelativeLuminance(c2.r, c2.g, c2.b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Format RGBA as #RRGGBB hex
 */
export function toHex(c: RGBA): string {
  const r = Math.round(c.r).toString(16).padStart(2, '0');
  const g = Math.round(c.g).toString(16).padStart(2, '0');
  const b = Math.round(c.b).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`.toUpperCase();
}

/**
 * Resolve effective background color by traversing through ancestor chain
 * and blending semi-transparent layers.
 */
export function resolveEffectiveBackground(el: Element): {
  color: RGBA;
  isUnverified: boolean;
} {
  const layers: RGBA[] = [];
  let curr: Element | null = el;
  let hasGradientOrImage = false;

  while (curr && curr !== document.documentElement) {
    try {
      const style = window.getComputedStyle(curr);
      if (style.display === 'none' || style.visibility === 'hidden') {
        break;
      }

      // Check for gradient or background image
      if (style.backgroundImage && style.backgroundImage !== 'none') {
        hasGradientOrImage = true;
      }

      const parsed = parseCssColor(style.backgroundColor);
      if (parsed && parsed.a > 0.01) {
        layers.unshift(parsed); // bottom-most first
        if (parsed.a >= 0.99) {
          // Found opaque layer, no need to look higher
          break;
        }
      }
    } catch {
      break;
    }
    curr = curr.parentElement;
  }

  // Base background (default to body background or pure white)
  let baseColor: RGBA = { r: 255, g: 255, b: 255, a: 1 };
  try {
    const bodyStyle = window.getComputedStyle(document.body);
    const bodyBg = parseCssColor(bodyStyle.backgroundColor);
    if (bodyBg && bodyBg.a > 0.1) {
      baseColor = bodyBg;
    }
  } catch {}

  let blended = baseColor;
  for (const layer of layers) {
    blended = compositeColors(layer, blended);
  }

  return {
    color: blended,
    isUnverified: hasGradientOrImage,
  };
}

/**
 * Calculate recommended accessible foreground color that meets targetRatio against background
 */
export function getRecommendedColor(fg: RGBA, bg: RGBA, targetRatio: number): string {
  const currentRatio = getContrastRatio(fg, bg);
  if (currentRatio >= targetRatio) {
    return toHex(fg);
  }

  const bgLum = getRelativeLuminance(bg.r, bg.g, bg.b);

  // If background is bright, darken foreground; if background is dark, lighten foreground
  const shouldDarken = bgLum > 0.3;

  let bestColor = fg;
  let bestRatio = currentRatio;

  // Step towards pure black (if darkening) or pure white (if lightening)
  for (let step = 1; step <= 25; step++) {
    const factor = step / 25;
    const target = shouldDarken ? 0 : 255;
    const testColor: RGBA = {
      r: Math.round(fg.r + (target - fg.r) * factor),
      g: Math.round(fg.g + (target - fg.g) * factor),
      b: Math.round(fg.b + (target - fg.b) * factor),
      a: 1,
    };

    const ratio = getContrastRatio(testColor, bg);
    if (ratio >= targetRatio) {
      return toHex(testColor);
    }
    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestColor = testColor;
    }
  }

  return shouldDarken ? '#000000' : '#FFFFFF';
}
