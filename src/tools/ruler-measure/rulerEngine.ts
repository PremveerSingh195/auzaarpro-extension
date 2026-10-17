import { Measurement } from './types';

/**
 * Extracts a compact, readable selector string matching the UI screenshots
 * (e.g. "li.ListItem-n...", "p.Paragraph-k...", "div.flex.item...")
 */
export function getElementCompactSelector(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const id = el.id ? `#${el.id}` : '';
  
  // Extract up to 2 representative class names, excluding internal auzaar classes
  const classes = Array.from(el.classList)
    .filter((c) => !c.startsWith('auzaar-'))
    .slice(0, 2)
    .join('.');

  let full = `${tag}${id}${classes ? '.' + classes : ''}`;
  if (full.length > 20) {
    return full.slice(0, 17) + '...';
  }
  return full;
}

/**
 * Calculates euclidean distance, angle in degrees, and delta X/Y
 */
export function calculateDistance(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): { distance: number; angle: number; deltaX: number; deltaY: number } {
  const deltaX = Math.abs(x2 - x1);
  const deltaY = Math.abs(y2 - y1);
  const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
  const radians = Math.atan2(y2 - y1, x2 - x1);
  const angle = Math.round((radians * 180) / Math.PI);
  return {
    distance: Math.round(distance),
    angle: angle >= 0 ? angle : angle + 360,
    deltaX: Math.round(deltaX),
    deltaY: Math.round(deltaY),
  };
}

/**
 * Formats a measurement into a clean string for clipboard copying
 */
export function formatMeasurementForClipboard(m: Measurement): string {
  if (m.type === 'distance') {
    return `${m.distance} px (Angle: ${m.angle}°, ΔX: ${m.deltaX}px, ΔY: ${m.deltaY}px) from (${m.x}, ${m.y}) to (${m.x2}, ${m.y2})`;
  }
  if (m.type === 'rectangle') {
    return `${m.width} × ${m.height} px at (${m.x}, ${m.y}) · Area: ${((m.width || 0) * (m.height || 0)).toLocaleString()} px²`;
  }
  return `${m.width} × ${m.height} px (${m.selector || 'element'}) at (${m.x}, ${m.y})`;
}
