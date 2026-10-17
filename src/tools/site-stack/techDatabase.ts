import { TechCategory } from './types';

export interface TechDefinition {
  id: string;
  name: string;
  category: TechCategory;
  categoryColor: string;
  website: string;
  iconBg?: string;
  iconSvg?: string; // Inline SVG path or mini SVG
  iconChar?: string; // Fallback single letter
  rules: {
    dom?: string[]; // CSS selectors
    scripts?: RegExp[]; // Script src regex
    links?: RegExp[]; // Stylesheet/link href regex
    meta?: { name?: RegExp; property?: RegExp; content?: RegExp }[];
    headers?: { name: string; valueRegex?: RegExp }[];
    cookies?: RegExp[];
    globalVars?: string[]; // window properties
    implies?: string[]; // ID of implied technologies
  };
}

export const CATEGORY_COLORS: Record<TechCategory, string> = {
  Advertising: '#c084fc', // Purple
  Analytics: '#a855f7', // Violet
  CDN: '#2dd4bf', // Teal
  CMS: '#fb923c', // Orange
  Database: '#f43f5e', // Rose
  Fonts: '#818cf8', // Indigo
  'JavaScript libraries': '#38bdf8', // Sky
  Maps: '#fb7185', // Coral/Pink
  Miscellaneous: '#2dd4bf', // Teal
  'Payment processors': '#34d399', // Emerald
  'Programming languages': '#f59e0b', // Amber
  Security: '#34d399', // Emerald
  'UI frameworks': '#fb7185', // Coral
  'Web frameworks': '#38bdf8', // Cyan
  'Web servers': '#60a5fa', // Blue
};

