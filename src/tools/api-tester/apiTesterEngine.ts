import {
  ApiRequest,
  ApiResponse,
  ApiHistoryItem,
  HttpMethod,
  KeyValueParam,
} from './types';

const HISTORY_STORAGE_KEY = 'auzaar_api_tester_history';

/**
 * Returns brand accent color for HTTP methods matching REST client standards
 */
export function getMethodColor(method: HttpMethod): string {
  switch (method) {
    case 'GET':
      return '#22c55e'; // Vibrant green matching Screenshot 2 & 3
    case 'POST':
      return '#3b82f6'; // Blue
    case 'PUT':
      return '#f97316'; // Orange
    case 'PATCH':
      return '#a855f7'; // Purple
    case 'DELETE':
      return '#ef4444'; // Red
    case 'HEAD':
      return '#14b8a6'; // Teal
    case 'OPTIONS':
      return '#94a3b8'; // Grey
    default:
      return '#22c55e';
  }
}

/**
 * Returns badge styling based on HTTP response status code
 */
export function getStatusBadgeColor(status: number): { bg: string; text: string; border: string } {
  if (status >= 200 && status < 300) {
    return {
      bg: 'rgba(34, 197, 94, 0.15)',
      text: '#22c55e',
      border: 'rgba(34, 197, 94, 0.35)',
    };
  }
  if (status >= 300 && status < 400) {
    return {
      bg: 'rgba(59, 130, 246, 0.15)',
      text: '#3b82f6',
      border: 'rgba(59, 130, 246, 0.35)',
    };
  }
  if (status >= 400 && status < 500) {
    // Screenshot 3 has 404 in yellow/amber badge
    return {
      bg: 'rgba(234, 179, 8, 0.15)',
      text: '#eab308',
      border: 'rgba(234, 179, 8, 0.35)',
    };
  }
  // 5xx or error
  return {
    bg: 'rgba(239, 68, 68, 0.15)',
    text: '#ef4444',
    border: 'rgba(239, 68, 68, 0.35)',
  };
}

/**
 * Formats byte size matching Screenshot 3: "53 B", "1.2 KB", etc.
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const val = bytes / Math.pow(k, i);
  return `${val.toFixed(val >= 10 ? 0 : 1)} ${sizes[i]}`;
}

/**
 * Builds full URL appending active query parameters
 */
