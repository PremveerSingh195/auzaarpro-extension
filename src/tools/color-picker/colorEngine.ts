import { PickedColor, ColorFormat, createPickedColor, formatColorString, getContrastTextColor } from './types';

// 1. Pick Color using native window.EyeDropper API
export async function pickColorWithEyeDropper(): Promise<string | null> {
  if (typeof window !== 'undefined' && (window as any).EyeDropper) {
    try {
      const eyeDropper = new (window as any).EyeDropper();
      const result = await eyeDropper.open();
      if (result?.sRGBHex) {
        return result.sRGBHex;
      }
    } catch (err: any) {
      // User pressed Esc or cancelled
      if (err?.name === 'AbortError') {
        return null;
      }
      console.warn('[Auzaar Pro] EyeDropper error:', err);
    }
  }
  return null;
}

// 2. Fallback: In-Page Loupe Canvas Pixel Picker
export function pickColorFromCanvas(
  dataUrl: string,
  clientX: number,
  clientY: number
): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);

        ctx.drawImage(img, 0, 0);

        // Account for devicePixelRatio
        const dpr = window.devicePixelRatio || 1;
        const x = Math.round(clientX * dpr);
        const y = Math.round(clientY * dpr);

        const pixel = ctx.getImageData(x, y, 1, 1).data;
        const toHex = (n: number) => n.toString(16).padStart(2, '0');
        const hex = `#${toHex(pixel[0])}${toHex(pixel[1])}${toHex(pixel[2])}`;
        resolve(hex);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

// Helper: Normalize rgb(...) or rgba(...) string to hex
function parseCssColorToHex(colorStr: string): string | null {
  if (!colorStr || colorStr === 'transparent' || colorStr === 'inherit' || colorStr === 'initial') {
    return null;
  }

  // Already hex
  if (colorStr.startsWith('#')) {
    let clean = colorStr.slice(1);
    if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
    if (clean.length === 6) return `#${clean.toLowerCase()}`;
    return null;
  }

  // rgb/rgba
  const rgbMatch = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (rgbMatch) {
    const r = parseInt(rgbMatch[1], 10);
    const g = parseInt(rgbMatch[2], 10);
    const b = parseInt(rgbMatch[3], 10);
    const a = rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1;
    if (a < 0.05) return null; // Ignore nearly invisible elements
    const toHex = (n: number) => n.toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  return null;
}

// 3. Auto-Detect Page Colors (Magic Wand Feature)
export function extractPagePalette(): PickedColor[] {
  const colorFrequency = new Map<string, number>();

  try {
    const elements = document.querySelectorAll(
      'body, div, header, footer, nav, section, article, main, aside, h1, h2, h3, h4, p, a, button, span, svg, path'
    );

    elements.forEach((el) => {
      // Don't scan Auzaar Pro's own UI elements
      if (
        el.id?.includes('tool-box') ||
        el.id?.includes('toolbox') ||
        el.id?.includes('auzaar') ||
        el.getAttribute('data-toolbox') ||
        el.getAttribute('data-auzaar') ||
        el.closest('tool-box-root, auzaar-pro-root, #auzaar-host')
      ) {
        return;
      }

      try {
        const style = window.getComputedStyle(el);
        const candidates = [
          style.backgroundColor,
          style.color,
          style.borderColor,
          el.getAttribute('fill'),
          el.getAttribute('stroke'),
        ];

        candidates.forEach((cand) => {
          if (!cand) return;
          const hex = parseCssColorToHex(cand);
          if (hex) {
            colorFrequency.set(hex, (colorFrequency.get(hex) || 0) + 1);
          }
        });
      } catch {}
    });
  } catch (err) {
    console.warn('[Auzaar Pro] Failed to scan page colors:', err);
  }

  // Sort by frequency, exclude extreme common unstyled colors if we have brand colors
  const sorted = Array.from(colorFrequency.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([hex]) => hex);

  // Take top 8 distinct colors
  return sorted.slice(0, 8).map((hex) => createPickedColor(hex));
}

// 4. Export as Text
export function exportPaletteAsText(colors: PickedColor[], format: ColorFormat): void {
  if (colors.length === 0) return;
  const lines = colors.map((c) => formatColorString(c, format));
  const content = lines.join('\n');

  // Also copy to clipboard
  navigator.clipboard?.writeText(content).catch(() => {});

  // Trigger file download
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `palette-${format.toLowerCase()}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// 5. Export as JSON
export function exportPaletteAsJson(colors: PickedColor[], format: ColorFormat): void {
  if (colors.length === 0) return;
  const data = colors.map((c) => ({
    hex: c.hex,
    rgb: `rgb(${c.rgb.r}, ${c.rgb.g}, ${c.rgb.b})`,
    hsl: `hsl(${c.hsl.h}, ${c.hsl.s}%, ${c.hsl.l}%)`,
    formatted: formatColorString(c, format),
    timestamp: c.timestamp,
  }));

  const content = JSON.stringify(data, null, 2);
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `palette.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// 6. Export as PNG Color Swatch
export function exportPaletteAsPng(colors: PickedColor[], format: ColorFormat): void {
  if (colors.length === 0) return;

  const cardWidth = 360;
  const cardHeight = 68;
  const gap = 12;
  const padding = 20;
  const headerHeight = 50;

  const totalWidth = cardWidth + padding * 2;
  const totalHeight = padding * 2 + headerHeight + colors.length * (cardHeight + gap);

  const canvas = document.createElement('canvas');
  canvas.width = totalWidth;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background dark gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, totalHeight);
  bgGrad.addColorStop(0, '#14151a');
  bgGrad.addColorStop(1, '#0e0f12');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, totalWidth, totalHeight);

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('Auzaar Pro Palette', padding, padding + 22);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`${colors.length} colors · Format: ${format}`, padding, padding + 40);

  // Draw swatches
  colors.forEach((color, i) => {
    const y = padding + headerHeight + i * (cardHeight + gap);
    const radius = 12;

    // Card background
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(padding, y, cardWidth, cardHeight, radius);
    ctx.fillStyle = color.hex;
    ctx.fill();

    // Subtle inner shadow / border
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.stroke();

    // Label
    const text = formatColorString(color, format);
    const textColor = getContrastTextColor(color.rgb.r, color.rgb.g, color.rgb.b);
    ctx.fillStyle = textColor;
    ctx.font = 'bold 18px "SF Mono", "JetBrains Mono", Consolas, monospace';
    ctx.fillText(text, padding + 22, y + 40);
    ctx.restore();
  });

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `palette.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 'image/png');
}

// 7. Copy single color to clipboard with fallback
export async function copyColorText(text: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    return true;
  } catch {
    return false;
  }
}
