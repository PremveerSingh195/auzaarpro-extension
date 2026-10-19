import { EncoderFormat, EncoderMode, FormatMetadata, ProcessResult } from './types';

/**
 * Format configurations matching Screenshots 1 & 2
 */
export const FORMATS: FormatMetadata[] = [
  {
    id: 'base64',
    label: 'Base64',
    supportsDecode: true,
    encodeLabel: 'Encode',
    decodeLabel: 'Decode',
    placeholderEncode: 'Plain text to encode into Base64...',
    placeholderDecode: 'Base64 string to decode into plain text...',
  },
  {
    id: 'url',
    label: 'URL',
    supportsDecode: true,
    encodeLabel: 'Encode',
    decodeLabel: 'Decode',
    placeholderEncode: 'https://example.com/search?q=hello world & test=1',
    placeholderDecode: 'https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello%20world',
  },
  {
    id: 'html',
    label: 'HTML entities',
    supportsDecode: true,
    encodeLabel: 'Encode',
    decodeLabel: 'Decode',
    placeholderEncode: '<div class="alert">Hello & "Welcome"!</div>',
    placeholderDecode: '&lt;div class=&quot;alert&quot;&gt;Hello &amp; &quot;Welcome&quot;!&lt;/div&gt;',
  },
  {
    id: 'hex',
    label: 'Hex',
    supportsDecode: true,
    encodeLabel: 'Encode',
    decodeLabel: 'Decode',
    placeholderEncode: 'Hello World',
    placeholderDecode: '48 65 6c 6c 6f 20 57 6f 72 6c 64',
  },
  {
    id: 'unicode',
    label: 'Unicode escape',
    supportsDecode: true,
    encodeLabel: 'Encode',
    decodeLabel: 'Decode',
    placeholderEncode: 'Hello 🚀 世界',
    placeholderDecode: '\\u0048\\u0065\\u006c\\u006c\\u006f\\u0020\\u{1F680}\\u0020\\u4e16\\u754c',
  },
  {
    id: 'md5',
    label: 'MD5',
    supportsDecode: false,
    encodeLabel: 'Hash',
    placeholderEncode: 'Text to hash using MD5...',
    placeholderDecode: 'One-way hash (MD5 cannot be reversed)',
  },
  {
    id: 'sha1',
    label: 'SHA-1',
    supportsDecode: false,
    encodeLabel: 'Hash',
    placeholderEncode: 'Text to hash using SHA-1...',
    placeholderDecode: 'One-way hash (SHA-1 cannot be reversed)',
  },
  {
    id: 'sha256',
    label: 'SHA-256',
    supportsDecode: false,
    encodeLabel: 'Hash',
    placeholderEncode: 'Text to hash using SHA-256...',
    placeholderDecode: 'One-way hash (SHA-256 cannot be reversed)',
  },
  {
    id: 'json',
    label: 'JSON',
    supportsDecode: true,
    encodeLabel: 'Format',
    decodeLabel: 'Minify',
    placeholderEncode: '{"name":"Auzaar","features":["encode","decode"]}',
    placeholderDecode: '{\n  "name": "Auzaar",\n  "version": 1\n}',
  },
  {
    id: 'binary',
    label: 'Binary',
    supportsDecode: true,
    encodeLabel: 'Encode',
    decodeLabel: 'Decode',
    placeholderEncode: 'Hello',
    placeholderDecode: '01001000 01100101 01101100 01101100 01101111',
  },
  {
    id: 'jwt',
    label: 'JWT',
    supportsDecode: true,
    encodeLabel: 'Decode',
    decodeLabel: 'Decode',
    placeholderEncode: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    placeholderDecode: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  },
];

// ==========================================
// 1. BASE64 (UTF-8 Safe)
// ==========================================
export function encodeBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function decodeBase64(b64: string): string {
  try {
    const clean = b64.trim().replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    throw new Error('Invalid Base64 string: Non-base64 character found or invalid padding.');
  }
}