export const TECH_CATALOG: TechDefinition[] = [
  // 1. Advertising
  {
    id: 'linkedin-ads',
    name: 'Linkedin Ads',
    category: 'Advertising',
    categoryColor: CATEGORY_COLORS['Advertising'],
    website: 'https://business.linkedin.com/marketing-solutions/ads',
    iconChar: 'in',
    iconBg: '#0077b5',
    rules: {
      scripts: [/snap\.licdn\.com/, /linkedin\.com\/insight/],
      headers: [
        { name: 'content-security-policy', valueRegex: /licdn\.com/i },
      ],
    },
  },
  {
    id: 'google-ads',
    name: 'Google Ads',
    category: 'Advertising',
    categoryColor: CATEGORY_COLORS['Advertising'],
    website: 'https://ads.google.com',
    iconChar: 'G',
    iconBg: '#4285f4',
    rules: {
      scripts: [/googleads\.g\.doubleclick\.net/, /pagead2\.googlesyndication\.com/],
      headers: [{ name: 'content-security-policy', valueRegex: /doubleclick\.net/i }],
    },
  },
  {
    id: 'meta-pixel',
    name: 'Meta Pixel',
    category: 'Advertising',
    categoryColor: CATEGORY_COLORS['Advertising'],
    website: 'https://facebook.com/business',
    iconChar: 'M',
    iconBg: '#0668e1',
    rules: {
      scripts: [/connect\.facebook\.net/],
      globalVars: ['fbq', '_fbq'],
    },
  },

  // 2. CDN & Hosting
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    category: 'CDN',
    categoryColor: CATEGORY_COLORS['CDN'],
    website: 'https://cloudflare.com',
    iconChar: 'CF',
    iconBg: '#f38020',
    rules: {
      headers: [
        { name: 'server', valueRegex: /cloudflare/i },
        { name: 'cf-cache-status' },
        { name: 'cf-ray' },
        { name: 'content-security-policy', valueRegex: /cloudflare\.com/i },
      ],
      scripts: [/cloudflare\.com/, /challenges\.cloudflare\.com/],
    },
  },
  {
    id: 'vercel',
    name: 'Vercel',
    category: 'CDN',
    categoryColor: CATEGORY_COLORS['CDN'],
    website: 'https://vercel.com',
    iconChar: '▲',
    iconBg: '#000000',
    rules: {
      headers: [
        { name: 'x-vercel-id' },
        { name: 'x-vercel-cache' },
        { name: 'server', valueRegex: /vercel/i },
      ],
    },
  },
  {
    id: 'amazon-cloudfront',
    name: 'Amazon CloudFront',
    category: 'CDN',
    categoryColor: CATEGORY_COLORS['CDN'],
    website: 'https://aws.amazon.com/cloudfront',
    iconChar: 'AWS',
    iconBg: '#ff9900',
    rules: {
      headers: [
        { name: 'x-amz-cf-id' },
        { name: 'x-amz-cf-pop' },
        { name: 'via', valueRegex: /cloudfront/i },
      ],
    },
  },
  {
    id: 'fastly',
    name: 'Fastly',
    category: 'CDN',
    categoryColor: CATEGORY_COLORS['CDN'],
    website: 'https://fastly.com',
    iconChar: 'F',
    iconBg: '#ff282d',
    rules: {
      headers: [
        { name: 'x-fastly-request-id' },
        { name: 'fastly-restarts' },
      ],
    },
  },

  // 3. Maps
  {
    id: 'apple-mapkit-js',
    name: 'Apple MapKit JS',
    category: 'Maps',
    categoryColor: CATEGORY_COLORS['Maps'],
    website: 'https://developer.apple.com/maps/mapkitjs',
    iconChar: '',
    iconBg: '#000000',
    rules: {
      scripts: [/cdn\.apple-mapkit\.com/],
      headers: [
        { name: 'content-security-policy', valueRegex: /apple-mapkit\.com/i },
      ],
      globalVars: ['mapkit'],
    },
  },
  {
    id: 'google-maps',
    name: 'Google Maps',
    category: 'Maps',
    categoryColor: CATEGORY_COLORS['Maps'],
    website: 'https://developers.google.com/maps',
    iconChar: 'GM',
    iconBg: '#34a853',
    rules: {
      scripts: [/maps\.googleapis\.com/, /maps\.google\.com/],
      globalVars: ['google.maps'],
    },
  },
  {
    id: 'mapbox',
    name: 'Mapbox',
    category: 'Maps',
    categoryColor: CATEGORY_COLORS['Maps'],
    website: 'https://mapbox.com',
    iconChar: 'MB',
    iconBg: '#314ccd',
    rules: {
      scripts: [/api\.mapbox\.com/],
      links: [/api\.mapbox\.com/],
      globalVars: ['mapboxgl'],
    },
  },

  // 4. Miscellaneous
  {
    id: 'sheerid',
    name: 'SheerID',
    category: 'Miscellaneous',
    categoryColor: CATEGORY_COLORS['Miscellaneous'],
    website: 'https://sheerid.com',
    iconChar: 'S',
    iconBg: '#10b981',
    rules: {
      scripts: [/sheerid\.com/],
      headers: [
        { name: 'content-security-policy', valueRegex: /sheerid\.com/i },
      ],
    },
  },
  {
    id: 'intercom',
    name: 'Intercom',
    category: 'Miscellaneous',
    categoryColor: CATEGORY_COLORS['Miscellaneous'],
    website: 'https://intercom.com',
    iconChar: 'I',
    iconBg: '#1f8ded',
    rules: {
      scripts: [/widget\.intercom\.io/],
      globalVars: ['Intercom'],
    },
  },
  {
    id: 'sentry',
    name: 'Sentry',
    category: 'Miscellaneous',
    categoryColor: CATEGORY_COLORS['Miscellaneous'],
    website: 'https://sentry.io',
    iconChar: 'S',
    iconBg: '#362d59',
    rules: {
      scripts: [/browser\.sentry-cdn\.com/],
      globalVars: ['Sentry'],
    },
  },

  // 5. Payment Processors
  {
    id: 'plaid',
    name: 'Plaid',
    category: 'Payment processors',
    categoryColor: CATEGORY_COLORS['Payment processors'],
    website: 'https://plaid.com',
    iconChar: 'P',
    iconBg: '#111111',
    rules: {
      scripts: [/cdn\.plaid\.com/],
      headers: [
        { name: 'content-security-policy', valueRegex: /plaid\.com/i },
      ],
      globalVars: ['Plaid'],
    },
  },
  {
    id: 'stripe',
    name: 'Stripe',
    category: 'Payment processors',
    categoryColor: CATEGORY_COLORS['Payment processors'],
    website: 'https://stripe.com',
    iconChar: 'S',
    iconBg: '#635bff',
    rules: {
      scripts: [/js\.stripe\.com/],
      headers: [
        { name: 'content-security-policy', valueRegex: /stripe\.com/i },
      ],
      globalVars: ['Stripe'],
    },
  },
  {
    id: 'paypal',
    name: 'PayPal',
    category: 'Payment processors',
    categoryColor: CATEGORY_COLORS['Payment processors'],
    website: 'https://paypal.com',
    iconChar: 'PP',
    iconBg: '#003087',
    rules: {
      scripts: [/paypal\.com\/sdk/],
      globalVars: ['paypal'],
    },
  },

  // 6. Programming Languages
  {
    id: 'nodejs',
    name: 'Node.js',
    category: 'Programming languages',
    categoryColor: CATEGORY_COLORS['Programming languages'],
    website: 'https://nodejs.org',
    iconChar: 'N',
    iconBg: '#339933',
    rules: {
      // Implied by Express, Next.js, Fastify
    },
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    category: 'Programming languages',
    categoryColor: CATEGORY_COLORS['Programming languages'],
    website: 'https://typescriptlang.org',
    iconChar: 'TS',
    iconBg: '#3178c6',
    rules: {
      scripts: [/\.tsx?(\?|$)/],
    },
  },
  {
    id: 'php',
    name: 'PHP',
    category: 'Programming languages',
    categoryColor: CATEGORY_COLORS['Programming languages'],
    website: 'https://php.net',
    iconChar: 'PHP',
    iconBg: '#777bb4',
    rules: {
      headers: [{ name: 'x-powered-by', valueRegex: /php/i }],
    },
  },

  // 7. Security
  {
    id: 'hsts',
    name: 'HSTS',
    category: 'Security',
    categoryColor: CATEGORY_COLORS['Security'],
    website: 'https://en.wikipedia.org/wiki/HTTP_Strict_Transport_Security',
    iconChar: 'H',
    iconBg: '#0f766e',
    rules: {
      headers: [{ name: 'strict-transport-security' }],
    },
  },
  {
    id: 'very-good-security',
    name: 'Very Good Security',
    category: 'Security',
    categoryColor: CATEGORY_COLORS['Security'],
    website: 'https://verygoodsecurity.com',
    iconChar: 'VGS',
    iconBg: '#1e3a8a',
    rules: {
      scripts: [/vgs\.io/, /verygoodsecurity\.com/],
      headers: [
        { name: 'content-security-policy', valueRegex: /verygoodsecurity\.com|vgs\.io/i },
      ],
    },
  },
  {
    id: 'recaptcha',
    name: 'Google reCAPTCHA',
    category: 'Security',
    categoryColor: CATEGORY_COLORS['Security'],
    website: 'https://google.com/recaptcha',
    iconChar: 'RC',
    iconBg: '#4285f4',
    rules: {
      scripts: [/google\.com\/recaptcha/, /gstatic\.com\/recaptcha/],
      globalVars: ['grecaptcha'],
    },
  },
  {
    id: 'cloudflare-turnstile',
    name: 'Cloudflare Turnstile',
    category: 'Security',
    categoryColor: CATEGORY_COLORS['Security'],
    website: 'https://cloudflare.com/products/turnstile',
    iconChar: 'T',
    iconBg: '#f38020',
    rules: {
      scripts: [/challenges\.cloudflare\.com\/turnstile/],
      globalVars: ['turnstile'],
    },
  },

  // 8. UI Frameworks
  {
    id: 'radix-ui',
    name: 'Radix UI',
    category: 'UI frameworks',
    categoryColor: CATEGORY_COLORS['UI frameworks'],
    website: 'https://radix-ui.com',
    iconChar: 'R',
    iconBg: '#111827',
    rules: {
      dom: [
        '[data-radix-collection-item]',
        '[data-radix-popper-content-wrapper]',
        '[data-radix-portal]',
        '[data-radix-focus-guard]',
      ],
    },
  },
  {
    id: 'tailwind-css',
    name: 'Tailwind CSS',
    category: 'UI frameworks',
    categoryColor: CATEGORY_COLORS['UI frameworks'],
    website: 'https://tailwindcss.com',
    iconChar: 'TW',
    iconBg: '#06b6d4',
    rules: {
      links: [/tailwind/i],
      dom: [
        '[class*="flex items-center"]',
        '[class*="grid grid-cols-"]',
        '[class*="text-sm font-"]',
        '[class*="rounded-md shadow-"]',
      ],
    },
  },
  {
    id: 'bootstrap',
    name: 'Bootstrap',
    category: 'UI frameworks',
    categoryColor: CATEGORY_COLORS['UI frameworks'],
    website: 'https://getbootstrap.com',
    iconChar: 'B',
    iconBg: '#7952b3',
    rules: {
      links: [/bootstrap(\.min)?\.css/],
      scripts: [/bootstrap(\.bundle|\.min)?\.js/],
      dom: ['.container-fluid', '.row > .col', '[data-bs-toggle]'],
    },
  },
  {
    id: 'material-ui',
    name: 'Material UI (MUI)',
    category: 'UI frameworks',
    categoryColor: CATEGORY_COLORS['UI frameworks'],
    website: 'https://mui.com',
    iconChar: 'MUI',
    iconBg: '#007fff',
    rules: {
      dom: ['[class*="MuiButton-root"]', '[class*="MuiBox-root"]', '[class*="MuiTypography-root"]'],
    },
  },
  {
    id: 'chakra-ui',
    name: 'Chakra UI',
    category: 'UI frameworks',
    categoryColor: CATEGORY_COLORS['UI frameworks'],
    website: 'https://chakra-ui.com',
    iconChar: 'CU',
    iconBg: '#319795',
    rules: {
      dom: ['[class*="chakra-button"]', '[class*="chakra-stack"]', '[data-theme]'],
    },
  },

  // 9. Web Frameworks & Libraries
  {
    id: 'express',
    name: 'Express',
    category: 'Web frameworks',
    categoryColor: CATEGORY_COLORS['Web frameworks'],
    website: 'https://expressjs.com',
    iconChar: 'ex',
    iconBg: '#222222',
    rules: {
      headers: [{ name: 'x-powered-by', valueRegex: /express/i }],
      implies: ['nodejs'],
    },
  },
  {
    id: 'nextjs',
    name: 'Next.js',
    category: 'Web frameworks',
    categoryColor: CATEGORY_COLORS['Web frameworks'],
    website: 'https://nextjs.org',
    iconChar: 'N',
    iconBg: '#000000',
    rules: {
      dom: ['#__next', '[data-nextjs-scroll-focus-boundary]', '[data-nextjs-router]'],
      scripts: [/_next\/static/],
      headers: [{ name: 'x-powered-by', valueRegex: /next\.js/i }],
      globalVars: ['next'],
      implies: ['react', 'nodejs'],
    },
  },
  {
    id: 'react',
    name: 'React',
    category: 'JavaScript libraries',
    categoryColor: CATEGORY_COLORS['JavaScript libraries'],
    website: 'https://react.dev',
    iconChar: '⚛',
    iconBg: '#149eca',
    rules: {
      dom: ['[data-reactroot]'],
      scripts: [/react(\.production)?\.min\.js/],
      globalVars: ['React', '__REACT_DEVTOOLS_GLOBAL_HOOK__'],
    },
  },
  {
    id: 'vue',
    name: 'Vue.js',
    category: 'Web frameworks',
    categoryColor: CATEGORY_COLORS['Web frameworks'],
    website: 'https://vuejs.org',
    iconChar: 'V',
    iconBg: '#42b883',
    rules: {
      dom: ['[data-v-]', '#__nuxt'],
      globalVars: ['Vue', '__VUE__'],
    },
  },
  {
    id: 'nuxt',
    name: 'Nuxt.js',
    category: 'Web frameworks',
    categoryColor: CATEGORY_COLORS['Web frameworks'],
    website: 'https://nuxt.com',
    iconChar: 'N',
    iconBg: '#00dc82',
    rules: {
      dom: ['#__nuxt'],
      scripts: [/_nuxt\//],
      globalVars: ['$nuxt'],
      implies: ['vue', 'nodejs'],
    },
  },
  {
    id: 'angular',
    name: 'Angular',
    category: 'Web frameworks',
    categoryColor: CATEGORY_COLORS['Web frameworks'],
    website: 'https://angular.io',
    iconChar: 'A',
    iconBg: '#dd0031',
    rules: {
      dom: ['[ng-version]', '[ng-app]'],
      globalVars: ['ng'],
    },
  },
  {
    id: 'svelte',
    name: 'Svelte',
    category: 'Web frameworks',
    categoryColor: CATEGORY_COLORS['Web frameworks'],
    website: 'https://svelte.dev',
    iconChar: 'S',
    iconBg: '#ff3e00',
    rules: {
      dom: ['[class*="svelte-"]'],
      scripts: [/svelte/i],
    },
  },

  // 10. Analytics
  {
    id: 'google-analytics',
    name: 'Google Analytics',
    category: 'Analytics',
    categoryColor: CATEGORY_COLORS['Analytics'],
    website: 'https://analytics.google.com',
    iconChar: 'GA',
    iconBg: '#e37400',
    rules: {
      scripts: [/google-analytics\.com\/analytics\.js/, /googletagmanager\.com\/gtag\/js/],
      globalVars: ['ga', 'gtag', 'dataLayer'],
    },
  },
  {
    id: 'google-tag-manager',
    name: 'Google Tag Manager',
    category: 'Analytics',
    categoryColor: CATEGORY_COLORS['Analytics'],
    website: 'https://tagmanager.google.com',
    iconChar: 'GTM',
    iconBg: '#246fdb',
    rules: {
      scripts: [/googletagmanager\.com\/gtm\.js/],
      globalVars: ['google_tag_manager'],
    },
  },
  {
    id: 'hotjar',
    name: 'Hotjar',
    category: 'Analytics',
    categoryColor: CATEGORY_COLORS['Analytics'],
    website: 'https://hotjar.com',
    iconChar: 'HJ',
    iconBg: '#fd3a5c',
    rules: {
      scripts: [/static\.hotjar\.com/],
      globalVars: ['hj'],
    },
  },
  {
    id: 'mixpanel',
    name: 'Mixpanel',
    category: 'Analytics',
    categoryColor: CATEGORY_COLORS['Analytics'],
    website: 'https://mixpanel.com',
    iconChar: 'MP',
    iconBg: '#7856ff',
    rules: {
      scripts: [/cdn\.mxpnl\.com/],
      globalVars: ['mixpanel'],
    },
  },

  // 11. CMS
  {
    id: 'wordpress',
    name: 'WordPress',
    category: 'CMS',
    categoryColor: CATEGORY_COLORS['CMS'],
    website: 'https://wordpress.org',
    iconChar: 'WP',
    iconBg: '#21759b',
    rules: {
      meta: [{ name: /generator/i, content: /WordPress/i }],
      links: [/wp-content\//, /wp-includes\//],
      scripts: [/wp-content\//, /wp-includes\//],
      implies: ['php'],
    },
  },
  {
    id: 'shopify',
    name: 'Shopify',
    category: 'CMS',
    categoryColor: CATEGORY_COLORS['CMS'],
    website: 'https://shopify.com',
    iconChar: 'S',
    iconBg: '#96bf48',
    rules: {
      scripts: [/cdn\.shopify\.com/],
      meta: [{ name: /shopify/i }],
      globalVars: ['Shopify'],
    },
  },
  {
    id: 'webflow',
    name: 'Webflow',
    category: 'CMS',
    categoryColor: CATEGORY_COLORS['CMS'],
    website: 'https://webflow.com',
    iconChar: 'W',
    iconBg: '#4353ff',
    rules: {
      dom: ['html[data-wf-page]', 'html[data-wf-site]'],
      meta: [{ name: /generator/i, content: /Webflow/i }],
    },
  },

  // 12. Fonts
  {
    id: 'google-fonts',
    name: 'Google Fonts',
    category: 'Fonts',
    categoryColor: CATEGORY_COLORS['Fonts'],
    website: 'https://fonts.google.com',
    iconChar: 'GF',
    iconBg: '#ea4335',
    rules: {
      links: [/fonts\.googleapis\.com/, /fonts\.gstatic\.com/],
    },
  },
  {
    id: 'adobe-fonts',
    name: 'Adobe Fonts',
    category: 'Fonts',
    categoryColor: CATEGORY_COLORS['Fonts'],
    website: 'https://fonts.adobe.com',
    iconChar: 'AF',
    iconBg: '#fa0f00',
    rules: {
      links: [/use\.typekit\.net/],
      scripts: [/use\.typekit\.net/],
    },
  },
  {
    id: 'font-awesome',
    name: 'Font Awesome',
    category: 'Fonts',
    categoryColor: CATEGORY_COLORS['Fonts'],
    website: 'https://fontawesome.com',
    iconChar: 'FA',
    iconBg: '#339af0',
    rules: {
      links: [/fontawesome/i, /font-awesome/i],
      scripts: [/fontawesome/i, /font-awesome/i],
      dom: ['.fa', '.fas', '.fab', '.far'],
    },
  },
];
