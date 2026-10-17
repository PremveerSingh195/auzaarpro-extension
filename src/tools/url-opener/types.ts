export interface UrlItem {
  id: string;
  original: string;
  normalized: string;
  isValid: boolean;
  status: 'pending' | 'opening' | 'opened' | 'error';
  error?: string;
}

export type OpenerStatus = 'idle' | 'running' | 'paused' | 'done';

export interface OpenerConfig {
  delayMs: number;
  focusTabs: boolean;
}