// ==========================================
// 2. URL ENCODE / DECODE
// ==========================================
export function encodeUrl(str: string): string {
  return encodeURIComponent(str);
}

export function decodeUrl(str: string): string {
  try {
    return decodeURIComponent(str.replace(/\+/g, ' '));
  } catch {
    throw new Error('Invalid URL-encoded string: Malformed percent-encoding sequence.');
  }
}

// ==========================================
// 3. HTML ENTITIES
// ==========================================
export function encodeHtmlEntities(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function decodeHtmlEntities(str: string): string {
  const named: Record<string, string> = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&apos;': "'",
    '&#39;': "'",
    '&#x27;': "'",
    '&#x2F;': '/',
    '&#47;': '/',
    '&nbsp;': ' ',
    '&copy;': '©',
    '&reg;': '®',
    '&trade;': '™',
    '&euro;': '€',
    '&pound;': '£',
    '&yen;': '¥',
  };

  return str
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|copy|reg|trade|euro|pound|yen|#39|#x27|#x2F|#47);/g, (match) => named[match] || match)
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

// ==========================================
// 4. HEXADECIMAL
// ==========================================
export function encodeHex(str: string): string {
  const bytes = new TextEncoder().encode(str);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join(' ');
}

export function decodeHex(hexStr: string): string {
  const trimmed = hexStr.trim();
  const withoutPrefix = trimmed.replace(/^0x/i, '');
  if (/[^0-9a-fA-F\s]/i.test(withoutPrefix)) {
    throw new Error('Invalid hex string: Contains non-hexadecimal characters.');
  }
  const clean = withoutPrefix.replace(/\s+/g, '');
  if (clean.length % 2 !== 0) {
    throw new Error('Invalid hex string: Must have an even number of characters.');
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.substring(i, i + 2), 16);
  }
  return new TextDecoder().decode(bytes);
}

// ==========================================
// 5. UNICODE ESCAPE
// ==========================================
export function encodeUnicode(str: string): string {
  return Array.from(str)
    .map((char) => {
      const code = char.codePointAt(0) || 0;
      if (code > 0xffff) {
        return `\\u{${code.toString(16).toUpperCase()}}`;
      }
      return `\\u${code.toString(16).padStart(4, '0').toUpperCase()}`;
    })
    .join('');
}