export function buildFullUrl(rawUrl: string, params: KeyValueParam[]): string {
  if (!rawUrl) return '';
  const activeParams = params.filter((p) => p.enabled && p.key.trim().length > 0);
  if (activeParams.length === 0) return rawUrl;

  try {
    // If relative or no protocol, use a dummy base to parse
    const hasProtocol = rawUrl.startsWith('http://') || rawUrl.startsWith('https://');
    const parseUrl = hasProtocol ? rawUrl : `https://${rawUrl}`;
    const urlObj = new URL(parseUrl);

    activeParams.forEach((p) => {
      urlObj.searchParams.set(p.key.trim(), p.value);
    });

    if (!hasProtocol) {
      return urlObj.toString().replace(/^https:\/\//, '');
    }
    return urlObj.toString();
  } catch {
    // Fallback simple query string join
    const hasQuery = rawUrl.includes('?');
    const queryString = activeParams
      .map((p) => `${encodeURIComponent(p.key.trim())}=${encodeURIComponent(p.value)}`)
      .join('&');
    return `${rawUrl}${hasQuery ? '&' : '?'}${queryString}`;
  }
}

/**
 * Parses query parameters from a URL into key-value pairs
 */
export function parseUrlParams(fullUrl: string): { baseUrl: string; params: KeyValueParam[] } {
  if (!fullUrl) return { baseUrl: '', params: [] };

  try {
    const hasProtocol = fullUrl.startsWith('http://') || fullUrl.startsWith('https://');
    const parseUrl = hasProtocol ? fullUrl : `https://${fullUrl}`;
    const urlObj = new URL(parseUrl);

    const params: KeyValueParam[] = [];
    urlObj.searchParams.forEach((value, key) => {
      params.push({
        id: `param-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        key,
        value,
        enabled: true,
      });
    });

    urlObj.search = '';
    const baseUrl = hasProtocol ? urlObj.toString() : urlObj.toString().replace(/^https:\/\//, '');
    return { baseUrl, params };
  } catch {
    const qIndex = fullUrl.indexOf('?');
    if (qIndex === -1) {
      return { baseUrl: fullUrl, params: [] };
    }
    const baseUrl = fullUrl.slice(0, qIndex);
    const search = fullUrl.slice(qIndex + 1);
    const params: KeyValueParam[] = [];
    const searchParams = new URLSearchParams(search);
    searchParams.forEach((value, key) => {
      params.push({
        id: `param-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        key,
        value,
        enabled: true,
      });
    });
    return { baseUrl, params };
  }
}

/**
 * Validates JSON text
 */
export function validateJson(str: string): { isValid: boolean; error?: string } {
  if (!str || str.trim().length === 0) return { isValid: true };
  try {
    JSON.parse(str);
    return { isValid: true };
  } catch (err: any) {
    return { isValid: false, error: err?.message || 'Invalid JSON syntax' };
  }
}

/**
 * Prettifies JSON string with 2-space indentation
 */
export function formatJson(str: string): string {
  if (!str) return '';
  try {
    const parsed = JSON.parse(str);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return str;
  }
}

/**
 * Executes API request through Chrome background service worker (CORS-free)
 * with graceful direct fetch fallback
 */
export async function executeApiRequest(req: ApiRequest): Promise<ApiResponse> {
  const finalUrl = buildFullUrl(req.url, req.params);

  // Build headers object
  const headerRecord: Record<string, string> = {};
  req.headers.forEach((h) => {
    if (h.enabled && h.key.trim()) {
      headerRecord[h.key.trim()] = h.value;
    }
  });

  // Prepare body
  let bodyPayload: string | undefined = undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    if (req.bodyType === 'json') {
      bodyPayload = req.bodyContent;
      if (!Object.keys(headerRecord).some((k) => k.toLowerCase() === 'content-type')) {
        headerRecord['Content-Type'] = 'application/json';
      }
    } else if (req.bodyType === 'raw') {
      bodyPayload = req.bodyContent;
    } else if (req.bodyType === 'urlencoded') {
      bodyPayload = req.bodyContent;
      if (!Object.keys(headerRecord).some((k) => k.toLowerCase() === 'content-type')) {
        headerRecord['Content-Type'] = 'application/x-www-form-urlencoded';
      }
    }
  }

  // 1. Try background worker via chrome.runtime.sendMessage (CORS-free!)
  if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
    try {
      const response = await new Promise<{ success: boolean; response?: ApiResponse; error?: string }>(
        (resolve, reject) => {
          const timeout = setTimeout(() => {
            reject(new Error('Request timed out after 30 seconds'));
          }, 30000);

          chrome.runtime.sendMessage(
            {
              type: 'EXECUTE_API_REQUEST',
              request: {
                method: req.method,
                url: finalUrl,
                headers: headerRecord,
                body: bodyPayload,
              },
            },
            (res) => {
              clearTimeout(timeout);
              if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
              } else {
                resolve(res);
              }
            }
          );
        }
      );

      if (response && response.success && response.response) {
        return response.response;
      }
      if (response && !response.success) {
        throw new Error(response.error || 'API request failed');
      }
    } catch (err: any) {
      console.warn('[Auzaar Pro] Background service worker request failed, falling back to direct fetch:', err);
    }
  }

  // 2. Direct fetch fallback (for local test runner or when background worker is unavailable)
  const startTime = Date.now();
  const fetchRes = await fetch(finalUrl, {
    method: req.method,
    headers: headerRecord,
    body: bodyPayload,
  });

  const timeMs = Date.now() - startTime;
  const text = await fetchRes.text();
  const contentType = fetchRes.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json') || (() => {
    try {
      JSON.parse(text);
      return true;
    } catch {
      return false;
    }
  })();

  const headersList: [string, string][] = [];
  fetchRes.headers.forEach((val, key) => {
    headersList.push([key, val]);
  });

  const sizeBytes = new Blob([text]).size;

  return {
    status: fetchRes.status,
    statusText: fetchRes.statusText || (fetchRes.status === 200 ? 'OK' : ''),
    headers: headersList,
    data: text,
    timeMs,
    sizeBytes,
    isJson,
    contentType,
  };
}

/**
 * Loads saved API history from localStorage
 */
export function loadApiHistory(): ApiHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // Ignore
  }
  return [];
}

/**
 * Saves a request to history (max 30 items)
 */
export function saveApiHistory(item: ApiHistoryItem): void {
  try {
    const history = loadApiHistory();
    // Prepend new item, remove duplicates by method + url
    const filtered = history.filter((h) => !(h.method === item.method && h.url === item.url));
    const updated = [item, ...filtered].slice(0, 30);
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
}

/**
 * Clears saved history
 */
export function clearApiHistory(): void {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
