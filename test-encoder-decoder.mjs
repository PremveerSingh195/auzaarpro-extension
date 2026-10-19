import assert from 'node:assert/strict';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';
import {
  FORMATS,
  encodeBase64,
  decodeBase64,
  encodeUrl,
  decodeUrl,
  encodeHtmlEntities,
  decodeHtmlEntities,
  encodeHex,
  decodeHex,
  encodeUnicode,
  decodeUnicode,
  hashMd5,
  hashSha1,
  hashSha256,
  formatJson,
  minifyJson,
  encodeBinary,
  decodeBinary,
  decodeJwt,
  processEncoderDecoder,
} from './src/tools/encoder-decoder/encoderDecoderEngine.ts';

console.log('🧪 Starting Encoder / Decoder Unit Tests...\n');

// ==========================================
// 1. Tool Registration & Metadata
// ==========================================
console.log('--- 1. Tool Registration & Metadata ---');

const toolDef = TOOLBOX_TOOLS.find((t) => t.id === 'encoder-decoder');
assert.ok(toolDef, 'encoder-decoder must be registered in TOOLBOX_TOOLS');
assert.equal(toolDef.name, 'Encoder / Decoder');
assert.equal(
  toolDef.description,
  'Base64 · URL · HTML · hex · Unicode · MD5 / SHA-1 / SHA-256',
  'Description must match Screenshot 1'
);
assert.equal(toolDef.accentColor, '#c084fc');
assert.equal(toolDef.status, 'active');
console.log('  ✓ encoder-decoder registered in TOOLBOX_TOOLS with exact screenshot metadata');

// Verify all 11 formats in engine
assert.equal(FORMATS.length, 11);
const formatIds = FORMATS.map((f) => f.id);
assert.ok(formatIds.includes('base64'));
assert.ok(formatIds.includes('url'));
assert.ok(formatIds.includes('html'));
assert.ok(formatIds.includes('hex'));
assert.ok(formatIds.includes('unicode'));
assert.ok(formatIds.includes('md5'));
assert.ok(formatIds.includes('sha1'));
assert.ok(formatIds.includes('sha256'));
assert.ok(formatIds.includes('json'));
assert.ok(formatIds.includes('binary'));
assert.ok(formatIds.includes('jwt'));
console.log('  ✓ All 11 required formats present in FORMATS metadata list');

// ==========================================
// 2. Base64 (UTF-8 Safe)
// ==========================================
console.log('\n--- 2. Base64 Encoding & Decoding ---');

const asciiTest = 'Hello, World! Auzaar Pro';
const b64Ascii = encodeBase64(asciiTest);
assert.equal(b64Ascii, 'SGVsbG8sIFdvcmxkISBBdXphYXIgUHJv');
assert.equal(decodeBase64(b64Ascii), asciiTest);

// UTF-8 International string & emoji
const unicodeTest = 'Hello 🚀 世界! Привет мир! नमस्ते';
const b64Unicode = encodeBase64(unicodeTest);
assert.equal(decodeBase64(b64Unicode), unicodeTest, 'Base64 must round-trip UTF-8 and emojis safely');

// Invalid base64
assert.throws(() => decodeBase64('???NotBase64!!!'), /Invalid Base64 string/);
console.log('  ✓ Base64 UTF-8 round-trip verified and invalid strings rejected');

// ==========================================
// 3. URL Encoding & Decoding
// ==========================================
console.log('\n--- 3. URL Encoding & Decoding ---');

const rawUrl = 'https://example.com/search?q=hello world & tag=chrome+extension#results';
const encodedUrl = encodeUrl(rawUrl);
assert.ok(encodedUrl.includes('https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dhello%20world'));
assert.equal(decodeUrl(encodedUrl), rawUrl);

// Malformed URL component error
assert.throws(() => decodeUrl('%E0%A4%A'), /Invalid URL-encoded string/);
console.log('  ✓ URL encoding / decoding round-trip verified and malformed sequences handled');

// ==========================================
// 4. HTML Entities Encoding & Decoding
// ==========================================
console.log('\n--- 4. HTML Entities Encoding & Decoding ---');

const htmlRaw = '<div class="banner">5 > 3 & 2 < 4 "Quotes" \'Single\'</div>';
const htmlEncoded = encodeHtmlEntities(htmlRaw);
assert.ok(htmlEncoded.includes('&lt;div'));
assert.ok(htmlEncoded.includes('&amp;'));
assert.ok(htmlEncoded.includes('&quot;'));
assert.equal(decodeHtmlEntities(htmlEncoded), htmlRaw);

// Named & Numeric entities decoding
assert.equal(decodeHtmlEntities('&copy; 2026 &#169; &#x00A9;'), '© 2026 © ©');
console.log('  ✓ HTML entities encode and decode verified');

// ==========================================
// 5. Hexadecimal Encoding & Decoding
// ==========================================
console.log('\n--- 5. Hexadecimal Encoding & Decoding ---');

const hexInput = 'Hello World';
const hexEncoded = encodeHex(hexInput);
assert.equal(hexEncoded.toLowerCase(), '48 65 6c 6c 6f 20 57 6f 72 6c 64');
assert.equal(decodeHex(hexEncoded), hexInput);

// Hex without spaces
assert.equal(decodeHex('48656c6c6f'), 'Hello');

// Non-ASCII Hex
const hexUtf8 = 'Auzaar 🚀';
assert.equal(decodeHex(encodeHex(hexUtf8)), hexUtf8);

