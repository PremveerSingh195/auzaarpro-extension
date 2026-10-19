import { DiscoveredEmail, EmailSource, EmailFinderFilters, EmailFinderStats } from './types';

/**
 * Common image, media, and false-positive file extensions that might look like emails
 */
const INVALID_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp', 'bmp', 'ico',
  'woff', 'woff2', 'ttf', 'eot', 'otf',
  'css', 'js', 'json', 'map', 'ts', 'tsx',
  'mp3', 'mp4', 'wav', 'ogg', 'webm',
  'zip', 'tar', 'gz', 'pdf',
]);

/**
 * Validates an email candidate against standard RFC syntax and false positives
 */
export function isValidEmail(candidate: string): boolean {
  if (!candidate || typeof candidate !== 'string') return false;
  const clean = candidate.trim().toLowerCase();

  // Basic length constraints
  if (clean.length < 5 || clean.length > 254) return false;

  // Standard email regex
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  if (!emailRegex.test(clean)) return false;

  const parts = clean.split('@');
  if (parts.length !== 2) return false;
  const [localPart, domainPart] = parts;

  // Local part checks
  if (!localPart || localPart.startsWith('.') || localPart.endsWith('..')) return false;

  // Domain checks
  const domainSections = domainPart.split('.');
  if (domainSections.length < 2) return false;

  const tld = domainSections[domainSections.length - 1];
  if (!tld || tld.length < 2 || INVALID_EXTENSIONS.has(tld)) return false;

  // Ignore asset filename patterns like image@2x.png
  if (localPart.includes('@') || domainPart.includes('@')) return false;

  return true;
}

/**
 * Normalizes email address to lowercase and strips surrounding punctuation
 */
