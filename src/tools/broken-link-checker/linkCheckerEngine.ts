import { CheckedLink, LinkStatus, BrokenLinkSummary } from './types';

/**
 * Extracts all unique HTTP/HTTPS links from the document
 */
export function extractPageLinks(doc: Document = document): CheckedLink[] {
  const baseUrl = doc.location?.href || 'https://example.com';
  let baseHostname = '';
  try {
    baseHostname = new URL(baseUrl).hostname.toLowerCase();
  } catch {
    baseHostname = 'example.com';
  }

  // Find all links in the document
  const rawAnchors = Array.from(doc.querySelectorAll('a[href]')).filter((a) => {
    // Exclude links inside extension UI
    if (a.closest('auzaar-pro-root, tool-box-root, #auzaar-pro-app-root')) return false;
    return true;
  });

  const uniqueLinksMap = new Map<string, CheckedLink>();

  rawAnchors.forEach((a, idx) => {
    const rawHref = a.getAttribute('href')?.trim();
    if (!rawHref) return;

    // Ignore non-navigational schemes and in-page hashes
    const lowerHref = rawHref.toLowerCase();
    if (
      lowerHref.startsWith('javascript:') ||
      lowerHref.startsWith('mailto:') ||
      lowerHref.startsWith('tel:') ||
      lowerHref.startsWith('data:') ||
      lowerHref.startsWith('sms:') ||
      lowerHref.startsWith('#')
    ) {
      return;
    }

    try {
      const urlObj = new URL(rawHref, baseUrl);
      // Only check HTTP and HTTPS protocols
      if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') {
        return;
      }

      const fullUrl = urlObj.href;

      // Determine anchor text
      let text = (a.textContent || '').trim();
      if (!text) {
        text = a.getAttribute('title')?.trim() || a.getAttribute('aria-label')?.trim() || '';
      }
      if (!text) {
        const img = a.querySelector('img');
        if (img) {
          text = img.getAttribute('alt')?.trim() || img.getAttribute('title')?.trim() || '';
        }
      }
      if (!text) {
        // Fallback to path or host
        text = urlObj.pathname.length > 1 ? urlObj.pathname : urlObj.hostname;
      }
      // Clean up whitespace
      text = text.replace(/\s+/g, ' ').slice(0, 80);

      const isInternal = urlObj.hostname.toLowerCase() === baseHostname;

      if (!uniqueLinksMap.has(fullUrl)) {
        uniqueLinksMap.set(fullUrl, {
          id: `link-${idx}-${Date.now()}`,
          url: fullUrl,
          text: text || '(no anchor text)',
          isInternal,
          status: 'pending',
        });
      } else if (text && uniqueLinksMap.get(fullUrl)?.text === '(no anchor text)') {
        // Upgrade anchor text if a better one was found
        const existing = uniqueLinksMap.get(fullUrl)!;
        existing.text = text;
      }
    } catch {
      // Malformed URL, ignore
    }
  });

  return Array.from(uniqueLinksMap.values());
}

/**
 * Checks a single link using background service worker (CORS-free) with fallback
 */
export async function checkSingleLink(
  url: string,
  timeoutMs = 9000
): Promise<{
  status: LinkStatus;
  statusCode?: number;
  statusText?: string;
  timeMs?: number;
  error?: string;
}> {
  // 1. Try background worker via chrome.runtime.sendMessage
  if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
    try {
      const response = await new Promise<any>((resolve, reject) => {
        const timer = setTimeout(() => {
          resolve({ success: false, error: 'Request timed out' });
        }, timeoutMs);

        // Try HEAD first
        chrome.runtime.sendMessage(
          {
            type: 'EXECUTE_API_REQUEST',
            request: {
              method: 'HEAD',
              url,
              headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; AuzaarProLinkChecker/1.0)',
                Accept: '*/*',
              },
            },
          },
          (res) => {
            clearTimeout(timer);
            if (chrome.runtime.lastError) {
              resolve({ success: false, error: chrome.runtime.lastError.message });
            } else {
              resolve(res);
            }
          }
        );
      });

      if (response && response.success && response.response) {
        const { status, statusText, timeMs } = response.response;

        // If server disallows HEAD (405 Method Not Allowed), retry with GET
        if (status === 405) {
          const retryGet = await new Promise<any>((resolve) => {
            chrome.runtime.sendMessage(
              {
                type: 'EXECUTE_API_REQUEST',
                request: { method: 'GET', url },
              },
              (res) => resolve(res)
            );
          });
          if (retryGet && retryGet.success && retryGet.response) {
            return interpretStatusCode(retryGet.response.status, retryGet.response.statusText, retryGet.response.timeMs);
          }
        }

        return interpretStatusCode(status, statusText, timeMs);
      }

      if (response && !response.success) {
        return {
          status: 'unverified',
          error: response.error || 'Network error',
        };
      }
    } catch (err: any) {
      console.warn('[Auzaar Pro] Background link check failed, falling back to direct fetch:', err);
    }
  }

  // 2. Direct fetch fallback (for local test runner or when background worker is unavailable)
  const startTime = Date.now();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    let res = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
    }).catch(async (err) => {
      // Retry with GET on method failure
      return await fetch(url, { method: 'GET', signal: controller.signal });
    });

    clearTimeout(timeout);
    const timeMs = Date.now() - startTime;
    return interpretStatusCode(res.status, res.statusText, timeMs);
  } catch (err: any) {
    const timeMs = Date.now() - startTime;
    return {
      status: 'unverified',
      timeMs,
      error: err?.message || 'Connection failed',
    };
  }
}

