export type TechCategory =
  | 'Advertising'
  | 'Analytics'
  | 'CDN'
  | 'CMS'
  | 'Database'
  | 'Fonts'
  | 'JavaScript libraries'
  | 'Maps'
  | 'Miscellaneous'
  | 'Payment processors'
  | 'Programming languages'
  | 'Security'
  | 'UI frameworks'
  | 'Web frameworks'
  | 'Web servers';

export interface DetectedTechnology {
  id: string;
  name: string;
  category: TechCategory;
  categoryColor: string;
  icon?: string; // SVG path or brand key
  website: string;
  sources: string[];
  version?: string;
  confidence?: number;
}

export interface CategoryGroup {
  category: TechCategory;
  color: string;
  count: number;
  technologies: DetectedTechnology[];
}

export interface SiteStackResult {
  url: string;
  hostname: string;
  totalCount: number;
  categories: CategoryGroup[];
  allTechnologies: DetectedTechnology[];
  timestamp: number;
}
