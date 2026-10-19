export type EmailSource = 'mailto' | 'text' | 'obfuscated' | 'domain';

export interface DiscoveredEmail {
  id: string;
  email: string;
  domain: string;
  sources: EmailSource[];
  contextSnippet: string;
  pageUrl?: string;
  elementSelector?: string;
  count: number;
  firstDiscoveredAt?: number;
}

export interface EmailFinderFilters {
  query: string;
  selectedSource: 'all' | EmailSource;
  selectedDomain: string; // 'all' or domain e.g. '@nova-data-ai.com'
}

export interface EmailFinderStats {
  total: number;
  uniqueDomains: number;
  mailtoCount: number;
  textCount: number;
  obfuscatedCount: number;
  domainCount: number;
}

export interface DomainSearchState {
  isSearching: boolean;
  searchedDomain: string;
  provider: 'local' | 'hunter' | 'snov' | 'backend';
  error: string | null;
}
