import { ToolBoxTool } from './types';

export const TOOLBOX_TOOLS: ToolBoxTool[] = [
  // 1. Capture & Record
  {
    id: 'screenshot',
    name: 'Screenshot Studio',
    description: 'Visible, Region crop, Full-page stitch & DOM element capture with markup studio.',
    category: 'Capture',
    accentColor: '#6366f1', // Indigo
    status: 'active',
    badge: 'Pro',
    shortcut: '⌘1 - ⌘4',
  },
  // 2. Responsive Viewer
  {
    id: 'responsive-viewer',
    name: 'Responsive Viewer',
    description: 'Test pages on multiple mobile, tablet, laptop & desktop viewports with synchronized scroll.',
    category: 'Inspect',
    accentColor: '#3b82f6', // Blue
    status: 'active',
    badge: 'New',
    shortcut: '⌘R',
  },
  // 3. Extract Images
  {
    id: 'extract-images',
    name: 'Extract Images',
    description: 'Find, filter, preview and bulk download all images, favicons and SVGs from the active page.',
    category: 'Inspect',
    accentColor: '#10b981', // Emerald
    status: 'active',
    badge: 'New',
    shortcut: '⌘I',
  },
  // Image Replacer
  {
    id: 'image-replacer',
    name: 'Image Replacer',
    description: 'Drop file or URL · persists across reloads',
    category: 'Inspect',
    accentColor: '#c084fc', // Purple
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧R',
  },
  // Move Element
  {
    id: 'move-element',
    name: 'Move Element',
    description: 'Drag to reposition · nudge · persists per-site',
    category: 'Inspect',
    accentColor: '#f59e0b', // Amber / Gold
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧M',
  },
  // Delete Element
  {
    id: 'delete-element',
    name: 'Delete Element',
    description: 'Click to remove · undo per item · restore all',
    category: 'Inspect',
    accentColor: '#ef4444', // Red
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧X',
  },
  // Page Outliner
  {
    id: 'page-outliner',
    name: 'Page Outliner',
    description: 'Outline elements · color · opacity · width',
    category: 'Inspect',
    accentColor: '#10b981', // Teal / Emerald
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧O',
  },
  // Reader Mode
  {
    id: 'reader-mode',
    name: 'Reader Mode',
    description: 'Theme · font · width · print · clean reading',
    category: 'Inspect',
    accentColor: '#eab308', // Gold / Amber
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧B',
  },
  // Save as PDF
  {
    id: 'save-pdf',
    name: 'Save as PDF',
    description: 'Live preview · A4/Letter · margins · download',
    category: 'Inspect',
    accentColor: '#f97316', // Orange
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧P',
  },
  // Table Capture
  {
    id: 'table-capture',
    name: 'Table Capture',
    description: 'Every <table> · CSV · TSV · JSON · Markdown',
    category: 'Inspect',
    accentColor: '#84cc16', // Lime Green
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧T',
  },
  // API Tester
  {
    id: 'api-tester',
    name: 'API Tester',
    description: 'Any origin · history · CORS-free',
    category: 'Inspect',
    accentColor: '#fb7185', // Rose / Coral Pink
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧A',
  },
  // Broken Link Checker
  {
    id: 'broken-link-checker',
    name: 'Broken Link Checker',
    description: 'Parallel HEAD checks · live progress · CSV export',
    category: 'Inspect',
    accentColor: '#fb7185', // Rose / Coral Pink
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧L',
  },
  // Webpage to Markdown
  {
    id: 'webpage-markdown',
    name: 'Webpage → Markdown',
    description: 'Page · main · picked · GitHub-flavored MD',
    category: 'Inspect',
    accentColor: '#38bdf8', // Sky Blue
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧K',
  },
  // To-Do List
  {
    id: 'todo',
    name: 'Todo',
    description: 'Per-site task list · open / done filter',
    category: 'Productivity',
    accentColor: '#22c55e', // Emerald / Green
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧U',
  },
  // Sticky Notes
  {
    id: 'sticky-notes',
    name: 'Sticky Notes',
    description: 'Drop notes anywhere · drag · 6 colors · per-site persist',
    category: 'Productivity',
    accentColor: '#facc15', // Amber / Yellow
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧N',
  },
  // 4. Color Picker
  {
    id: 'color-picker',
    name: 'Color Picker',
    description: 'Sample any pixel, inspect contrast, convert HEX/RGB/HSL, and export palettes.',
    category: 'Inspect',
    accentColor: '#ec4899', // Pink
    status: 'active',
    badge: 'New',
    shortcut: '⌘C',
  },
  // 5. World Clock
  {
    id: 'world-clock',
    name: 'World Clock',
    description: 'Track multiple international timezones with relative time offsets and digital clocks.',
    category: 'Productivity',
    accentColor: '#3b82f6', // Blue
    status: 'active',
    badge: 'New',
    shortcut: '⌘T',
  },
  // 6. QR Code
  {
    id: 'qr-code',
    name: 'QR Code',
    description: 'Generate customizable stylized QR codes with logos and scan QR codes from web pages or images.',
    category: 'Productivity',
    accentColor: '#8b5cf6', // Purple
    status: 'active',
    badge: 'New',
    shortcut: '⌘Q',
  },
  // 7. Picture-in-Picture
  {
    id: 'picture-in-picture',
    name: 'Picture-in-Picture',
    description: 'Pop out any video into an always-on-top floating window with playback controls and auto-PiP.',
    category: 'Productivity',
    accentColor: '#3b82f6', // Blue
    status: 'active',
    badge: 'New',
    shortcut: '⌘P',
  },
  // 8. JSON Formatter
  {
    id: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Format, validate, repair and inspect JSON with interactive collapsible tree and syntax views.',
    category: 'Inspect',
    accentColor: '#38bdf8', // Sky Blue
    status: 'active',
    badge: 'New',
    shortcut: '⌘J',
  },
  // 9. Page Speed
  {
    id: 'page-speed',
    name: 'Page Speed',
    description: 'Analyze real-time Web Vitals (TTFB, FCP, LCP, CLS), network resources, and page weight.',
    category: 'Inspect',
    accentColor: '#10b981', // Emerald
    status: 'active',
    badge: 'New',
    shortcut: '⌘S',
  },
  // 10. Web Scrape
  {
    id: 'web-scrape',
    name: 'Web Scrape',
    description: 'Auto-detect and scrape tables, lists, feeds, and cards with live export to CSV, JSON, and Clipboard.',
    category: 'Inspect',
    accentColor: '#38bdf8', // Sky Blue
    status: 'active',
    badge: 'New',
    shortcut: '⌘W',
  },
  // 11. SEO Meta
  {
    id: 'seo-meta',
    name: 'SEO Meta',
    description: 'On-page audit · meta · social · headings · images · links',
    category: 'Inspect',
    accentColor: '#06b6d4', // Cyan
    status: 'active',
    badge: 'New',
    shortcut: '⌘M',
  },
  // 12. Internet Speed Test
  {
    id: 'speed-test',
    name: 'Internet Speed',
    description: 'Measure download speed, upload speed, ping, jitter, and provider capability ratings.',
    category: 'Inspect',
    accentColor: '#00f0ff', // Electric Cyan
    status: 'active',
    badge: 'New',
    shortcut: '⌘K',
  },
  // 13. Site Stack
  {
    id: 'site-stack',
    name: 'Site Stack',
    description: 'Frameworks · CMS · analytics · CDN · server',
    category: 'Inspect',
    accentColor: '#facc15', // Golden Yellow
    status: 'active',
    badge: 'New',
    shortcut: '⌘Y',
  },
  // 14. Export Element
  {
    id: 'export-element',
    name: 'Export Element',
    description: 'Pick · HTML + matched CSS -> CodePen',
    category: 'Inspect',
    accentColor: '#38bdf8', // Sky Blue / Cyan
    status: 'active',
    badge: 'New',
    shortcut: '⌘X',
  },
  // 15. Color Palette
  {
    id: 'color-palette',
    name: 'Color Palette',
    description: 'Extract every color used · highlight elements',
    category: 'Inspect',
    accentColor: '#fb7185', // Rose / Pink
    status: 'active',
    badge: 'New',
    shortcut: '⌘L',
  },
  // 16. List Fonts
  {
    id: 'list-fonts',
    name: 'List Fonts',
    description: 'Detect fonts on the page · highlight usage',
    category: 'Inspect',
    accentColor: '#38bdf8', // Sky Blue / Cyan
    status: 'active',
    badge: 'New',
    shortcut: '⌘F',
  },
  // 17. Ruler & Measure
  {
    id: 'ruler-measure',
    name: 'Ruler & Measure',
    description: 'Click two points · distance · angle · ΔX / ΔY',
    category: 'Inspect',
    accentColor: '#fb7185', // Rose / Pink
    status: 'active',
    badge: 'New',
    shortcut: '⌘U',
  },
  // 18. URL Opener
  {
    id: 'url-opener',
    name: 'URL Opener',
    description: 'Bulk-open URLs · pause/stop/adjust mid-run',
    category: 'Productivity',
    accentColor: '#c084fc', // Purple
    status: 'active',
    badge: 'New',
    shortcut: '⌘O',
  },
  // 19. Cookie Editor
  {
    id: 'cookie-editor',
    name: 'Cookie Editor',
    description: 'List · search · add · edit · export cookies',
    category: 'Inspect',
    accentColor: '#fb923c', // Orange
    status: 'active',
    badge: 'New',
    shortcut: '⌘B',
  },
  // 20. CSS Inspector
  {
    id: 'css-inspector',
    name: 'CSS Inspector',
    description: 'Live styles + computed values',
    category: 'Inspect',
    accentColor: '#a78bfa', // Purple / Lavender
    status: 'active',
    badge: 'New',
    shortcut: '⌘D',
  },
  // 21. Layout Tools
  {
    id: 'layout-tools',
    name: 'Layout Tools',
    description: 'Box model · flex/grid · parents · children',
    category: 'Inspect',
    accentColor: '#38bdf8', // Sky Blue
    status: 'active',
    badge: 'New',
    shortcut: '⌘G',
  },
  // 22. Accessibility
  {
    id: 'accessibility',
    name: 'Accessibility',
    description: 'Contrast · alt text · ARIA · headings · labels',
    category: 'Inspect',
    accentColor: '#84cc16', // Lime Green
    status: 'active',
    badge: 'New',
    shortcut: '⌘H',
  },
  // 23. AI Assistant
  {
    id: 'ai-assistant',
    name: 'AI Assistant',
    description: 'BYOK chat over OpenAI-compat · page context · streaming',
    category: 'Productivity',
    accentColor: '#c084fc', // Purple / Lavender
    status: 'active',
    badge: 'New',
    shortcut: '⌘N',
  },
  // 24. Font Changer
  {
    id: 'font-changer',
    name: 'Font Changer',
    description: 'Pick element · 50+ Google Fonts · live preview',
    category: 'Design',
    accentColor: '#10b981', // Emerald / Teal
    status: 'active',
    badge: 'New',
    shortcut: '⌘V',
  },
  // 25. Pattern Background
  {
    id: 'pattern-background',
    name: 'Pattern Background',
    description: '8 patterns · live preview · presets · copy CSS',
    category: 'Design',
    accentColor: '#00f0ff', // Electric Cyan
    status: 'active',
    badge: 'New',
    shortcut: '⌘Z',
  },
  // 26. Dark Mode
  {
    id: 'dark-mode',
    name: 'Dark Mode',
    description: 'Force dark on any site · per-domain · brightness',
    category: 'Design',
    accentColor: '#818cf8', // Soft Indigo / Periwinkle
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧D',
  },
  // 27. Code Injection
  {
    id: 'code-injection',
    name: 'Code Injection',
    description: 'JS · CSS · HTML · per-domain drafts + snippets',
    category: 'Inspect',
    accentColor: '#f97316', // Orange
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧J',
  },
  // 28. Live Text Editor
  {
    id: 'live-text-editor',
    name: 'Live Text Editor',
    description: 'Click to edit · track changes · export HTML',
    category: 'Inspect',
    accentColor: '#f43f5e', // Coral / Rose
    status: 'active',
    badge: 'New',
    shortcut: '⌥⇧E',
  },
];

export const AUZAAR_TOOLS = TOOLBOX_TOOLS;


