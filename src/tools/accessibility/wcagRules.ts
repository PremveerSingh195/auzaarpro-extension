import { WcagCriterion } from './types';

export const WCAG_CRITERIA: Record<string, WcagCriterion> = {
  // Principle 1: Perceivable
  '1.1.1': {
    id: '1.1.1',
    title: 'Non-text Content',
    level: 'A',
    principle: 'Perceivable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#non-text-content',
  },
  '1.2.2': {
    id: '1.2.2',
    title: 'Captions (Prerecorded)',
    level: 'A',
    principle: 'Perceivable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#captions-prerecorded',
  },
  '1.3.1': {
    id: '1.3.1',
    title: 'Info and Relationships',
    level: 'A',
    principle: 'Perceivable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships',
  },
  '1.3.2': {
    id: '1.3.2',
    title: 'Meaningful Sequence',
    level: 'A',
    principle: 'Perceivable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#meaningful-sequence',
  },
  '1.4.3': {
    id: '1.4.3',
    title: 'Contrast (Minimum)',
    level: 'AA',
    principle: 'Perceivable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#contrast-minimum',
  },
  '1.4.6': {
    id: '1.4.6',
    title: 'Contrast (Enhanced)',
    level: 'AAA',
    principle: 'Perceivable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#contrast-enhanced',
  },

  // Principle 2: Operable
  '2.1.1': {
    id: '2.1.1',
    title: 'Keyboard',
    level: 'A',
    principle: 'Operable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#keyboard',
  },
  '2.4.1': {
    id: '2.4.1',
    title: 'Bypass Blocks',
    level: 'A',
    principle: 'Operable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#bypass-blocks',
  },
  '2.4.2': {
    id: '2.4.2',
    title: 'Page Titled',
    level: 'A',
    principle: 'Operable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#page-titled',
  },
  '2.4.3': {
    id: '2.4.3',
    title: 'Focus Order',
    level: 'A',
    principle: 'Operable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#focus-order',
  },
  '2.4.4': {
    id: '2.4.4',
    title: 'Link Purpose (In Context)',
    level: 'A',
    principle: 'Operable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#link-purpose-in-context',
  },
  '2.4.6': {
    id: '2.4.6',
    title: 'Headings and Labels',
    level: 'AA',
    principle: 'Operable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#headings-and-labels',
  },
  '2.4.7': {
    id: '2.4.7',
    title: 'Focus Visible',
    level: 'AA',
    principle: 'Operable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#focus-visible',
  },
  '2.5.8': {
    id: '2.5.8',
    title: 'Target Size (Minimum)',
    level: 'AA',
    principle: 'Operable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#target-size-minimum',
  },

  // Principle 3: Understandable
  '3.1.1': {
    id: '3.1.1',
    title: 'Language of Page',
    level: 'A',
    principle: 'Understandable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#language-of-page',
  },
  '3.3.2': {
    id: '3.3.2',
    title: 'Labels or Instructions',
    level: 'A',
    principle: 'Understandable',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#labels-or-instructions',
  },

  // Principle 4: Robust
  '4.1.1': {
    id: '4.1.1',
    title: 'Parsing',
    level: 'A',
    principle: 'Robust',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#parsing',
  },
  '4.1.2': {
    id: '4.1.2',
    title: 'Name, Role, Value',
    level: 'A',
    principle: 'Robust',
    url: 'https://www.w3.org/WAI/WCAG22/quickref/#name-role-value',
  },
};