/**
 * Interprets HTTP status code into categorized link result
 */
export function interpretStatusCode(
  statusCode: number,
  statusText = '',
  timeMs = 0
): {
  status: LinkStatus;
  statusCode: number;
  statusText: string;
  timeMs: number;
} {
  let status: LinkStatus = 'ok';

  if (statusCode >= 200 && statusCode < 300) {
    status = 'ok';
  } else if (statusCode >= 300 && statusCode < 400) {
    status = 'redirect';
  } else if (statusCode === 401 || statusCode === 403 || statusCode === 429) {
    status = 'restricted';
  } else if (statusCode === 404 || statusCode === 410 || (statusCode >= 500 && statusCode < 600)) {
    status = 'broken';
  } else {
    status = 'unverified';
  }

  return {
    status,
    statusCode,
    statusText: statusText || (statusCode === 200 ? 'OK' : ''),
    timeMs,
  };
}

/**
 * Calculates summary metrics for the header card
 */
export function calculateSummary(links: CheckedLink[]): BrokenLinkSummary {
  let checked = 0;
  let issues = 0;
  let okCount = 0;
  let brokenCount = 0;
  let pendingCount = 0;
  let internalCount = 0;
  let externalCount = 0;

  links.forEach((l) => {
    if (l.isInternal) internalCount++;
    else externalCount++;

    if (l.status === 'pending' || l.status === 'checking') {
      pendingCount++;
    } else {
      checked++;
      if (l.status === 'ok' || l.status === 'redirect') {
        okCount++;
      } else if (l.status === 'broken' || l.status === 'restricted' || l.status === 'unverified') {
        if (l.status === 'broken') brokenCount++;
        issues++;
      }
    }
  });

  return {
    total: links.length,
    checked,
    issues,
    okCount,
    brokenCount,
    pendingCount,
    internalCount,
    externalCount,
  };
}

/**
 * Exports link scan results to CSV
 */
export function exportLinksToCsv(links: CheckedLink[]): string {
  const headers = ['URL', 'Anchor Text', 'Scope', 'Status', 'HTTP Code', 'Response Time (ms)', 'Error'];

  const escapeCell = (val: string | number | undefined | null) => {
    if (val === null || val === undefined) return '""';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = links.map((l) => [
    escapeCell(l.url),
    escapeCell(l.text),
    escapeCell(l.isInternal ? 'Internal' : 'External'),
    escapeCell(l.status.toUpperCase()),
    escapeCell(l.statusCode || ''),
    escapeCell(l.timeMs !== undefined ? `${l.timeMs}` : ''),
    escapeCell(l.error || ''),
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

/**
 * Exports link scan results to formatted JSON
 */
export function exportLinksToJson(links: CheckedLink[]): string {
  const data = links.map((l) => ({
    url: l.url,
    text: l.text,
    isInternal: l.isInternal,
    status: l.status,
    statusCode: l.statusCode,
    statusText: l.statusText,
    timeMs: l.timeMs,
    error: l.error,
  }));
  return JSON.stringify(data, null, 2);
}

/**
 * Triggers file download in browser
 */
export function downloadFile(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
