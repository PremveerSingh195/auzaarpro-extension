import {
  A11yAuditResult,
  A11yIssue,
  IssueCategory,
  WcagStandard,
  ScoreBreakdown,
  ContrastData,
  FixSuggestion,
} from './types';
import { WCAG_CRITERIA } from './wcagRules';
import {
  parseCssColor,
  resolveEffectiveBackground,
  getContrastRatio,
  toHex,
  getRecommendedColor,
} from './colorUtils';

/**
 * Generate human-readable CSS selector for an element
 */
export function getElementSelector(el: Element): string {
  const tagName = el.tagName.toLowerCase();
  if (el.id) {
    return `${tagName}#${el.id}`;
  }

  const validClasses = Array.from(el.classList).filter(
    (c) =>
      !c.startsWith('auzaar-') &&
      !c.startsWith('tool-box-') &&
      !c.includes(':') &&
      !c.includes('/') &&
      !c.includes('[') &&
      !c.includes('(')
  );

  if (validClasses.length > 0) {
    return `${tagName}.${validClasses.slice(0, 2).join('.')}`;
  }

  return tagName;
}

/**
 * Check if an element is inside Auzaar Pro extension UI
 */
function isExtensionElement(el: Element): boolean {
  return !!el.closest('tool-box-root, auzaar-pro-root, #tool-box-mount, #auzaar-pro-mount');
}

/**
 * Check if an element is hidden via CSS or HTML attributes
 */
function isElementHidden(el: Element): boolean {
  if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') {
    return true;
  }
  try {
    const style = window.getComputedStyle(el);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      parseFloat(style.opacity) === 0
    ) {
      return true;
    }
  } catch {}
  return false;
}

/**
 * Get accessible name of an element according to AccName 1.2
 */
export function getAccessibleName(el: Element): string {
  // 1. aria-labelledby
  const labelledBy = el.getAttribute('aria-labelledby');
  if (labelledBy) {
    const names = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent?.trim() || '')
      .filter(Boolean);
    if (names.length > 0) return names.join(' ');
  }

  // 2. aria-label
  const ariaLabel = el.getAttribute('aria-label');
  if (ariaLabel && ariaLabel.trim()) {
    return ariaLabel.trim();
  }

  // 3. Native image alt
  if (el instanceof HTMLImageElement && el.alt) {
    return el.alt.trim();
  }

  // 4. Input with label for
  if (el.id && (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement)) {
    const label = document.querySelector(`label[for="${el.id}"]`);
    if (label && label.textContent?.trim()) {
      return label.textContent.trim();
    }
  }

  // 5. Wrapping label
  const parentLabel = el.closest('label');
  if (parentLabel && parentLabel.textContent?.trim()) {
    // Exclude input's own text if needed
    return parentLabel.textContent.trim();
  }

  // 6. Child image alt
  const childImg = el.querySelector('img[alt]');
  if (childImg && childImg.getAttribute('alt')?.trim()) {
    return childImg.getAttribute('alt')!.trim();
  }

  // 7. Child SVG with <title> or aria-label
  const childSvg = el.querySelector('svg');
  if (childSvg) {
    if (childSvg.getAttribute('aria-label')) {
      return childSvg.getAttribute('aria-label')!.trim();
    }
    const titleEl = childSvg.querySelector('title');
    if (titleEl && titleEl.textContent?.trim()) {
      return titleEl.textContent.trim();
    }
  }

  // 8. Element text content
  const text = (el.textContent || '').trim();
  if (text) return text;

  // 9. Title attribute fallback
  const title = el.getAttribute('title');
  if (title && title.trim()) return title.trim();

  return '';
}

/**
 * Main Accessibility Audit Engine
 */
