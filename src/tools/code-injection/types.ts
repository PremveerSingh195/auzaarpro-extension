export type InjectionType = 'javascript' | 'css' | 'html';

export interface CodeSnippet {
  id: string;
  name: string;
  type: InjectionType;
  code: string;
  createdAt: number;
  domain?: string;
}

export interface DomainDrafts {
  javascript: string;
  css: string;
  html: string;
}

export const DEFAULT_TEMPLATES: Record<InjectionType, string> = {
  javascript: `// Runs in the page's main world\nconsole.log('hello from Auzaar Pro');`,
  css: `/* Injected CSS rules */\nbody {\n  \n}`,
  html: `<!-- Appended to body -->\n<div id="custom-banner">\n  \n</div>`,
};
