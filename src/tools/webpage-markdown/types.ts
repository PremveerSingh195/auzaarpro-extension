/**
 * Webpage to Markdown Types & Interfaces
 */

export type MarkdownSourceMode = 'main' | 'full' | 'pick';

export type MarkdownViewMode = 'raw' | 'split' | 'preview';

export interface MarkdownConfig {
  sourceMode: MarkdownSourceMode;
  includeImages: boolean;
  includeLinks: boolean;
  stripNavFooter: boolean;
  viewMode: MarkdownViewMode;
}

export interface MarkdownStats {
  words: number;
  chars: number;
  images: number;
  links: number;
}

export interface PickedElementData {
  html: string;
  selector: string;
  tag: string;
}

export const DEFAULT_MARKDOWN_CONFIG: MarkdownConfig = {
  sourceMode: 'main',
  includeImages: true,
  includeLinks: true,
  stripNavFooter: true,
  viewMode: 'split',
};