export function decodeUnicode(str: string): string {
  return str
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

// ==========================================
// 6. BINARY
// ==========================================
export function encodeBinary(str: string): string {
  const bytes = new TextEncoder().encode(str);
  return Array.from(bytes)
    .map((b) => b.toString(2).padStart(8, '0'))
    .join(' ');
}

export function decodeBinary(binStr: string): string {
  const trimmed = binStr.trim();
  if (/[^01\s]/.test(trimmed)) {
    throw new Error('Invalid binary string: Contains non-binary characters (only 0, 1, and spaces allowed).');
  }
  const clean = trimmed.replace(/\s+/g, '');
  if (clean.length === 0) return '';
  if (clean.length % 8 !== 0) {
    throw new Error('Invalid binary string: Length must be a multiple of 8 bits.');
  }
  const bytes = new Uint8Array(clean.length / 8);
  for (let i = 0; i < clean.length; i += 8) {
    bytes[i / 8] = parseInt(clean.substring(i, i + 8), 2);
  }
  return new TextDecoder().decode(bytes);
}

// ==========================================
// 7. JSON FORMAT & MINIFY
// ==========================================
export function formatJson(str: string): string {
  try {
    const parsed = JSON.parse(str);
    return JSON.stringify(parsed, null, 2);
  } catch (err: any) {
    throw new Error('Invalid JSON: ' + (err?.message || 'Check syntax'));
  }
}

export function minifyJson(str: string): string {
  try {
    const parsed = JSON.parse(str);
    return JSON.stringify(parsed);
  } catch (err: any) {
    throw new Error('Invalid JSON: ' + (err?.message || 'Check syntax'));
  }
}

// ==========================================
// 8. HASHES: SHA-1, SHA-256, MD5
// ==========================================
export async function hashSha256(str: string): Promise<string> {
  const data = new TextEncoder().encode(str);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('Web Cryptography API unavailable');
}

export async function hashSha1(str: string): Promise<string> {
  const data = new TextEncoder().encode(str);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-1', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  throw new Error('Web Cryptography API unavailable');
}

// Self-contained RFC 1321 MD5 Implementation
export function hashMd5(str: string): string {
  function safeAdd(x: number, y: number): number {
    const lsw = (x & 0xffff) + (y & 0xffff);
    const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
    return (msw << 16) | (lsw & 0xffff);
  }
  function bitRol(num: number, cnt: number): number {
    return (num << cnt) | (num >>> (32 - cnt));
  }
  function md5cmn(q: number, a: number, b: number, x: number, s: number, t: number): number {
    return safeAdd(bitRol(safeAdd(safeAdd(a, q), safeAdd(x, t)), s), b);
  }
  function md5ff(a: number, b: number, c: number, d: number, x: number, s: number, t: number): number {
    return md5cmn((b & c) | (~b & d), a, b, x, s, t);
  }
  function md5gg(a: number, b: number, c: number, d: number, x: number, s: number, t: number): number {
    return md5cmn((b & d) | (c & ~d), a, b, x, s, t);
  }
  function md5hh(a: number, b: number, c: number, d: number, x: number, s: number, t: number): number {
    return md5cmn(b ^ c ^ d, a, b, x, s, t);
  }
  function md5ii(a: number, b: number, c: number, d: number, x: number, s: number, t: number): number {
    return md5cmn(c ^ (b | ~d), a, b, x, s, t);
  }

  const utf8 = new TextEncoder().encode(str);
  const nwords = ((utf8.length + 8) >> 6) + 1;
  const x = new Int32Array(nwords * 16);

  for (let i = 0; i < utf8.length; i++) {
    x[i >> 2] |= utf8[i] << ((i % 4) * 8);
  }
  x[utf8.length >> 2] |= 0x80 << ((utf8.length % 4) * 8);
  x[nwords * 16 - 2] = utf8.length * 8;

  let a = 1732584193;
  let b = -271733879;
  let c = -1732584194;
  let d = 271733878;

  for (let i = 0; i < x.length; i += 16) {
    const olda = a;
    const oldb = b;
    const oldc = c;
    const oldd = d;

    a = md5ff(a, b, c, d, x[i], 7, -680876936);
    d = md5ff(d, a, b, c, x[i + 1], 12, -389564586);
    c = md5ff(c, d, a, b, x[i + 2], 17, 606105819);
    b = md5ff(b, c, d, a, x[i + 3], 22, -1044525330);
    a = md5ff(a, b, c, d, x[i + 4], 7, -176418897);
    d = md5ff(d, a, b, c, x[i + 5], 12, 1200080426);
    c = md5ff(c, d, a, b, x[i + 6], 17, -1473231341);
    b = md5ff(b, c, d, a, x[i + 7], 22, -45705983);
    a = md5ff(a, b, c, d, x[i + 8], 7, 1770035416);
    d = md5ff(d, a, b, c, x[i + 9], 12, -1958414417);
    c = md5ff(c, d, a, b, x[i + 10], 17, -42063);
    b = md5ff(b, c, d, a, x[i + 11], 22, -1990404162);
    a = md5ff(a, b, c, d, x[i + 12], 7, 1804603682);
    d = md5ff(d, a, b, c, x[i + 13], 12, -40341101);
    c = md5ff(c, d, a, b, x[i + 14], 17, -1502002290);
    b = md5ff(b, c, d, a, x[i + 15], 22, 1236535329);

    a = md5gg(a, b, c, d, x[i + 1], 5, -165796510);
    d = md5gg(d, a, b, c, x[i + 6], 9, -1069501632);
    c = md5gg(c, d, a, b, x[i + 11], 14, 643717713);
    b = md5gg(b, c, d, a, x[i], 20, -373897302);
    a = md5gg(a, b, c, d, x[i + 5], 5, -701558691);
    d = md5gg(d, a, b, c, x[i + 10], 9, 38016083);
    c = md5gg(c, d, a, b, x[i + 15], 14, -660478335);
    b = md5gg(b, c, d, a, x[i + 4], 20, -405537848);
    a = md5gg(a, b, c, d, x[i + 9], 5, 568446438);
    d = md5gg(d, a, b, c, x[i + 14], 9, -1019803690);
    c = md5gg(c, d, a, b, x[i + 3], 14, -187363961);
    b = md5gg(b, c, d, a, x[i + 8], 20, 1163531501);
    a = md5gg(a, b, c, d, x[i + 13], 5, -1444681467);
    d = md5gg(d, a, b, c, x[i + 2], 9, -51403784);
    c = md5gg(c, d, a, b, x[i + 7], 14, 1735328473);
    b = md5gg(b, c, d, a, x[i + 12], 20, -1926607734);

    a = md5hh(a, b, c, d, x[i + 5], 4, -378558);
    d = md5hh(d, a, b, c, x[i + 8], 11, -2022574463);
    c = md5hh(c, d, a, b, x[i + 11], 16, 1839030562);
    b = md5hh(b, c, d, a, x[i + 14], 23, -35309556);
    a = md5hh(a, b, c, d, x[i + 1], 4, -1530992060);
    d = md5hh(d, a, b, c, x[i + 4], 11, 1272893353);
    c = md5hh(c, d, a, b, x[i + 7], 16, -155497632);
    b = md5hh(b, c, d, a, x[i + 10], 23, -1094730640);
    a = md5hh(a, b, c, d, x[i + 13], 4, 681279174);
    d = md5hh(d, a, b, c, x[i], 11, -358537222);
    c = md5hh(c, d, a, b, x[i + 3], 16, -722521979);
    b = md5hh(b, c, d, a, x[i + 6], 23, 76029189);
    a = md5hh(a, b, c, d, x[i + 9], 4, -640364487);
    d = md5hh(d, a, b, c, x[i + 12], 11, -421815835);
    c = md5hh(c, d, a, b, x[i + 15], 16, 530742520);
    b = md5hh(b, c, d, a, x[i + 2], 23, -995338651);

    a = md5ii(a, b, c, d, x[i], 6, -198630844);
    d = md5ii(d, a, b, c, x[i + 7], 10, 1126891415);
    c = md5ii(c, d, a, b, x[i + 14], 15, -1416354905);
    b = md5ii(b, c, d, a, x[i + 5], 21, -57434055);
    a = md5ii(a, b, c, d, x[i + 12], 6, 1700485571);
    d = md5ii(d, a, b, c, x[i + 3], 10, -1894986606);
    c = md5ii(c, d, a, b, x[i + 10], 15, -1051523);
    b = md5ii(b, c, d, a, x[i + 1], 21, -2054922799);
    a = md5ii(a, b, c, d, x[i + 8], 6, 1873313359);
    d = md5ii(d, a, b, c, x[i + 15], 10, -30611744);
    c = md5ii(c, d, a, b, x[i + 6], 15, -1560198380);
    b = md5ii(b, c, d, a, x[i + 13], 21, 1309151649);
    a = md5ii(a, b, c, d, x[i + 4], 6, -145523070);
    d = md5ii(d, a, b, c, x[i + 11], 10, -1120210379);
    c = md5ii(c, d, a, b, x[i + 2], 15, 718787259);
    b = md5ii(b, c, d, a, x[i + 9], 21, -343485551);

    a = safeAdd(a, olda);
    b = safeAdd(b, oldb);
    c = safeAdd(c, oldc);
    d = safeAdd(d, oldd);
  }

  const hexChars = '0123456789abcdef';
  let out = '';
  const arr = [a, b, c, d];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const byte = (arr[i] >> (j * 8)) & 0xff;
      out += hexChars[(byte >> 4) & 0x0f] + hexChars[byte & 0x0f];
    }
  }
  return out;
}

