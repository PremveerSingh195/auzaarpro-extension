import { CssPropertyItem, InspectedElementInfo, StyleCategory } from './types';

export const PROPERTY_CATEGORY_MAP: Record<string, StyleCategory> = {
  // Typography
  'font-family': 'typography',
  'font-size': 'typography',
  'font-weight': 'typography',
  'font-style': 'typography',
  'line-height': 'typography',
  'letter-spacing': 'typography',
  'text-align': 'typography',
  'text-decoration': 'typography',
  'text-transform': 'typography',
  '-webkit-font-smoothing': 'typography',
  'white-space': 'typography',
  'word-break': 'typography',

  // Colors
  'color': 'colors',
  'background-color': 'colors',
  'background': 'colors',
  'border-color': 'colors',
  'accent-color': 'colors',
  'caret-color': 'colors',

  // Box Model
  'box-sizing': 'box-model',
  'width': 'box-model',
  'height': 'box-model',
  'max-width': 'box-model',
  'max-height': 'box-model',
  'min-width': 'box-model',
  'min-height': 'box-model',
  'margin': 'box-model',
  'margin-top': 'box-model',
  'margin-right': 'box-model',
  'margin-bottom': 'box-model',
  'margin-left': 'box-model',
  'padding': 'box-model',
  'padding-top': 'box-model',
  'padding-right': 'box-model',
  'padding-bottom': 'box-model',
  'padding-left': 'box-model',
  'border': 'box-model',
  'border-width': 'box-model',
  'border-style': 'box-model',
  'border-radius': 'box-model',
  'overflow': 'box-model',

  // Layout
  'display': 'layout',
  'position': 'layout',
  'top': 'layout',
  'right': 'layout',
  'bottom': 'layout',
  'left': 'layout',
  'z-index': 'layout',
  'flex-direction': 'layout',
  'flex-wrap': 'layout',
  'justify-content': 'layout',
  'align-items': 'layout',
  'align-content': 'layout',
  'gap': 'layout',
  'grid-template-columns': 'layout',
  'grid-template-rows': 'layout',

  // Effects
  'opacity': 'effects',
  'box-shadow': 'effects',
  'transform': 'effects',
  'transition': 'effects',
  'filter': 'effects',
  'backdrop-filter': 'effects',

  // Pointer / Interaction
  'cursor': 'pointer',
  'pointer-events': 'pointer',
  'user-select': 'pointer',
  'outline': 'interaction',
  'outline-offset': 'interaction',
  'touch-action': 'interaction',
  'scroll-behavior': 'interaction',
};

// Default prominent properties to inspect and display
export const DEFAULT_INSPECT_PROPERTIES = [
  '-webkit-font-smoothing',
  'box-sizing',
  'color',
  'display',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'text-align',
  'background-color',
  'border-radius',
  'padding',
  'margin',
  'cursor',
];

/**
 * Generate a short, readable CSS selector for an element
 */
export function getElementSelector(el: Element): string {
  const tagName = el.tagName.toLowerCase();
  if (el.id) {
    return `${tagName}#${el.id}`;
  }
  const validClasses = Array.from(el.classList).filter(
    (c) => !c.startsWith('auzaar-') && !c.includes(':') && !c.includes('[')
  );
  if (validClasses.length > 0) {
    return `${tagName}.${validClasses.slice(0, 2).join('.')}`;
  }
  return tagName;
}

/**
 * Extract inspected info and property list from a live DOM element
 */
export function extractElementInfo(el: Element): InspectedElementInfo {
  const rect = el.getBoundingClientRect();
  const tagName = el.tagName.toLowerCase();
  const selector = getElementSelector(el);
  const originalStyle = el.getAttribute('style') || '';
  const computed = window.getComputedStyle(el);

  const propMap = new Map<string, CssPropertyItem>();

  // 1. Gather all default prominent properties
  for (const prop of DEFAULT_INSPECT_PROPERTIES) {
    const val = computed.getPropertyValue(prop);
    if (val && val !== 'initial') {
      propMap.set(prop, {
        name: prop,
        value: val.trim(),
        category: PROPERTY_CATEGORY_MAP[prop] || 'all',
        enabled: true,
      });
    }
  }

  // 2. Also inspect inline styles if present
  if (el instanceof HTMLElement && el.style) {
    for (let i = 0; i < el.style.length; i++) {
      const propName = el.style[i];
      const inlineVal = el.style.getPropertyValue(propName);
      if (inlineVal) {
        propMap.set(propName, {
          name: propName,
          value: inlineVal.trim(),
          category: PROPERTY_CATEGORY_MAP[propName] || 'all',
          enabled: true,
          isCustom: true,
        });
      }
    }
  }

  // Convert map to list sorted by property name
  const properties = Array.from(propMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  return {
    el,
    tagName,
    selector,
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    originalStyle,
    properties,
  };
}

/**
 * Format CSS code block for the "Edited CSS" section
 */
export function generateCssCode(selector: string, properties: CssPropertyItem[]): string {
  const enabledProps = properties.filter((p) => p.enabled && p.value);
  if (enabledProps.length === 0) {
    return `${selector} {\n}`;
  }

  const lines = enabledProps.map((p) => `  ${p.name}: ${p.value};`);
  return `${selector} {\n${lines.join('\n')}\n}`;
}

/**
 * Apply a live CSS property change directly to the inspected element
 */
export function applyLiveStyle(el: Element, property: string, value: string): void {
  if (el instanceof HTMLElement) {
    try {
      el.style.setProperty(property, value);
    } catch (err) {
      console.warn('[Auzaar Pro] Failed to set style:', property, value, err);
    }
  }
}

/**
 * Remove a style property directly from the inspected element
 */
export function removeLiveStyle(el: Element, property: string): void {
  if (el instanceof HTMLElement) {
    try {
      el.style.removeProperty(property);
    } catch (err) {
      console.warn('[Auzaar Pro] Failed to remove style:', property, err);
    }
  }
}

/**
 * Reset element back to its original inline styles
 */
export function resetElementStyles(el: Element, originalStyle: string): void {
  if (el instanceof HTMLElement) {
    if (!originalStyle) {
      el.removeAttribute('style');
    } else {
      el.setAttribute('style', originalStyle);
    }
  }
}

/**
 * Helper to determine if a value is a valid CSS color
 */
export function isColorValue(val: string): boolean {
  if (!val) return false;
  return (
    val.startsWith('#') ||
    val.startsWith('rgb(') ||
    val.startsWith('rgba(') ||
    val.startsWith('hsl(') ||
    val.startsWith('hsla(')
  );
}

/**
 * Helper to convert rgb/rgba string or any color string to hex for color picker input
 */
export function colorToHex(color: string): string {
  if (!color) return '#ffffff';
  if (color.startsWith('#') && (color.length === 7 || color.length === 4)) {
    return color;
  }
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (match) {
    const r = parseInt(match[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(match[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(match[3], 10).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
  }
  return '#ffffff';
}