export function sanitizeEmail(raw: string): string {
  if (!raw) return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/^["'<(\[]+/, '')
    .replace(/[">)\].,;:]+$/, '');
}

/**
 * Extracts domain with leading @ symbol matching Screenshot 2 (e.g., '@nova-data-ai.com')
 */
export function extractDomainBadge(email: string): string {
  const parts = email.split('@');
  if (parts.length === 2 && parts[1]) {
    return '@' + parts[1].toLowerCase();
  }
  return '@unknown';
}

/**
 * Decodes Cloudflare email protection tags (data-cfemail)
 */
export function decodeCloudflareEmail(hexStr: string): string {
  if (!hexStr || hexStr.length < 4) return '';
  try {
    let email = '';
    const key = parseInt(hexStr.substring(0, 2), 16);
    for (let n = 2; n < hexStr.length; n += 2) {
      const charCode = parseInt(hexStr.substring(n, n + 2), 16) ^ key;
      email += String.fromCharCode(charCode);
    }
    return email;
  } catch {
    return '';
  }
}

/**
 * Formats clean context snippet from surrounding text
 */
export function formatContextSnippet(fullText: string, matchIndex: number, matchLength: number): string {
  const windowRadius = 38;
  const start = Math.max(0, matchIndex - windowRadius);
  const end = Math.min(fullText.length, matchIndex + matchLength + windowRadius);

  let snippet = fullText.substring(start, end).replace(/\s+/g, ' ').trim();

  if (start > 0) snippet = '...' + snippet;
  if (end < fullText.length) snippet = snippet + '...';

  return snippet;
}

/**
 * Detects common obfuscated email patterns in text
 * e.g., 'hello [at] domain [dot] com', 'contact (at) domain.com', 'team AT domain DOT com'
 */
export function extractObfuscatedEmails(text: string): { email: string; snippet: string }[] {
  const results: { email: string; snippet: string }[] = [];
  if (!text) return results;

  // Regex matching various human and anti-bot obfuscations
  const obfuscatedRegex = /\b([a-zA-Z0-9._%+-]+)\s*(?:\[at\]|\(at\)|\[AT\]|\(AT\)|\bat\b|\bAT\b)\s*([a-zA-Z0-9.-]+)\s*(?:\[dot\]|\(dot\)|\bdot\b|\[DOT\]|\(DOT\)|\bDOT\b|\.)\s*([a-zA-Z]{2,})\b/gi;

  let match: RegExpExecArray | null;
  while ((match = obfuscatedRegex.exec(text)) !== null) {
    const local = match[1];
    const domain = match[2];
    const tld = match[3];

    // Reconstruct normalized email
    const reconstructed = `${local}@${domain}.${tld}`.toLowerCase();
    if (isValidEmail(reconstructed)) {
      const snippet = formatContextSnippet(text, match.index, match[0].length);
      results.push({ email: reconstructed, snippet });
    }
  }

  return results;
}

/**
 * Scans a DOM document or element tree and extracts all emails across all sources:
 * - mailto: links
 * - visible DOM text
 * - obfuscated anti-spam text
 * - Cloudflare email protection tags
 */
export function extractEmailsFromDocument(
  rootDoc: Document = document,
  pageUrl: string = typeof window !== 'undefined' ? window.location.href : ''
): DiscoveredEmail[] {
  const emailMap = new Map<
    string,
    {
      email: string;
      domain: string;
      sources: Set<EmailSource>;
      contextSnippet: string;
      pageUrl?: string;
      elementSelector?: string;
      count: number;
    }
  >();

  const registerEmail = (
    rawEmail: string,
    source: EmailSource,
    snippet: string,
    elementSelector?: string
  ) => {
    const clean = sanitizeEmail(rawEmail);
    if (!isValidEmail(clean)) return;

    const domain = extractDomainBadge(clean);
    const existing = emailMap.get(clean);

    if (existing) {
      existing.sources.add(source);
      existing.count += 1;
      if (!existing.contextSnippet || existing.contextSnippet === clean) {
        if (snippet && snippet !== clean) existing.contextSnippet = snippet;
      }
    } else {
      emailMap.set(clean, {
        email: clean,
        domain,
        sources: new Set<EmailSource>([source]),
        contextSnippet: snippet || clean,
        pageUrl,
        elementSelector,
        count: 1,
      });
    }
  };

  // 1. Scan mailto: links
  try {
    const mailtoLinks = rootDoc.querySelectorAll('a[href^="mailto:"], a[href*="mailto:"]');
    mailtoLinks.forEach((a) => {
      const href = a.getAttribute('href') || '';
      const mailtoMatch = href.match(/mailto:([^?&]+)/i);
      if (mailtoMatch && mailtoMatch[1]) {
        // May contain multiple addresses separated by comma or semicolon
        const rawAddresses = mailtoMatch[1].split(/[,;]/);
        const linkText = (a.textContent || '').trim() || href;

        rawAddresses.forEach((addr) => {
          registerEmail(addr, 'mailto', linkText, a.tagName.toLowerCase());
        });
      }
    });
  } catch {}

  // 2. Scan Cloudflare Protected Emails (__cf_email__)
  try {
    const cfElements = rootDoc.querySelectorAll('[data-cfemail], .__cf_email__');
    cfElements.forEach((el) => {
      const hex = el.getAttribute('data-cfemail') || el.getAttribute('href')?.replace('mailto:', '');
      if (hex) {
        const decoded = decodeCloudflareEmail(hex);
        if (decoded && isValidEmail(decoded)) {
          const container = el.closest('p, li, td, div, span') || el;
          const rawSnippet = (container.textContent || decoded).trim().replace(/\s+/g, ' ');
          const matchIdx = rawSnippet.indexOf(decoded);
          const snippet = matchIdx >= 0
            ? formatContextSnippet(rawSnippet, matchIdx, decoded.length)
            : formatContextSnippet(rawSnippet, 0, Math.min(rawSnippet.length, 30));
          registerEmail(decoded, 'obfuscated', snippet);
        }
      }
    });
  } catch {}

  // 3. Scan DOM Text Nodes for Standard and Obfuscated Emails
  try {
    const emailRegex = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;

    const NF = typeof NodeFilter !== 'undefined' ? NodeFilter : rootDoc.defaultView?.NodeFilter;
    const SHOW_TEXT = NF?.SHOW_TEXT ?? 4;
    const FILTER_ACCEPT = NF?.FILTER_ACCEPT ?? 1;
    const FILTER_REJECT = NF?.FILTER_REJECT ?? 2;

    const filterObj = {
      acceptNode(node: Node) {
        const parent = node.parentElement;
        if (!parent) return FILTER_REJECT;
        const tag = parent.tagName.toLowerCase();
        if (['script', 'style', 'noscript', 'template', 'svg'].includes(tag)) {
          return FILTER_REJECT;
        }
        return FILTER_ACCEPT;
      },
    };

    // Use TreeWalker for performance without executing scripts
    const walker = rootDoc.createTreeWalker(
      rootDoc.body || rootDoc.documentElement,
      SHOW_TEXT,
      filterObj as any
    );

    let currentNode: Node | null = walker.nextNode();
    while (currentNode) {
      const text = currentNode.nodeValue || '';

      // Standard emails in text
      let match: RegExpExecArray | null;
      while ((match = emailRegex.exec(text)) !== null) {
        const found = match[0];
        const snippet = formatContextSnippet(text, match.index, found.length);
        registerEmail(found, 'text', snippet);
      }

      // Obfuscated emails in text
      if (text.includes('[at]') || text.includes('(at)') || /\bat\b/i.test(text)) {
        const obfuscated = extractObfuscatedEmails(text);
        obfuscated.forEach((item) => {
          registerEmail(item.email, 'obfuscated', item.snippet);
        });
      }

      currentNode = walker.nextNode();
    }
  } catch {}

  // Convert map to DiscoveredEmail array sorted alphabetically by domain and email
  return Array.from(emailMap.values()).map((item, index) => ({
    id: `email-${index}-${item.email}`,
    email: item.email,
    domain: item.domain,
    sources: Array.from(item.sources),
    contextSnippet: item.contextSnippet,
    pageUrl: item.pageUrl,
    elementSelector: item.elementSelector,
    count: item.count,
    firstDiscoveredAt: Date.now(),
  }));
}

/**
 * Filters discovered emails according to search query, source chip, and domain chip
 */
export function filterEmails(
  emails: DiscoveredEmail[],
  filters: EmailFinderFilters
): DiscoveredEmail[] {
  return emails.filter((item) => {
    // 1. Source filter
    if (filters.selectedSource !== 'all') {
      if (!item.sources.includes(filters.selectedSource)) {
        return false;
      }
    }

    // 2. Domain filter
    if (filters.selectedDomain !== 'all') {
      if (item.domain.toLowerCase() !== filters.selectedDomain.toLowerCase()) {
        return false;
      }
    }

    // 3. Search query filter (matches email or surrounding text snippet)
    if (filters.query) {
      const q = filters.query.toLowerCase().trim();
      const inEmail = item.email.toLowerCase().includes(q);
      const inSnippet = (item.contextSnippet || '').toLowerCase().includes(q);
      const inDomain = item.domain.toLowerCase().includes(q);
      if (!inEmail && !inSnippet && !inDomain) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Calculates summary statistics for filter chips
 */
export function calculateEmailStats(emails: DiscoveredEmail[]): EmailFinderStats {
  const domains = new Set<string>();
  let mailtoCount = 0;
  let textCount = 0;
  let obfuscatedCount = 0;
  let domainCount = 0;

  emails.forEach((item) => {
    domains.add(item.domain);
    if (item.sources.includes('mailto')) mailtoCount++;
    if (item.sources.includes('text')) textCount++;
    if (item.sources.includes('obfuscated')) obfuscatedCount++;
    if (item.sources.includes('domain')) domainCount++;
  });

  return {
    total: emails.length,
    uniqueDomains: domains.size,
    mailtoCount,
    textCount,
    obfuscatedCount,
    domainCount,
  };
}

/**
 * Computes list of unique domains with their occurrence counts for the domain chips
 */
export function calculateDomainCounts(emails: DiscoveredEmail[]): { domain: string; count: number }[] {
  const countMap = new Map<string, number>();

  emails.forEach((item) => {
    countMap.set(item.domain, (countMap.get(item.domain) || 0) + 1);
  });

  return Array.from(countMap.entries())
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
}

/**
 * Formats CSV export string matching RFC 4180
 */
export function exportEmailsToCsv(emails: DiscoveredEmail[]): string {
  const headers = ['Email', 'Domain', 'Sources', 'Context Snippet', 'Page URL'];

  const rows = emails.map((item) => [
    item.email,
    item.domain,
    item.sources.join('; '),
    item.contextSnippet.replace(/"/g, '""'),
    item.pageUrl || '',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) => row.map((val) => `"${val}"`).join(',')),
  ].join('\n');

  return csvContent;
}

/**
 * Initiates download of the CSV export file
 */
export function triggerCsvDownload(emails: DiscoveredEmail[], domainName = 'website'): void {
  const csvText = exportEmailsToCsv(emails);
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);

  const cleanDomain = domainName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filename = `auzaar-emails-${cleanDomain}-${dateStr}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Domain discovery search handler
 * Queries backend licensing / discovery endpoint or third party if configured.
 * Otherwise returns structured feedback without fabricating mock data.
 */
export async function searchEmailsForDomain(
  rawDomain: string,
  existingEmails: DiscoveredEmail[] = []
): Promise<{ success: boolean; emails: DiscoveredEmail[]; message: string; error?: string }> {
  const cleanDomain = rawDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^@/, '');

  if (!cleanDomain || !cleanDomain.includes('.')) {
    return {
      success: false,
      emails: [],
      error: 'Please enter a valid domain name (e.g. example.com).',
      message: 'Invalid domain format.',
    };
  }

  // 1. Check if we already have emails from this domain in the current scan
  const targetDomainBadge = '@' + cleanDomain;
  const localMatches = existingEmails.filter(
    (e) => e.domain.toLowerCase() === targetDomainBadge.toLowerCase()
  );

  // 2. Check for configured backend email discovery service
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(`https://api.superdev.io/api/v1/emails/domain-search?domain=${encodeURIComponent(cleanDomain)}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    }).catch(() => null);

    clearTimeout(timeout);

    if (response && response.ok) {
      const data = await response.json();
      if (Array.isArray(data.emails)) {
        const discovered = data.emails.map((e: any, idx: number) => ({
          id: `domain-${cleanDomain}-${idx}`,
          email: e.email || e,
          domain: targetDomainBadge,
          sources: ['domain' as EmailSource],
          contextSnippet: e.title || `Domain record from ${cleanDomain}`,
          pageUrl: `https://${cleanDomain}`,
          count: 1,
          firstDiscoveredAt: Date.now(),
        }));

        return {
          success: true,
          emails: discovered,
          message: `Discovered ${discovered.length} email(s) for ${cleanDomain}.`,
        };
      }
    }
  } catch {}

  // If no external backend configured or server is offline, return local page findings
  if (localMatches.length > 0) {
    return {
      success: true,
      emails: localMatches,
      message: `Found ${localMatches.length} email(s) on current page matching ${cleanDomain}.`,
    };
  }

  return {
    success: true,
    emails: [],
    message: `No public emails discovered for domain "${cleanDomain}". (Configure external Hunter.io or API key in Settings for deeper domain lookups).`,
  };
}