// ==========================================
// 9. JWT DECODER
// ==========================================
export function decodeJwt(token: string): {
  header: any;
  payload: any;
  formattedOutput: string;
  isExpired?: boolean;
  expFormatted?: string;
} {
  const parts = token.trim().split('.');
  if (parts.length < 2 || parts.length > 3) {
    throw new Error('Invalid JWT format. A valid token consists of 3 dot-separated parts (Header.Payload.Signature).');
  }

  const decodeBase64Url = (b64url: string): any => {
    let b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const jsonStr = decodeBase64(b64);
    return JSON.parse(jsonStr);
  };

  const header = decodeBase64Url(parts[0]);
  const payload = decodeBase64Url(parts[1]);

  let isExpired: boolean | undefined;
  let expFormatted: string | undefined;

  if (typeof payload.exp === 'number') {
    const expDate = new Date(payload.exp * 1000);
    isExpired = Date.now() > expDate.getTime();
    expFormatted = expDate.toISOString();
  }

  const formattedOutput = [
    '// ─── 1. HEADER: ALGORITHM & TOKEN TYPE ─────────',
    JSON.stringify(header, null, 2),
    '',
    '// ─── 2. PAYLOAD: DATA & CLAIMS ─────────────────',
    JSON.stringify(payload, null, 2),
    '',
    '// ─── 3. SIGNATURE & SECURITY DISCLAIMER ─────────',
    parts[2] ? `Signature: ${parts[2]}` : '(No signature)',
    payload.exp ? `Expires: ${expFormatted} (${isExpired ? 'EXPIRED' : 'ACTIVE'})` : 'Expires: (No expiration claim)',
    '',
    '⚠️ DISCLAIMER: Decoding displays token claims for inspection only. It does NOT verify the cryptographic signature or validate authentication authenticity.',
  ].join('\n');

  return { header, payload, formattedOutput, isExpired, expFormatted };
}

