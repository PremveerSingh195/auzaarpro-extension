export type IssueSeverity = 'error' | 'warning' | 'info';

export type IssueCategory =
  | 'contrast'
  | 'images'
  | 'structure'
  | 'landmarks'
  | 'labels'
  | 'aria'
  | 'forms'
  | 'navigation';

export type WcagStandard = 'wcag21-aa' | 'wcag22-aa' | 'wcag22-aaa';

export interface WcagCriterion {
  id: string; // e.g. '1.4.3'
  title: string; // e.g. 'Contrast (Minimum)'
  level: 'A' | 'AA' | 'AAA';
  principle: 'Perceivable' | 'Operable' | 'Understandable' | 'Robust';
  url: string;
}

export interface ContrastData {
  fgColorHex: string;
  bgColorHex: string;
  contrastRatio: number;
  requiredRatio: number;
  isLargeText: boolean;
  fontSize: string;
  fontWeight: string;
  suggestedFgHex?: string;
  suggestedBgHex?: string;
  isUnverified?: boolean; // If background is a gradient or image
}

export interface FixSuggestion {
  summary: string;
  whyItMatters: string;
  whoIsAffected: string;
  beforeCode?: string;
  afterCode?: string;
  docUrl?: string;
}

export interface A11yIssue {
  id: string;
  ruleId: string;
  category: IssueCategory;
  severity: IssueSeverity;
  title: string;
  details: string;
  selector?: string;
  xpath?: string;
  badge?: string;
  element?: Element;
  wcagCriterion?: WcagCriterion;
  contrastData?: ContrastData;
  fixSuggestion?: FixSuggestion;
}

export interface ScoreBreakdown {
  deductionsByCategory: Record<IssueCategory, number>;
  totalPenalty: number;
  formulaDescription: string;
}

export interface A11yAuditResult {
  score: number;
  standard: WcagStandard;
  timestamp: number;
  pageUrl: string;
  pageTitle: string;
  errorsCount: number;
  warningsCount: number;
  infoCount: number;
  categoryCounts: Record<string, number>;
  severityCounts: {
    error: number;
    warning: number;
    info: number;
  };
  rulesEvaluatedCount: number;
  issues: A11yIssue[];
  scoreBreakdown: ScoreBreakdown;
}
