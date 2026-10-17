import { CookieItem, CookieFormData } from './types';

/**
 * Fetches all cookies for the current active page URL via extension background script
 */
export async function fetchCookies(pageUrl: string): Promise<CookieItem[]> {
  return new Promise((resolve) => {
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        chrome.runtime.sendMessage(
          {
            type: 'GET_COOKIES',
            url: pageUrl,
          },
          (res) => {
            if (chrome.runtime.lastError || res?.error) {
              console.warn('[Cookie Editor] Background cookie fetch error, using fallback:', res?.error);
              resolve(getFallbackCookies());
            } else if (Array.isArray(res?.cookies) && res.cookies.length > 0) {
              resolve(res.cookies);
            } else {
              // Try fallback if empty
              const fallback = getFallbackCookies();
              resolve(fallback.length > 0 ? fallback : (res?.cookies || []));
            }
          }
        );
      } else {
        resolve(getFallbackCookies());
      }
    } catch {
      resolve(getFallbackCookies());
    }
  });
}

/**
 * Fallback parser for document.cookie
 */
function getFallbackCookies(): CookieItem[] {
  if (typeof document === 'undefined' || !document.cookie) return [];
  const raw = document.cookie;
  const pairs = raw.split(';');
  const hostname = window.location?.hostname || 'localhost';

  return pairs
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => {
      const eqIdx = p.indexOf('=');
      const name = eqIdx > -1 ? p.substring(0, eqIdx).trim() : p;
      const value = eqIdx > -1 ? p.substring(eqIdx + 1).trim() : '';
      return {
        name,
        value,
        domain: hostname,
        path: '/',
        secure: window.location?.protocol === 'https:',
        httpOnly: false,
        sameSite: 'lax' as const,
        session: true,
      };
    });
}

/**
 * Saves (creates or edits) a cookie via background service worker
 */
export async function saveCookie(
  form: CookieFormData,
  pageUrl: string
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    let cleanDomain = form.domain.trim();
    if (!cleanDomain) {
      try {
        cleanDomain = new URL(pageUrl).hostname;
      } catch {
        cleanDomain = 'localhost';
      }
    }

    const cleanPath = form.path.trim() || '/';
    const isHttps = pageUrl.startsWith('https://') || form.secure;
    const protocol = isHttps ? 'https://' : 'http://';
    const cookieUrl = `${protocol}${cleanDomain.replace(/^\./, '')}${cleanPath.startsWith('/') ? cleanPath : '/' + cleanPath}`;

    let sameSiteVal: 'no_restriction' | 'lax' | 'strict' | 'unspecified' = 'lax';
    if (form.sameSite === 'Strict') sameSiteVal = 'strict';
    else if (form.sameSite === 'None') sameSiteVal = 'no_restriction';
    else if (form.sameSite === 'Unspecified') sameSiteVal = 'unspecified';

    const details: any = {
      url: cookieUrl,
      name: form.name.trim(),
      value: form.value,
      domain: cleanDomain,
      path: cleanPath,
      secure: form.secure,
      httpOnly: form.httpOnly,
      sameSite: sameSiteVal,
    };

    if (form.expiresType === 'On date' && form.expirationDateStr) {
      const ts = Math.floor(new Date(form.expirationDateStr).getTime() / 1000);
      if (!isNaN(ts) && ts > 0) {
        details.expirationDate = ts;
      }
    }

    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        chrome.runtime.sendMessage(
          {
            type: 'SET_COOKIE',
            details,
          },
          (res) => {
            if (chrome.runtime.lastError || res?.error) {
              resolve({ success: false, error: res?.error || chrome.runtime.lastError?.message });
            } else {
              resolve({ success: true });
            }
          }
        );
      } else {
        // Fallback document.cookie assignment
        document.cookie = `${details.name}=${encodeURIComponent(details.value)}; path=${details.path}`;
        resolve({ success: true });
      }
    } catch (e: any) {
      resolve({ success: false, error: e?.message || 'Failed to save cookie' });
    }
  });
}

/**
 * Deletes a cookie
 */
export async function deleteCookie(
  cookie: CookieItem,
  pageUrl: string
): Promise<{ success: boolean; error?: string }> {
  return new Promise((resolve) => {
    let cleanDomain = cookie.domain.replace(/^\./, '');
    const cleanPath = cookie.path.startsWith('/') ? cookie.path : '/' + cookie.path;
    const protocol = cookie.secure ? 'https://' : 'http://';
    const cookieUrl = `${protocol}${cleanDomain}${cleanPath}`;

    try {
      if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
        chrome.runtime.sendMessage(
          {
            type: 'REMOVE_COOKIE',
            url: cookieUrl,
            name: cookie.name,
            storeId: cookie.storeId,
          },
          (res) => {
            if (chrome.runtime.lastError || res?.error) {
              resolve({ success: false, error: res?.error || chrome.runtime.lastError?.message });
            } else {
              resolve({ success: true });
            }
          }
        );
      } else {
        document.cookie = `${cookie.name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=${cookie.path}`;
        resolve({ success: true });
      }
    } catch (e: any) {
      resolve({ success: false, error: e?.message || 'Failed to remove cookie' });
    }
  });
}

/**
 * Formats expiration timestamp into readable badge string
 * (e.g. "Session", "21m", "3mo", "12mo", "19d", "1y", "7d")
 */
export function formatExpiryLabel(cookie: CookieItem): string {
  if (cookie.session || !cookie.expirationDate) {
    return 'Session';
  }

  const nowSec = Date.now() / 1000;
  const diffSec = cookie.expirationDate - nowSec;

  if (diffSec <= 0) return 'Expired';

  const minutes = Math.round(diffSec / 60);
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.round(diffSec / 3600);
  if (hours < 24) return `${hours}h`;

  const days = Math.round(diffSec / 86400);
  if (days < 30) return `${days}d`;

  const months = Math.round(diffSec / (86400 * 30));
  if (months < 12) return `${months}mo`;

  const years = Math.round(diffSec / (86400 * 365));
  return `${years}y`;
}

/**
 * Exports cookies as formatted JSON
 */
export function exportCookiesAsJson(cookies: CookieItem[]): string {
  return JSON.stringify(cookies, null, 2);
}

/**
 * Exports cookies in standard Netscape format
 */
export function exportCookiesAsNetscapeTxt(cookies: CookieItem[]): string {
  const header = [
    '# Netscape HTTP Cookie File',
    '# http://curl.haxx.se/rfc/cookie_spec.html',
    '# This file was generated by Auzaar Pro Cookie Editor',
    '',
  ];

  const lines = cookies.map((c) => {
    const domain = c.domain.startsWith('.') ? c.domain : '.' + c.domain;
    const includeSubdomains = 'TRUE';
    const path = c.path || '/';
    const secure = c.secure ? 'TRUE' : 'FALSE';
    const expiry = c.session ? '0' : Math.floor(c.expirationDate || 0).toString();
    const name = c.name;
    const value = c.value;
    return `${domain}\t${includeSubdomains}\t${path}\t${secure}\t${expiry}\t${name}\t${value}`;
  });

  return [...header, ...lines].join('\n');
}

/**
 * Triggers file download in browser
 */
export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