// ==========================================
// MAIN TRANSFORMATION DISPATCHER
// ==========================================
export async function processEncoding(
  input: string,
  format: EncoderFormat,
  mode: EncoderMode
): Promise<ProcessResult> {
  if (!input) {
    return { output: '' };
  }

  const inputBytes = new TextEncoder().encode(input).length;

  try {
    let output = '';
    let metadata: ProcessResult['metadata'] = {
      inputBytes,
      outputBytes: 0,
    };

    switch (format) {
      case 'base64':
        output = mode === 'encode' ? encodeBase64(input) : decodeBase64(input);
        break;

      case 'url':
        output = mode === 'encode' ? encodeUrl(input) : decodeUrl(input);
        break;

      case 'html':
        output = mode === 'encode' ? encodeHtmlEntities(input) : decodeHtmlEntities(input);
        break;

      case 'hex':
        output = mode === 'encode' ? encodeHex(input) : decodeHex(input);
        break;

      case 'unicode':
        output = mode === 'encode' ? encodeUnicode(input) : decodeUnicode(input);
        break;

      case 'md5':
        output = hashMd5(input);
        break;

      case 'sha1':
        output = await hashSha1(input);
        break;

      case 'sha256':
        output = await hashSha256(input);
        break;

      case 'json':
        output = mode === 'encode' ? formatJson(input) : minifyJson(input);
        break;

      case 'binary':
        output = mode === 'encode' ? encodeBinary(input) : decodeBinary(input);
        break;

      case 'jwt': {
        const decoded = decodeJwt(input);
        output = decoded.formattedOutput;
        metadata.jwtHeader = decoded.header;
        metadata.jwtPayload = decoded.payload;
        metadata.jwtExpired = decoded.isExpired;
        metadata.jwtExpFormatted = decoded.expFormatted;
        break;
      }

      default:
        output = input;
    }

    metadata.outputBytes = new TextEncoder().encode(output).length;
    return { output, metadata };
  } catch (err: any) {
    return {
      output: '',
      error: err?.message || 'Processing failed. Check input format.',
      metadata: { inputBytes, outputBytes: 0 },
    };
  }
}

export const processEncoderDecoder = processEncoding;

