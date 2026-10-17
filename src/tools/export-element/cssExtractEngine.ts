import { ExtractedElementData, ExportOptions } from './types';

/**
 * Extracts matched CSS rules, computed inheritances, and clean HTML
 * from any targeted DOM element for CodePen export.
 */
export function extractElementStyles(
  target: Element,
  options: ExportOptions = {
    includeInherited: true,
    includeCentering: true,
    includeWebFonts: true,
  }
): ExtractedElementData {
  const allElements = [target, ...Array.from(target.querySelectorAll('*'))];
  const matchedRules = new Set<string>();
  const keyframeRules = new Set<string>();
  const fontFaceRules = new Set<string>();
  const animationsUsed = new Set<string>();

  // 1. Traverse document stylesheets to find all matching CSS rules
  try {
    for (let i = 0; i < document.styleSheets.length; i++) {
      const sheet = document.styleSheets[i];
      try {
        const rules = sheet.cssRules || sheet.rules;
        if (!rules) continue;
        processRules(rules, allElements, matchedRules, keyframeRules, fontFaceRules, animationsUsed);
      } catch {
        // Cross-origin stylesheet access blocked by browser CORS policy
      }
    }
  } catch (err) {
    console.warn('[Auzaar Pro] Error accessing stylesheets:', err);
  }

  // 2. Extract external stylesheet links (e.g. Google Fonts, Font Awesome)
  const externalCssUrls: string[] = [];
  if (options.includeWebFonts) {
    const linkTags = document.querySelectorAll('link[rel="stylesheet"]');
    linkTags.forEach((link) => {
      const href = link.getAttribute('href');
      if (href) {
        if (
          href.includes('fonts.googleapis.com') ||
          href.includes('fonts.cdnfonts.com') ||
          href.includes('typekit.net') ||
          href.includes('font-awesome') ||
          href.includes('fontawesome') ||
          href.includes('cdn.jsdelivr.net')
        ) {
          try {
            const absoluteUrl = new URL(href, window.location.href).href;
            if (!externalCssUrls.includes(absoluteUrl)) {
              externalCssUrls.push(absoluteUrl);
            }
          } catch {}
        }
      }
    });
  }

  // 3. Extract CSS variables used by target or declared on :root / html / body
  const cssVariables: string[] = [];
  try {
    const rootStyles = getComputedStyle(document.documentElement);
    // Find all custom properties defined in matched rules or root
    const varPattern = /var\((--[a-zA-Z0-9_-]+)/g;
    const usedVars = new Set<string>();

    matchedRules.forEach((rule) => {
      let match;
      while ((match = varPattern.exec(rule)) !== null) {
        usedVars.add(match[1]);
      }
    });

    if (usedVars.size > 0) {
      usedVars.forEach((v) => {
        const val = rootStyles.getPropertyValue(v).trim();
        if (val) {
          cssVariables.push(`  ${v}: ${val};`);
        }
      });
    }
  } catch {}

  // 4. Inherited base styling (font-family, colors, box-sizing)
  const targetComputed = window.getComputedStyle(target);
  const inheritedStyles: string[] = [];

  if (options.includeInherited) {
    const fontFamily = targetComputed.fontFamily;
    const color = targetComputed.color;
    if (fontFamily) inheritedStyles.push(`  font-family: ${fontFamily};`);
    if (color) inheritedStyles.push(`  color: ${color};`);
  }

  // 5. Assemble final CSS
  const cssParts: string[] = [];

  // Reset & Canvas centering
  if (options.includeCentering) {
    // Detect page background color or fallback to sleek dark
    const bodyBg = window.getComputedStyle(document.body).backgroundColor;
    const isDarkBg = bodyBg && bodyBg !== 'transparent' && bodyBg !== 'rgba(0, 0, 0, 0)' ? bodyBg : '#0f172a';

    cssParts.push(`/* ── Auzaar Pro CodePen Canvas Reset ── */
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  padding: 32px;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: ${isDarkBg};
${inheritedStyles.join('\n')}
}`);
  }

  // Font-face rules
  if (fontFaceRules.size > 0) {
    cssParts.push(`/* ── Web Fonts ── */\n` + Array.from(fontFaceRules).join('\n\n'));
  }

  // CSS Variables
  if (cssVariables.length > 0) {
    cssParts.push(`/* ── Extracted CSS Variables ── */\n:root {\n${cssVariables.join('\n')}\n}`);
  }

  // Matched CSS rules
  if (matchedRules.size > 0) {
    cssParts.push(`/* ── Component Matched Styles (${matchedRules.size} rules) ── */\n` + Array.from(matchedRules).join('\n\n'));
  } else {
    // If no external rules matched (e.g. cross-origin sheets), provide computed style block for target
    cssParts.push(`/* ── Computed Core Styles ── */
.${getSelectorClassName(target)} {
  display: ${targetComputed.display};
  position: ${targetComputed.position !== 'static' ? targetComputed.position : 'relative'};
  background: ${targetComputed.background};
  color: ${targetComputed.color};
  padding: ${targetComputed.padding};
  margin: ${targetComputed.margin};
  border: ${targetComputed.border};
  border-radius: ${targetComputed.borderRadius};
  box-shadow: ${targetComputed.boxShadow !== 'none' ? targetComputed.boxShadow : 'none'};
}`);
  }

  // Matched Keyframe animations
  if (keyframeRules.size > 0) {
    cssParts.push(`/* ── Keyframe Animations ── */\n` + Array.from(keyframeRules).join('\n\n'));
  }

  const finalCss = cssParts.join('\n\n');

  // 6. Clean and format HTML
  const cleanHtml = extractCleanHtml(target);

  // 7. Generate element title / selector
  const selector = generateElementSelector(target);
  const tagName = target.tagName.toLowerCase();
  const title = `Exported ${tagName}${target.classList.length ? '.' + target.classList[0] : ''} · Auzaar Pro`;

  const rect = target.getBoundingClientRect();

  return {
    tagName,
    selector,
    title,
    html: cleanHtml,
    css: finalCss,
    externalCssUrls,
    dimensions: {
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
    elementCount: allElements.length,
    timestamp: Date.now(),
  };
}

/**
 * Recursively inspects CSS rules and captures rules matching our elements
 */
function processRules(
  rules: CSSRuleList,
  elements: Element[],
  matchedRules: Set<string>,
  keyframeRules: Set<string>,
  fontFaceRules: Set<string>,
  animationsUsed: Set<string>
) {
  for (let i = 0; i < rules.length; i++) {
    const rule = rules[i];

    // Standard CSS Style Rule
    if (rule instanceof CSSStyleRule) {
      const selectorText = rule.selectorText;
      if (!selectorText) continue;

      // Ignore Auzaar Pro rules or chrome extension internals
      if (selectorText.includes('tool-box') || selectorText.includes('toolbox') || selectorText.includes('auzaar') || selectorText.includes('antigravity')) {
        continue;
      }

      // Check if selector matches any of our elements
      const selectors = selectorText.split(',');
      let isMatch = false;

      for (const sel of selectors) {
        const cleanSel = cleanSelector(sel.trim());
        if (!cleanSel) continue;

        try {
          for (const el of elements) {
            if (el.matches(cleanSel) || el.querySelector(cleanSel)) {
              isMatch = true;
              break;
            }
          }
        } catch {
          // In case of unsupported pseudo-selectors
        }

        if (isMatch) break;
      }

      if (isMatch) {
        matchedRules.add(rule.cssText);

        // Track any animation referenced
        const animName = rule.style.animationName || rule.style.animation;
        if (animName && animName !== 'none') {
          animName.split(',').forEach((name) => {
            const clean = name.trim().split(' ')[0];
            if (clean && clean !== 'none') animationsUsed.add(clean);
          });
        }
      }
    }
    // Media Queries & Supports
    else if (rule instanceof CSSMediaRule || rule instanceof CSSSupportsRule) {
      const subRules: CSSRuleList = (rule as any).cssRules;
      if (subRules) {
        const subMatched = new Set<string>();
        processRules(subRules, elements, subMatched, keyframeRules, fontFaceRules, animationsUsed);
        if (subMatched.size > 0) {
          const condition = (rule as CSSMediaRule).conditionText || (rule as any).media?.mediaText || '';
          matchedRules.add(`@media ${condition} {\n  ${Array.from(subMatched).join('\n  ')}\n}`);
        }
      }
    }
    // Keyframes
    else if (rule instanceof CSSKeyframesRule) {
      if (animationsUsed.has(rule.name)) {
        keyframeRules.add(rule.cssText);
      }
    }
    // Font Face
    else if (rule instanceof CSSFontFaceRule) {
      fontFaceRules.add(rule.cssText);
    }
  }
}

/**
 * Strips pseudo-elements and pseudo-classes like :hover, ::before, :focus to test base DOM match
 */
function cleanSelector(selector: string): string {
  return selector
    .replace(/::?(?:before|after|placeholder|selection|first-letter|first-line)/gi, '')
    .replace(/:(?:hover|focus|focus-visible|focus-within|active|visited|checked|disabled|enabled)/gi, '')
    .trim();
}

/**
 * Clones and cleans up HTML content
 */
function extractCleanHtml(target: Element): string {
  const clone = target.cloneNode(true) as HTMLElement;

  // Remove scripts, iframes, and tool-box attributes
  clone.querySelectorAll('script, noscript').forEach((el) => el.remove());
  clone.querySelectorAll('*').forEach((el) => {
    // Strip any data-toolbox or data-auzaar attributes
    Array.from(el.attributes).forEach((attr) => {
      if (attr.name.startsWith('data-toolbox') || attr.name.startsWith('toolbox') || attr.name.startsWith('data-auzaar') || attr.name.startsWith('auzaar')) {
        el.removeAttribute(attr.name);
      }
    });
  });

  // Strip attributes from root clone
  Array.from(clone.attributes).forEach((attr) => {
    if (attr.name.startsWith('data-toolbox') || attr.name.startsWith('toolbox') || attr.name.startsWith('data-auzaar') || attr.name.startsWith('auzaar')) {
      clone.removeAttribute(attr.name);
    }
  });

  return formatHtml(clone.outerHTML);
}

/**
 * Simple clean formatter for outer HTML
 */
function formatHtml(html: string): string {
  let formatted = '';
  let indent = 0;
  const tab = '  ';

  // Basic regex tokenization for tags and text
  const tokens = html.replace(/>\s*</g, '><').split(/(?=<)|(?<=>)/);

  for (const token of tokens) {
    if (!token.trim()) continue;

    if (token.startsWith('</')) {
      indent = Math.max(0, indent - 1);
      formatted += tab.repeat(indent) + token.trim() + '\n';
    } else if (token.startsWith('<') && !token.endsWith('/>') && !isSelfClosingTag(token)) {
      formatted += tab.repeat(indent) + token.trim() + '\n';
      indent++;
    } else {
      formatted += tab.repeat(indent) + token.trim() + '\n';
    }
  }

  return formatted.trim();
}

function isSelfClosingTag(tag: string): boolean {
  return /<(?:img|input|br|hr|meta|link|source|track|wbr|area|base|col|embed|param)/i.test(tag);
}

function generateElementSelector(el: Element): string {
  const tag = el.tagName.toLowerCase();
  if (el.id) return `${tag}#${el.id}`;
  if (el.classList.length > 0) {
    return `${tag}.${Array.from(el.classList).slice(0, 2).join('.')}`;
  }
  return tag;
}

function getSelectorClassName(el: Element): string {
  if (el.classList.length > 0) {
    return el.classList[0];
  }
  return el.tagName.toLowerCase();
}

/**
 * Submits the prefilled data to CodePen's POST define API in a new browser tab
 */
export function exportToCodePen(data: {
  title: string;
  html: string;
  css: string;
  externalCssUrls?: string[];
}): void {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = 'https://codepen.io/pen/define';
  form.target = '_blank';
  form.rel = 'noopener noreferrer';
  form.style.display = 'none';

  const payload = {
    title: data.title || 'Exported Element · Auzaar Pro',
    description: `Exported from ${window.location.hostname} via Auzaar Pro Developer Toolbar`,
    tags: ['auzaar-pro', 'component', 'ui-element'],
    html: data.html,
    css: data.css,
    js: '',
    css_external: data.externalCssUrls?.join(';') || '',
    head: '<meta name="viewport" content="width=device-width, initial-scale=1">',
    editors: '110', // HTML + CSS panels open, JS closed
    layout: 'left',
  };

  const input = document.createElement('input');
  input.type = 'hidden';
  input.name = 'data';
  input.value = JSON.stringify(payload);

  form.appendChild(input);
  document.body.appendChild(form);

  form.submit();

  setTimeout(() => {
    form.remove();
  }, 1000);
}