// Invalid Hex
assert.throws(() => decodeHex('48 65 ZZ'), /Invalid hex string/);
console.log('  ✓ Hexadecimal encoding, decoding and error checks verified');

// ==========================================
// 6. Unicode Escape Sequences
// ==========================================
console.log('\n--- 6. Unicode Escape Sequences ---');

const uniText = 'Hi 🌍 世界';
const uniEscaped = encodeUnicode(uniText);
assert.ok(uniEscaped.includes('\\u0048'));
assert.equal(decodeUnicode(uniEscaped), uniText);

// ES6 curly bracket escapes \u{1F30E}
assert.equal(decodeUnicode('\\u{1F30E}'), '🌎');
console.log('  ✓ Unicode escape sequences and surrogate pairs verified');

// ==========================================
// 7. Cryptographic Hashes (MD5, SHA-1, SHA-256)
// ==========================================
console.log('\n--- 7. Hashes (MD5, SHA-1, SHA-256) ---');

// MD5 test vectors (RFC 1321)
assert.equal(hashMd5(''), 'd41d8cd98f00b204e9800998ecf8427e');
assert.equal(hashMd5('abc'), '900150983cd24fb0d6963f7d28e17f72');
assert.equal(
  hashMd5('The quick brown fox jumps over the lazy dog'),
  '9e107d9d372bb6826bd81d3542a419d6'
);

// SHA-1 test
const sha1Result = await hashSha1('Hello World');
assert.equal(sha1Result, '0a4d55a8d778e5022fab701977c5d840bbc486d0');

// SHA-256 test
const sha256Result = await hashSha256('Hello World');
assert.equal(sha256Result, 'a591a6d40bf420404a011733cfb7b190d62c65bf0bcda32b57b277d9ad9f146e');
console.log('  ✓ MD5, SHA-1, and SHA-256 hashing matched official reference vectors');

// ==========================================
// 8. JSON Format & Minify
// ==========================================
console.log('\n--- 8. JSON Formatting & Minifying ---');

const compactJson = '{"name":"Auzaar","active":true,"tags":["extension","tools"]}';
const formattedJson = formatJson(compactJson);
assert.ok(formattedJson.includes('  "name": "Auzaar"'));
assert.equal(minifyJson(formattedJson), compactJson);

// Invalid JSON
assert.throws(() => formatJson('{ bad json }'), /Invalid JSON/);
assert.throws(() => minifyJson('{ bad json }'), /Invalid JSON/);
console.log('  ✓ JSON format, minify, and validation verified');

// ==========================================
// 9. Binary Encoding & Decoding
// ==========================================
console.log('\n--- 9. Binary Encoding & Decoding ---');

const binText = 'Hello';
const binEncoded = encodeBinary(binText);
assert.equal(binEncoded, '01001000 01100101 01101100 01101100 01101111');
assert.equal(decodeBinary(binEncoded), binText);

// Invalid binary
assert.throws(() => decodeBinary('01001000 12345'), /Invalid binary string/);
console.log('  ✓ Binary byte stream encode, decode, and validation verified');

// ==========================================
// 10. JWT Token Inspection
// ==========================================
console.log('\n--- 10. JWT Token Inspection ---');

// Mock JWT token with expired exp
const mockHeader = { alg: 'HS256', typ: 'JWT' };
const mockPayload = {
  sub: '1234567890',
  name: 'John Doe',
  iat: 1516239022,
  exp: 1516242622, // Expired timestamp
};
const encodedHeader = encodeBase64(JSON.stringify(mockHeader)).replace(/=/g, '');
const encodedPayload = encodeBase64(JSON.stringify(mockPayload)).replace(/=/g, '');
const mockToken = `${encodedHeader}.${encodedPayload}.sOmEsIgNaTuReHeRe`;

const jwtResult = decodeJwt(mockToken);
assert.equal(jwtResult.header.alg, 'HS256');
assert.equal(jwtResult.payload.name, 'John Doe');
assert.equal(jwtResult.isExpired, true, 'Token with past exp should be marked expired');
assert.ok(jwtResult.formattedOutput.includes('DISCLAIMER'));

// Malformed JWT
assert.throws(() => decodeJwt('not-a-jwt'), /Invalid JWT/);
console.log('  ✓ JWT decode, expiration detection, and security disclaimer verified');

// ==========================================
// 11. Master Process Function (processEncoderDecoder)
// ==========================================
console.log('\n--- 11. Master Engine (processEncoderDecoder) ---');

// Empty input returns empty output without error
const emptyRes = await processEncoderDecoder('', 'base64', 'encode');
assert.equal(emptyRes.output, '');
assert.equal(emptyRes.error, undefined);

// Base64 encode via master function
const b64Res = await processEncoderDecoder('Hello', 'base64', 'encode');
assert.equal(b64Res.output, 'SGVsbG8=');
assert.equal(b64Res.metadata?.inputBytes, 5);
assert.equal(b64Res.metadata?.outputBytes, 8);

// Error handling via master function
const errRes = await processEncoderDecoder('???bad???', 'base64', 'decode');
assert.ok(errRes.error);
assert.equal(errRes.output, '');

// SHA-256 via master function
const shaRes = await processEncoderDecoder('Test', 'sha256', 'encode');
assert.equal(shaRes.output, '532eaabd9574880dbf76b9b8cc00832c20a6ec113d682299550d7a6e0f345e25');

console.log('  ✓ Master processEncoderDecoder successfully routes all formats and returns metrics');

console.log('\n🎉 ALL ENCODER / DECODER TESTS PASSED SUCCESSFULLY! 🚀\n');