export function runAccessibilityAudit(standard: WcagStandard = 'wcag21-aa'): A11yAuditResult {
  const issues: A11yIssue[] = [];
  const evaluatedRules = new Set<string>();
  let issueCounter = 0;

  const isAAA = standard === 'wcag22-aaa';
  const normalContrastThreshold = isAAA ? 7.0 : 4.5;
  const largeContrastThreshold = isAAA ? 4.5 : 3.0;

  const addIssue = (issue: Omit<A11yIssue, 'id'>) => {
    issueCounter++;
    evaluatedRules.add(issue.ruleId);
    issues.push({
      id: `a11y-${issueCounter}`,
      ...issue,
    });
  };

  // -------------------------------------------------------------
  // 1. Page Title & Language (WCAG 2.4.2, 3.1.1)
  // -------------------------------------------------------------
  evaluatedRules.add('page-title');
  const titleText = (document.title || '').trim();
  if (!titleText) {
    addIssue({
      ruleId: 'page-title',
      category: 'structure',
      severity: 'error',
      title: 'Missing or empty <title>',
      details: 'The document does not have a non-empty <title> element.',
      wcagCriterion: WCAG_CRITERIA['2.4.2'],
      fixSuggestion: {
        summary: 'Add a descriptive <title> to the document <head>.',
        whyItMatters: 'Screen reader users and search engines rely on page titles to identify the current page.',
        whoIsAffected: 'Screen reader users, keyboard navigators, and users with multiple tabs open.',
        beforeCode: '<head>\n  <!-- Missing title -->\n</head>',
        afterCode: '<head>\n  <title>Dashboard — My App</title>\n</head>',
        docUrl: 'https://www.w3.org/WAI/WCAG22/quickref/#page-titled',
      },
    });
  }

  evaluatedRules.add('html-lang');
  const htmlEl = document.documentElement;
  const langAttr = htmlEl.getAttribute('lang')?.trim();
  if (!langAttr) {
    addIssue({
      ruleId: 'html-lang',
      category: 'structure',
      severity: 'error',
      title: 'Missing <html> lang attribute',
      details: 'The root <html> element is missing a valid "lang" attribute (e.g. lang="en").',
      wcagCriterion: WCAG_CRITERIA['3.1.1'],
      element: htmlEl,
      selector: 'html',
      fixSuggestion: {
        summary: 'Specify the primary natural language of the document on the <html> tag.',
        whyItMatters: 'Screen readers need the lang attribute to speak in the correct accent, pronunciation, and dialect.',
        whoIsAffected: 'All screen reader and text-to-speech users.',
        beforeCode: '<html>',
        afterCode: '<html lang="en">',
        docUrl: 'https://www.w3.org/WAI/WCAG22/quickref/#language-of-page',
      },
    });
  } else if (!/^[a-z]{2,3}(-[a-z0-9]+)*$/i.test(langAttr)) {
    addIssue({
      ruleId: 'html-lang-invalid',
      category: 'structure',
      severity: 'warning',
      title: 'Invalid <html> lang attribute',
      details: `The lang attribute "${langAttr}" does not appear to be a valid BCP 47 language code.`,
      wcagCriterion: WCAG_CRITERIA['3.1.1'],
      element: htmlEl,
      selector: 'html',
      fixSuggestion: {
        summary: 'Use a standard BCP 47 language code like "en", "es", "fr", "de", or "zh-CN".',
        whyItMatters: 'An invalid language code prevents speech synthesizers from choosing the correct language profile.',
        whoIsAffected: 'Screen reader users.',
        beforeCode: `<html lang="${langAttr}">`,
        afterCode: '<html lang="en">',
      },
    });
  }

  // -------------------------------------------------------------
  // 2. Headings & Document Structure (WCAG 1.3.1, 2.4.6)
  // -------------------------------------------------------------
  evaluatedRules.add('headings');
  const headings = Array.from(
    document.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6')
  ).filter((h) => !isExtensionElement(h) && !isElementHidden(h));

  const h1s = headings.filter((h) => h.tagName.toLowerCase() === 'h1');
  if (h1s.length === 0) {
    addIssue({
      ruleId: 'heading-missing-h1',
      category: 'structure',
      severity: 'warning',
      title: 'No <h1> heading found',
      details: 'Page has no primary <h1> heading to identify the page topic.',
      wcagCriterion: WCAG_CRITERIA['2.4.6'],
      fixSuggestion: {
        summary: 'Add an <h1> heading representing the main subject of the webpage.',
        whyItMatters: 'Users who navigate by headings rely on <h1> to understand the top-level purpose of the view.',
        whoIsAffected: 'Screen reader users who press "H" or "1" to jump to main content.',
        beforeCode: '<div class="page-title">Welcome</div>',
        afterCode: '<h1>Welcome</h1>',
      },
    });
  }

  let prevHeadingLevel = 0;
  for (const h of headings) {
    const level = parseInt(h.tagName[1], 10);
    const textSnippet = (h.textContent || '').trim().slice(0, 32);

    // Empty heading check
    if (!h.textContent?.trim()) {
      addIssue({
        ruleId: 'heading-empty',
        category: 'structure',
        severity: 'error',
        title: 'Empty heading',
        details: `<${h.tagName.toLowerCase()}> heading contains no text content.`,
        wcagCriterion: WCAG_CRITERIA['2.4.6'],
        selector: getElementSelector(h),
        element: h,
        fixSuggestion: {
          summary: 'Add descriptive text to the heading or remove it if unused.',
          whyItMatters: 'Screen readers announce empty headings as blank stops in the document outline.',
          whoIsAffected: 'Screen reader users.',
          beforeCode: `<${h.tagName.toLowerCase()}></${h.tagName.toLowerCase()}>`,
          afterCode: `<${h.tagName.toLowerCase()}>Section Title</${h.tagName.toLowerCase()}>`,
        },
      });
    }

    // Skipped heading levels (e.g. h1 -> h3)
    if (prevHeadingLevel > 0 && level > prevHeadingLevel + 1) {
      addIssue({
        ruleId: 'heading-skipped',
        category: 'structure',
        severity: 'warning',
        title: 'Heading level skipped',
        details: `Heading level jumped from <h${prevHeadingLevel}> to <h${level}> at "${textSnippet || h.tagName.toLowerCase()}".`,
        wcagCriterion: WCAG_CRITERIA['1.3.1'],
        selector: getElementSelector(h),
        element: h,
        badge: `h${prevHeadingLevel} → h${level}`,
        fixSuggestion: {
          summary: `Change <h${level}> to <h${prevHeadingLevel + 1}> or adjust previous heading to maintain hierarchy.`,
          whyItMatters: 'Skipped headings confuse screen reader navigation outlines and imply missing content.',
          whoIsAffected: 'Screen reader users skimming via heading keystrokes.',
          beforeCode: `<h${prevHeadingLevel}>Parent</h${prevHeadingLevel}>\n<h${level}>Child</h${level}>`,
          afterCode: `<h${prevHeadingLevel}>Parent</h${prevHeadingLevel}>\n<h${prevHeadingLevel + 1}>Child</h${prevHeadingLevel + 1}>`,
        },
      });
    }
    prevHeadingLevel = level;
  }

  // -------------------------------------------------------------
  // 3. Landmarks (WCAG 1.3.1, 2.4.1)
  // -------------------------------------------------------------
  evaluatedRules.add('landmarks');

  // Main landmark check
  const mainLandmarks = Array.from(
    document.querySelectorAll('main, [role="main"]')
  ).filter((el) => !isExtensionElement(el));

  if (mainLandmarks.length === 0) {
    addIssue({
      ruleId: 'landmark-missing-main',
      category: 'landmarks',
      severity: 'error',
      title: 'Missing <main> landmark',
      details: 'The page has no <main> or role="main" element demarcating central content.',
      wcagCriterion: WCAG_CRITERIA['2.4.1'],
      fixSuggestion: {
        summary: 'Wrap the primary content of your document inside a <main> tag.',
        whyItMatters: 'Users can skip repetitive navigation bars directly to primary content using the "M" landmark key.',
        whoIsAffected: 'Screen reader and keyboard-only users.',
        beforeCode: '<div class="content">\n  <!-- Primary content -->\n</div>',
        afterCode: '<main id="main-content">\n  <!-- Primary content -->\n</main>',
        docUrl: 'https://www.w3.org/WAI/WCAG22/quickref/#bypass-blocks',
      },
    });
  } else if (mainLandmarks.length > 1) {
    addIssue({
      ruleId: 'landmark-multiple-main',
      category: 'landmarks',
      severity: 'warning',
      title: 'Multiple <main> landmarks',
      details: `Found ${mainLandmarks.length} <main> landmarks without unique aria-labels.`,
      wcagCriterion: WCAG_CRITERIA['1.3.1'],
      selector: getElementSelector(mainLandmarks[1]),
      element: mainLandmarks[1],
      fixSuggestion: {
        summary: 'Pages should typically contain only one visible <main> landmark.',
        whyItMatters: 'Multiple top-level main regions cause confusion regarding where primary content begins.',
        whoIsAffected: 'Screen reader navigators.',
      },
    });
  }

  // Document-level banners (header outside article, section, aside)
  const topBanners = Array.from(document.querySelectorAll('header, [role="banner"]')).filter(
    (h) => !isExtensionElement(h) && !h.closest('article, section, aside, main')
  );
  if (topBanners.length > 1) {
    addIssue({
      ruleId: 'landmark-multiple-banners',
      category: 'landmarks',
      severity: 'info',
      title: 'Multiple banner landmarks',
      details: `${topBanners.length} top-level <header> banner regions found on this page.`,
      wcagCriterion: WCAG_CRITERIA['1.3.1'],
      selector: getElementSelector(topBanners[1]),
      element: topBanners[1],
      fixSuggestion: {
        summary: 'Keep only one document-level banner landmark per page.',
        whyItMatters: 'A document should have a single primary banner landmark.',
        whoIsAffected: 'Screen reader users navigating by landmarks.',
      },
    });
  }

  // -------------------------------------------------------------
  // 4. Image Accessibility (WCAG 1.1.1)
  // -------------------------------------------------------------
  evaluatedRules.add('images');
  const images = Array.from(document.querySelectorAll<HTMLImageElement>('img')).filter(
    (img) => !isExtensionElement(img) && !isElementHidden(img)
  );

  for (const img of images) {
    const hasAlt = img.hasAttribute('alt');
    const alt = img.getAttribute('alt');
    const src = img.getAttribute('src') || '';
    const srcSnippet = src.split('/').pop()?.split('?')[0] || src.slice(0, 32);

    // Missing alt
    if (!hasAlt) {
      addIssue({
        ruleId: 'image-missing-alt',
        category: 'images',
        severity: 'error',
        title: 'Image missing alt attribute',
        details: `<img src="${srcSnippet}"> has no alt attribute.`,
        wcagCriterion: WCAG_CRITERIA['1.1.1'],
        selector: getElementSelector(img),
        element: img,
        fixSuggestion: {
          summary: 'Add a descriptive alt attribute. For purely decorative images, use alt="".',
          whyItMatters: 'Without an alt attribute, screen readers read out raw file URLs or say "unlabeled image".',
          whoIsAffected: 'Blind and low-vision users using screen readers.',
          beforeCode: `<img src="${srcSnippet}">`,
          afterCode: `<img src="${srcSnippet}" alt="Description of image">`,
          docUrl: 'https://www.w3.org/WAI/WCAG22/quickref/#non-text-content',
        },
      });
    } else if (alt === '') {
      // Empty alt is valid for decorative images! Only warn if it's inside an interactive element
      const interactiveParent = img.closest('a, button');
      if (interactiveParent) {
        const parentName = getAccessibleName(interactiveParent);
        if (!parentName) {
          addIssue({
            ruleId: 'image-empty-alt-interactive',
            category: 'images',
            severity: 'error',
            title: 'Empty alt on interactive image',
            details: `Image with alt="" is inside a <${interactiveParent.tagName.toLowerCase()}> with no other accessible text.`,
            wcagCriterion: WCAG_CRITERIA['1.1.1'],
            selector: getElementSelector(img),
            element: img,
            fixSuggestion: {
              summary: 'Add an alt attribute describing the action or target of the link/button.',
              whyItMatters: 'Users cannot determine where the link navigates or what the button activates.',
              whoIsAffected: 'Screen reader users.',
              beforeCode: `<a href="/cart"><img src="${srcSnippet}" alt=""></a>`,
              afterCode: `<a href="/cart"><img src="${srcSnippet}" alt="Shopping Cart"></a>`,
            },
          });
        }
      }
    } else if (alt) {
      // Check for unhelpful alt text (filenames or generic words)
      const trimmedAlt = alt.trim().toLowerCase();
      const isFilename = /\.(jpe?g|png|gif|svg|webp|avif|bmp)$/i.test(trimmedAlt);
      const isGeneric = /^(image|photo|picture|graphic|icon|logo|spacer|banner|placeholder|untitled)(_\d+)?$/i.test(trimmedAlt);

      if (isFilename || isGeneric) {
        addIssue({
          ruleId: 'image-unhelpful-alt',
          category: 'images',
          severity: 'warning',
          title: 'Uninformative alt text',
          details: `Alt text "${alt}" uses a filename or generic label rather than describing the content.`,
          wcagCriterion: WCAG_CRITERIA['1.1.1'],
          selector: getElementSelector(img),
          element: img,
          badge: alt,
          fixSuggestion: {
            summary: 'Replace filenames and generic terms with concise, meaningful descriptions.',
            whyItMatters: 'Generic words like "image" or "photo.jpg" do not convey the image\'s purpose or message.',
            whoIsAffected: 'Screen reader users.',
            beforeCode: `<img src="${srcSnippet}" alt="${alt}">`,
            afterCode: `<img src="${srcSnippet}" alt="Clear concise description">`,
          },
        });
      }
    }
  }

  // Inline SVGs missing label
  const svgs = Array.from(document.querySelectorAll<SVGElement>('svg')).filter(
    (svg) => !isExtensionElement(svg) && !isElementHidden(svg)
  );
  for (const svg of svgs) {
    const isDecorative = svg.getAttribute('aria-hidden') === 'true' || svg.getAttribute('role') === 'presentation';
    if (isDecorative) continue;

    const hasLabel = svg.getAttribute('aria-label') || svg.getAttribute('aria-labelledby') || svg.querySelector('title');
    const isInteractive = !!svg.closest('button, a');

    if (!hasLabel && !isInteractive) {
      const rect = svg.getBoundingClientRect();
      if (rect.width > 24 && rect.height > 24) {
        addIssue({
          ruleId: 'svg-missing-accessible-name',
          category: 'images',
          severity: 'warning',
          title: 'SVG missing accessible name',
          details: 'Meaningful <svg> has no <title>, aria-label, or aria-hidden="true".',
          wcagCriterion: WCAG_CRITERIA['1.1.1'],
          selector: getElementSelector(svg),
          element: svg,
          fixSuggestion: {
            summary: 'Add a <title> element or aria-label, or mark decorative SVGs with aria-hidden="true".',
            whyItMatters: 'Stand-alone inline SVGs without labels cannot be understood by screen readers.',
            whoIsAffected: 'Screen reader users.',
            beforeCode: '<svg ...>...</svg>',
            afterCode: '<svg aria-label="Search" role="img" ...>...</svg>',
          },
        });
      }
    }
  }

  // -------------------------------------------------------------
  // 5. Buttons & Links (WCAG 4.1.2, 2.4.4)
  // -------------------------------------------------------------
  evaluatedRules.add('buttons-links');
  const buttons = Array.from(
    document.querySelectorAll<HTMLButtonElement | HTMLElement>('button, [role="button"]')
  ).filter((btn) => !isExtensionElement(btn) && !isElementHidden(btn));

  for (const btn of buttons) {
    const name = getAccessibleName(btn);
    if (!name) {
      addIssue({
        ruleId: 'button-empty',
        category: 'labels',
        severity: 'error',
        title: 'Button without accessible name',
        details: 'Button has no visible text, aria-label, or accessible name.',
        wcagCriterion: WCAG_CRITERIA['4.1.2'],
        selector: getElementSelector(btn),
        element: btn,
        fixSuggestion: {
          summary: 'Add text inside the button or provide an aria-label.',
          whyItMatters: 'Screen readers announce unlabelled buttons simply as "button", giving no clue what it does.',
          whoIsAffected: 'Screen reader and voice control users.',
          beforeCode: '<button><svg ...></svg></button>',
          afterCode: '<button aria-label="Close dialog"><svg ...></svg></button>',
          docUrl: 'https://www.w3.org/WAI/WCAG22/quickref/#name-role-value',
        },
      });
    }
  }

  const links = Array.from(
    document.querySelectorAll<HTMLAnchorElement>('a[href]')
  ).filter((a) => !isExtensionElement(a) && !isElementHidden(a));

  for (const link of links) {
    const name = getAccessibleName(link);
    if (!name) {
      addIssue({
        ruleId: 'link-empty',
        category: 'navigation',
        severity: 'error',
        title: 'Empty link',
        details: 'Link has an href attribute but no accessible text or label.',
        wcagCriterion: WCAG_CRITERIA['4.1.2'],
        selector: getElementSelector(link),
        element: link,
        fixSuggestion: {
          summary: 'Provide visible text or an aria-label explaining link destination.',
          whyItMatters: 'Screen reader link lists will present this as an empty or unannounced link.',
          whoIsAffected: 'Screen reader users.',
          beforeCode: '<a href="/help"></a>',
          afterCode: '<a href="/help">Help & Documentation</a>',
        },
      });
    } else {
      // Check for generic link text
      const genericRegex = /^(click here|read more|learn more|more|link|here|view|details|go)$/i;
      if (genericRegex.test(name.trim())) {
        addIssue({
          ruleId: 'link-ambiguous-text',
          category: 'navigation',
          severity: 'warning',
          title: 'Ambiguous link text',
          details: `Link text "${name}" is ambiguous out of context.`,
          wcagCriterion: WCAG_CRITERIA['2.4.4'],
          selector: getElementSelector(link),
          element: link,
          badge: name,
          fixSuggestion: {
            summary: 'Provide descriptive link text indicating the specific destination.',
            whyItMatters: 'Users browsing by link lists cannot tell where "Read more" or "Click here" leads.',
            whoIsAffected: 'Screen reader users navigating via link lists.',
            beforeCode: '<a href="/pricing">Read more</a>',
            afterCode: '<a href="/pricing">Read more about our pricing plans</a>',
            docUrl: 'https://www.w3.org/WAI/WCAG22/quickref/#link-purpose-in-context',
          },
        });
      }
    }
  }

  // -------------------------------------------------------------
  // 6. Form Controls & Labels (WCAG 3.3.2, 4.1.2)
  // -------------------------------------------------------------
  evaluatedRules.add('form-labels');
  const formControls = Array.from(
    document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), select, textarea'
    )
  ).filter((ctrl) => !isExtensionElement(ctrl) && !isElementHidden(ctrl));

  for (const ctrl of formControls) {
    const hasAriaLabel = ctrl.hasAttribute('aria-label') || ctrl.hasAttribute('aria-labelledby');
    const hasParentLabel = !!ctrl.closest('label');
    const hasIdLabel = ctrl.id && !!document.querySelector(`label[for="${ctrl.id}"]`);
    const hasTitle = !!ctrl.getAttribute('title')?.trim();
    const hasPlaceholder = !!ctrl.getAttribute('placeholder')?.trim();

    if (!hasAriaLabel && !hasParentLabel && !hasIdLabel && !hasTitle) {
      if (hasPlaceholder) {
        // Placeholder-only is not an accessible label
        addIssue({
          ruleId: 'form-placeholder-only',
          category: 'forms',
          severity: 'warning',
          title: 'Form control uses placeholder as only label',
          details: `<${ctrl.tagName.toLowerCase()}> has placeholder="${ctrl.getAttribute('placeholder')}" but no permanent accessible label.`,
          wcagCriterion: WCAG_CRITERIA['3.3.2'],
          selector: getElementSelector(ctrl),
          element: ctrl,
          fixSuggestion: {
            summary: 'Add a persistent <label> or aria-label in addition to or instead of placeholder.',
            whyItMatters: 'Placeholders disappear when typing, have low contrast, and are not reliably announced as labels.',
            whoIsAffected: 'Cognitive disability users, screen reader users, voice control users.',
            beforeCode: `<input placeholder="${ctrl.getAttribute('placeholder')}">`,
            afterCode: `<label for="field-id">Label Name</label>\n<input id="field-id" placeholder="${ctrl.getAttribute('placeholder')}">`,
            docUrl: 'https://www.w3.org/WAI/WCAG22/quickref/#labels-or-instructions',
          },
        });
      } else {
        addIssue({
          ruleId: 'form-missing-label',
          category: 'forms',
          severity: 'error',
          title: 'Form control missing label',
          details: `<${ctrl.tagName.toLowerCase()}> has no associated <label>, aria-label, or title.`,
          wcagCriterion: WCAG_CRITERIA['3.3.2'],
          selector: getElementSelector(ctrl),
          element: ctrl,
          fixSuggestion: {
            summary: 'Associate a <label for="id"> with this input or provide an aria-label.',
            whyItMatters: 'Without a label, screen reader users do not know what information to enter.',
            whoIsAffected: 'Screen reader users and motor-impaired users who click labels to focus fields.',
            beforeCode: `<${ctrl.tagName.toLowerCase()}>`,
            afterCode: `<label for="email-input">Email Address</label>\n<${ctrl.tagName.toLowerCase()} id="email-input">`,
          },
        });
      }
    }
  }

  // -------------------------------------------------------------
  // 7. ARIA References & Duplicate IDs (WCAG 1.3.1, 4.1.1, 4.1.2)
  // -------------------------------------------------------------
  evaluatedRules.add('aria-ids');

  // Check broken aria-labelledby / aria-describedby
  const ariaRefElements = Array.from(
    document.querySelectorAll('[aria-labelledby], [aria-describedby]')
  ).filter((el) => !isExtensionElement(el));

  for (const el of ariaRefElements) {
    for (const attr of ['aria-labelledby', 'aria-describedby']) {
      const val = el.getAttribute(attr);
      if (val) {
        const ids = val.split(/\s+/).filter(Boolean);
        for (const targetId of ids) {
          if (!document.getElementById(targetId)) {
            addIssue({
              ruleId: 'aria-broken-ref',
              category: 'aria',
              severity: 'error',
              title: `Broken ${attr} reference`,
              details: `Element references ID "${targetId}" which does not exist in the document.`,
              wcagCriterion: WCAG_CRITERIA['1.3.1'],
              selector: getElementSelector(el),
              element: el,
              badge: targetId,
              fixSuggestion: {
                summary: `Ensure target element with id="${targetId}" exists or update ${attr}.`,
                whyItMatters: 'Dangling ARIA references cause screen readers to fail to announce expected accessible names or descriptions.',
                whoIsAffected: 'Screen reader users.',
                beforeCode: `<div ${attr}="${targetId}">...</div>`,
                afterCode: `<p id="${targetId}">Description text</p>\n<div ${attr}="${targetId}">...</div>`,
              },
            });
            break;
          }
        }
      }
    }
  }

  // Duplicate IDs
  const elementsWithId = Array.from(document.querySelectorAll('[id]')).filter(
    (el) => !isExtensionElement(el)
  );
  const idCounts = new Map<string, Element[]>();
  for (const el of elementsWithId) {
    const id = el.id.trim();
    if (!id) continue;
    if (!idCounts.has(id)) {
      idCounts.set(id, []);
    }
    idCounts.get(id)!.push(el);
  }

  let dupIdCounter = 0;
  for (const [id, els] of idCounts.entries()) {
    if (els.length > 1) {
      dupIdCounter++;
      if (dupIdCounter <= 5) {
        addIssue({
          ruleId: 'id-duplicate',
          category: 'aria',
          severity: 'error',
          title: 'Duplicate ID attribute',
          details: `The ID "${id}" is used ${els.length} times in the document. IDs must be unique.`,
          wcagCriterion: WCAG_CRITERIA['4.1.1'],
          selector: `#${id}`,
          element: els[1],
          badge: id,
          fixSuggestion: {
            summary: `Change duplicate id="${id}" attributes to unique IDs or use classes instead.`,
            whyItMatters: 'Duplicate IDs break label associations, ARIA references, and anchor fragment navigation.',
            whoIsAffected: 'Screen reader and assistive technology users.',
            beforeCode: `<div id="${id}">...</div>\n<div id="${id}">...</div>`,
            afterCode: `<div id="${id}-1">...</div>\n<div id="${id}-2">...</div>`,
          },
        });
      }
    }
  }

  // Positive tabindex
  const positiveTabindexEls = Array.from(
    document.querySelectorAll('[tabindex]')
  ).filter((el) => {
    if (isExtensionElement(el)) return false;
    const val = parseInt(el.getAttribute('tabindex') || '0', 10);
    return val > 0;
  });

  for (const el of positiveTabindexEls.slice(0, 5)) {
    addIssue({
      ruleId: 'tabindex-positive',
      category: 'navigation',
      severity: 'warning',
      title: 'Positive tabindex used',
      details: `Element has tabindex="${el.getAttribute('tabindex')}", which disrupts natural tab order.`,
      wcagCriterion: WCAG_CRITERIA['2.4.3'],
      selector: getElementSelector(el),
      element: el,
      badge: `tabindex="${el.getAttribute('tabindex')}"`,
      fixSuggestion: {
        summary: 'Change positive tabindex to 0 for natural focus, or remove it entirely.',
        whyItMatters: 'Positive tabindex values force unexpected keyboard focus jumps ahead of document flow.',
        whoIsAffected: 'Keyboard-only navigators and switch device users.',
        beforeCode: `<div tabindex="${el.getAttribute('tabindex')}">...</div>`,
        afterCode: '<div tabindex="0">...</div>',
      },
    });
  }

  // -------------------------------------------------------------
  // 8. Iframes & Tables (WCAG 4.1.2, 1.3.1)
  // -------------------------------------------------------------
  evaluatedRules.add('iframes-tables');
  const iframes = Array.from(document.querySelectorAll<HTMLIFrameElement>('iframe')).filter(
    (f) => !isExtensionElement(f) && !isElementHidden(f)
  );

  for (const iframe of iframes) {
    const title = iframe.getAttribute('title')?.trim();
    if (!title) {
      addIssue({
        ruleId: 'iframe-missing-title',
        category: 'structure',
        severity: 'error',
        title: '<iframe> missing title attribute',
        details: 'Embedded <iframe> has no descriptive "title" attribute.',
        wcagCriterion: WCAG_CRITERIA['4.1.2'],
        selector: getElementSelector(iframe),
        element: iframe,
        fixSuggestion: {
          summary: 'Add a title attribute describing the contents of the iframe.',
          whyItMatters: 'Screen readers announce iframes by their title attribute so users can decide whether to enter them.',
          whoIsAffected: 'Screen reader users navigating embedded frames.',
          beforeCode: '<iframe src="..."></iframe>',
          afterCode: '<iframe src="..." title="Payment Processing Form"></iframe>',
        },
      });
    }
  }

  const tables = Array.from(document.querySelectorAll<HTMLTableElement>('table')).filter(
    (t) => !isExtensionElement(t) && !isElementHidden(t) && t.getAttribute('role') !== 'presentation'
  );

  for (const table of tables) {
    const hasTh = !!table.querySelector('th');
    if (!hasTh) {
      addIssue({
        ruleId: 'table-missing-headers',
        category: 'structure',
        severity: 'warning',
        title: 'Table missing <th> header cells',
        details: 'Data table has no <th> header cells to associate columns/rows with cell data.',
        wcagCriterion: WCAG_CRITERIA['1.3.1'],
        selector: getElementSelector(table),
        element: table,
        fixSuggestion: {
          summary: 'Use <th> elements with scope="col" or scope="row" for table headers.',
          whyItMatters: 'Screen readers read column and row headers when navigating table data cells.',
          whoIsAffected: 'Screen reader users inspecting tabular data.',
          beforeCode: '<tr><td>Name</td><td>Role</td></tr>',
          afterCode: '<tr><th scope="col">Name</th><th scope="col">Role</th></tr>',
        },
      });
    }
  }

  // -------------------------------------------------------------
  // 9. Color Contrast (WCAG 1.4.3 AA, 1.4.6 AAA)
  // -------------------------------------------------------------
  evaluatedRules.add('contrast');
  const textCandidates = Array.from(
    document.querySelectorAll<HTMLElement>(
      'p, span, a, button, h1, h2, h3, h4, h5, h6, label, li, td, th'
    )
  ).filter((el) => {
    if (isExtensionElement(el) || isElementHidden(el)) return false;
    const text = el.textContent?.trim() || '';
    if (text.length === 0) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });

  const reportedContrastElements = new Set<Element>();
  let contrastIssueCount = 0;
  const maxContrastFindings = 25; // comprehensive audit limit

  for (const el of textCandidates) {
    if (contrastIssueCount >= maxContrastFindings) break;
    // Don't flag child if parent container was already flagged with same issue
    if (el.parentElement && reportedContrastElements.has(el.parentElement)) continue;

    try {
      const style = window.getComputedStyle(el);
      const fg = parseCssColor(style.color);
      if (!fg || fg.a === 0) continue;

      const { color: bg, isUnverified } = resolveEffectiveBackground(el);
      const ratio = getContrastRatio(fg, bg);

      const fontSize = parseFloat(style.fontSize) || 16;
      const isBold = parseInt(style.fontWeight, 10) >= 700 || style.fontWeight === 'bold';
      const isLargeText = fontSize >= 24 || (fontSize >= 18.66 && isBold);
      const requiredRatio = isLargeText ? largeContrastThreshold : normalContrastThreshold;

      if (ratio < requiredRatio) {
        contrastIssueCount++;
        reportedContrastElements.add(el);

        const textSnippet = el.textContent?.trim().slice(0, 36) || '';
        const fgHex = toHex(fg);
        const bgHex = toHex(bg);
        const formattedRatio = Number(ratio.toFixed(2));
        const suggestedFg = getRecommendedColor(fg, bg, requiredRatio);

        const contrastData: ContrastData = {
          fgColorHex: fgHex,
          bgColorHex: bgHex,
          contrastRatio: formattedRatio,
          requiredRatio,
          isLargeText,
          fontSize: `${Math.round(fontSize)}px`,
          fontWeight: isBold ? 'Bold' : 'Regular',
          suggestedFgHex: suggestedFg,
          isUnverified,
        };

        const isSeverelyLow = ratio < (requiredRatio * 0.6);

        addIssue({
          ruleId: isAAA ? 'contrast-aaa' : 'contrast-aa',
          category: 'contrast',
          severity: isSeverelyLow ? 'error' : 'warning',
          title: isSeverelyLow ? 'Very low color contrast' : 'Low color contrast',
          details: `${formattedRatio}:1 (requires ${requiredRatio}:1) · "${textSnippet}"`,
          wcagCriterion: isAAA ? WCAG_CRITERIA['1.4.6'] : WCAG_CRITERIA['1.4.3'],
          selector: getElementSelector(el),
          element: el,
          badge: `${formattedRatio}:1`,
          contrastData,
          fixSuggestion: {
            summary: `Change text color from ${fgHex} to ${suggestedFg} to meet the ${requiredRatio}:1 contrast threshold.`,
            whyItMatters: 'Insufficient contrast makes text unreadable for users with low vision, color blindness, or in bright environments.',
            whoIsAffected: 'Users with visual impairments, aging eyes, and people viewing screens outdoors.',
            beforeCode: `color: ${fgHex}; /* ${formattedRatio}:1 */\nbackground-color: ${bgHex};`,
            afterCode: `color: ${suggestedFg}; /* Meets ${requiredRatio}:1 */\nbackground-color: ${bgHex};`,
            docUrl: isAAA
              ? 'https://www.w3.org/WAI/WCAG22/quickref/#contrast-enhanced'
              : 'https://www.w3.org/WAI/WCAG22/quickref/#contrast-minimum',
          },
        });
      }
    } catch {}
  }

  // -------------------------------------------------------------
  // Calculate Severity and Category Counts
  // -------------------------------------------------------------
  let errorsCount = 0;
  let warningsCount = 0;
  let infoCount = 0;

  const categoryCounts: Record<string, number> = {
    contrast: 0,
    images: 0,
    structure: 0,
    landmarks: 0,
    labels: 0,
    aria: 0,
    forms: 0,
    navigation: 0,
  };

  for (const issue of issues) {
    if (issue.severity === 'error') errorsCount++;
    else if (issue.severity === 'warning') warningsCount++;
    else if (issue.severity === 'info') infoCount++;

    categoryCounts[issue.category] = (categoryCounts[issue.category] || 0) + 1;
  }

  // -------------------------------------------------------------
  // Transparent, Documented Scoring Algorithm
  // -------------------------------------------------------------
  // Formula:
  // Base score = 100
  // Each unique rule violation has an initial penalty:
  // - Error: 6 pts (subsequent duplicates +1 pt, max 12 pts per rule)
  // - Warning: 2.5 pts (subsequent duplicates +0.5 pt, max 6 pts per rule)
  // - Info: 0.5 pt (subsequent duplicates +0.2 pt, max 2 pts per rule)
  // This guarantees diminishing returns for repeated occurrences of the same issue.
  const ruleCounts = new Map<string, { severity: 'error' | 'warning' | 'info'; count: number; category: IssueCategory }>();
  for (const issue of issues) {
    if (!ruleCounts.has(issue.ruleId)) {
      ruleCounts.set(issue.ruleId, { severity: issue.severity, count: 0, category: issue.category });
    }
    ruleCounts.get(issue.ruleId)!.count++;
  }

  const deductionsByCategory: Record<IssueCategory, number> = {
    contrast: 0,
    images: 0,
    structure: 0,
    landmarks: 0,
    labels: 0,
    aria: 0,
    forms: 0,
    navigation: 0,
  };

  let totalPenalty = 0;
  for (const [, { severity, count, category }] of ruleCounts.entries()) {
    let rulePenalty = 0;
    if (severity === 'error') {
      rulePenalty = Math.min(12, 6 + (count - 1) * 1);
    } else if (severity === 'warning') {
      rulePenalty = Math.min(6, 2.5 + (count - 1) * 0.5);
    } else {
      rulePenalty = Math.min(2, 0.5 + (count - 1) * 0.2);
    }
    totalPenalty += rulePenalty;
    deductionsByCategory[category] = Number((deductionsByCategory[category] + rulePenalty).toFixed(1));
  }

  const finalScore = Math.max(0, Math.min(100, Math.round(100 - totalPenalty)));

  const scoreBreakdown: ScoreBreakdown = {
    deductionsByCategory,
    totalPenalty: Number(totalPenalty.toFixed(1)),
    formulaDescription:
      'Score begins at 100. Deductions use weighted severity with diminishing returns for repeated occurrences of the same rule (Errors: 6-12 pts, Warnings: 2.5-6 pts, Info: 0.5-2 pts).',
  };

  return {
    score: finalScore,
    standard,
    timestamp: Date.now(),
    pageUrl: window.location.href,
    pageTitle: document.title || 'Untitled Document',
    errorsCount,
    warningsCount,
    infoCount,
    categoryCounts,
    severityCounts: {
      error: errorsCount,
      warning: warningsCount,
      info: infoCount,
    },
    rulesEvaluatedCount: evaluatedRules.size,
    issues,
    scoreBreakdown,
  };
}
