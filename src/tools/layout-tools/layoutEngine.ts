import {
  BoxModelValues,
  HierarchyItem,
  InspectedLayoutElement,
  LayoutProperty,
  SideValues,
} from './types';

/**
 * Builds a clean, developer-friendly selector: tagName.class1.class2
 */
export function getElementSelector(el: Element): string {
  const tagName = el.tagName.toLowerCase();
  if (el.id) {
    return `${tagName}#${el.id}`;
  }

  const validClasses = Array.from(el.classList).filter(
    (c) =>
      !c.startsWith('auzaar-') &&
      !c.includes(':') &&
      !c.includes('/') &&
      !c.includes('[') &&
      !c.includes('(')
  );

  if (validClasses.length > 0) {
    return `${tagName}.${validClasses.slice(0, 3).join('.')}`;
  }

  // If only special Tailwind classes exist (e.g. items-center, flex, etc.)
  const allValid = Array.from(el.classList).filter((c) => !c.startsWith('auzaar-'));
  if (allValid.length > 0) {
    return `${tagName}.${allValid.slice(0, 2).join('.')}`;
  }

  return tagName;
}

/**
 * Extracts box model metrics: margin, border, padding, and content dimensions
 */
export function extractBoxModel(el: Element): BoxModelValues {
  const style = window.getComputedStyle(el);
  const rect = el.getBoundingClientRect();

  const parseSide = (
    topVal: string,
    rightVal: string,
    bottomVal: string,
    leftVal: string
  ): SideValues => ({
    top: Math.round(parseFloat(topVal) || 0),
    right: Math.round(parseFloat(rightVal) || 0),
    bottom: Math.round(parseFloat(bottomVal) || 0),
    left: Math.round(parseFloat(leftVal) || 0),
  });

  const margin = parseSide(
    style.marginTop,
    style.marginRight,
    style.marginBottom,
    style.marginLeft
  );

  const border = parseSide(
    style.borderTopWidth,
    style.borderRightWidth,
    style.borderBottomWidth,
    style.borderLeftWidth
  );

  const padding = parseSide(
    style.paddingTop,
    style.paddingRight,
    style.paddingBottom,
    style.paddingLeft
  );

  const contentWidth = Math.max(
    0,
    Math.round(rect.width - border.left - border.right - padding.left - padding.right)
  );
  const contentHeight = Math.max(
    0,
    Math.round(rect.height - border.top - border.bottom - padding.top - padding.bottom)
  );

  return {
    margin,
    border,
    padding,
    content: {
      width: contentWidth,
      height: contentHeight,
    },
    rect: {
      top: Math.round(rect.top * 10) / 10,
      left: Math.round(rect.left * 10) / 10,
      right: Math.round(rect.right * 10) / 10,
      bottom: Math.round(rect.bottom * 10) / 10,
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
  };
}

/**
 * Extracts key layout properties (display, position, flex/grid properties, etc.)
 */
export function extractLayoutProperties(el: Element): LayoutProperty[] {
  const style = window.getComputedStyle(el);
  const props: LayoutProperty[] = [];

  const display = style.display || 'inline';
  props.push({ label: 'display', value: display });

  const position = style.position || 'static';
  props.push({ label: 'position', value: position });

  const zIndex = style.zIndex && style.zIndex !== 'auto' ? style.zIndex : '—';
  props.push({ label: 'z-index', value: zIndex });

  const overflow = style.overflow || 'visible';
  props.push({ label: 'overflow', value: overflow });

  if (display.includes('flex')) {
    props.push({ label: 'flex-direction', value: style.flexDirection || 'row' });
    props.push({ label: 'justify-content', value: style.justifyContent || 'normal' });
    props.push({ label: 'align-items', value: style.alignItems || 'normal' });
    props.push({ label: 'flex-wrap', value: style.flexWrap || 'nowrap' });
  } else if (display.includes('grid')) {
    if (style.gridTemplateColumns && style.gridTemplateColumns !== 'none') {
      props.push({ label: 'grid-template-columns', value: style.gridTemplateColumns });
    }
    if (style.gap && style.gap !== 'normal') {
      props.push({ label: 'gap', value: style.gap });
    }
    props.push({ label: 'justify-content', value: style.justifyContent || 'normal' });
    props.push({ label: 'align-items', value: style.alignItems || 'normal' });
  }

  props.push({ label: 'font-size', value: style.fontSize || '16px' });
  props.push({ label: 'line-height', value: style.lineHeight || 'normal' });

  return props;
}

/**
 * Extracts parent hierarchy chain from immediate parent up to body
 */
export function extractParents(el: Element): HierarchyItem[] {
  const parents: HierarchyItem[] = [];
  let current: Element | null = el.parentElement;

  while (current && current !== document.documentElement) {
    if (!current.closest('tool-box-root, auzaar-pro-root')) {
      const r = current.getBoundingClientRect();
      parents.push({
        el: current,
        selector: getElementSelector(current),
        tagName: current.tagName.toLowerCase(),
        width: Math.round(r.width),
        height: Math.round(r.height),
      });
    }
    current = current.parentElement;
  }

  return parents;
}

/**
 * Extracts immediate children
 */
export function extractChildren(el: Element): HierarchyItem[] {
  const children: HierarchyItem[] = [];
  const list = Array.from(el.children);

  for (const child of list) {
    if (!child.closest('tool-box-root, auzaar-pro-root')) {
      const r = child.getBoundingClientRect();
      children.push({
        el: child,
        selector: getElementSelector(child),
        tagName: child.tagName.toLowerCase(),
        width: Math.round(r.width),
        height: Math.round(r.height),
      });
    }
  }

  return children;
}

/**
 * Extracts complete layout information for an element
 */
export function extractLayoutInfo(el: Element): InspectedLayoutElement {
  return {
    el,
    selector: getElementSelector(el),
    boxModel: extractBoxModel(el),
    properties: extractLayoutProperties(el),
    parents: extractParents(el),
    children: extractChildren(el),
  };
}
