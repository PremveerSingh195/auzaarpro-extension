/**
 * Broken Link Checker Types & Interfaces
 */

export type LinkStatus =
  | 'pending'
  | 'checking'
  | 'ok'
  | 'redirect'
  | 'broken'
  | 'restricted'
  | 'unverified';

export type FilterCategory =
  | 'all'
  | 'ok'
  | 'issues'
  | 'pending'
  | 'internal'
  | 'external';

export interface CheckedLink {
  id: string;
  url: string;
  text: string;
  isInternal: boolean;
  status: LinkStatus;
  statusCode?: number;
  statusText?: string;
  timeMs?: number;
  error?: string;
}

export interface BrokenLinkSummary {
  total: number;
  checked: number;
  issues: number;
  okCount: number;
  brokenCount: number;
  pendingCount: number;
  internalCount: number;
  externalCount: number;
}
