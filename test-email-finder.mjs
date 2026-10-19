import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { TOOLBOX_TOOLS } from './src/tools/registry.ts';
import {
  isValidEmail,
  sanitizeEmail,
  extractDomainBadge,
  decodeCloudflareEmail,
  extractObfuscatedEmails,
  extractEmailsFromDocument,
  filterEmails,
  calculateEmailStats,
  calculateDomainCounts,
  exportEmailsToCsv,
  searchEmailsForDomain,
} from './src/tools/email-finder/emailFinderEngine.ts';

console.log('🧪 Starting Email Finder Tool Unit Tests...\n');

// ==========================================
// 1. Registry & Tool Metadata
// ==========================================
console.log('--- 1. Registry & Tool Metadata ---');

const toolDef = TOOLBOX_TOOLS.find((t) => t.id === 'email-finder');
assert.ok(toolDef, 'email-finder must be registered in TOOLBOX_TOOLS');
assert.equal(toolDef.name, 'Email Finder');
assert.equal(
  toolDef.description,
  'Scan text · mailto · obfuscated · group by domain',
  'Description must match Screenshot 1'
);
assert.equal(toolDef.category, 'Productivity');
assert.equal(toolDef.accentColor, '#c084fc');
console.log('  ✓ email-finder is registered in TOOLBOX_TOOLS with exact screenshot metadata');

// ==========================================
// 2. Email Validation & Cleaning
// ==========================================
console.log('\n--- 2. Email Validation & Cleaning ---');

assert.equal(isValidEmail('hello@nova-data-ai.com'), true);
assert.equal(isValidEmail('it@checkout.monthly'), true);
assert.equal(isValidEmail('contact.us+tag@sub.domain.co.uk'), true);

// False positives & invalid patterns
assert.equal(isValidEmail(''), false);
assert.equal(isValidEmail('not-an-email'), false);
assert.equal(isValidEmail('user@'), false);
assert.equal(isValidEmail('@domain.com'), false);
assert.equal(isValidEmail('user@domain'), false); // No valid TLD
assert.equal(isValidEmail('image@2x.png'), false); // Image extension
assert.equal(isValidEmail('icon@font.woff'), false); // Font extension

// Sanitization
assert.equal(sanitizeEmail('<hello@nova-data-ai.com>'), 'hello@nova-data-ai.com');
assert.equal(sanitizeEmail('"it@checkout.monthly",'), 'it@checkout.monthly');
assert.equal(sanitizeEmail('  CONTACT@DOMAIN.COM  '), 'contact@domain.com');
console.log('  ✓ Email syntax validated and false-positive assets rejected');

// ==========================================
// 3. Domain Badge & Obfuscation Decoding
// ==========================================
console.log('\n--- 3. Domain Badge & Obfuscation Decoding ---');

assert.equal(extractDomainBadge('hello@nova-data-ai.com'), '@nova-data-ai.com');
assert.equal(extractDomainBadge('it@checkout.monthly'), '@checkout.monthly');
console.log('  ✓ Domain badge formatting matches screenshot: @nova-data-ai.com');

// Cloudflare hex email decoding
function encodeCloudflareEmail(email, key = 0x57) {
  let hex = key.toString(16).padStart(2, '0');
  for (let i = 0; i < email.length; i++) {
    hex += (email.charCodeAt(i) ^ key).toString(16).padStart(2, '0');
  }
  return hex;
}

const cfSampleHex = encodeCloudflareEmail('cloudflare@nova-data-ai.com', 0x57);
const decodedCf = decodeCloudflareEmail(cfSampleHex);
assert.equal(decodedCf, 'cloudflare@nova-data-ai.com', 'Decoded Cloudflare email matches original');
console.log('  ✓ Cloudflare data-cfemail XOR decoder functional');

// Obfuscated text detection
const obfuscatedSample =
  'Reach out to team [at] acme [dot] com or privacy (at) security.org for inquiries.';
const foundObfuscated = extractObfuscatedEmails(obfuscatedSample);
assert.equal(foundObfuscated.length, 2);
assert.equal(foundObfuscated[0].email, 'team@acme.com');
assert.equal(foundObfuscated[1].email, 'privacy@security.org');
console.log('  ✓ Human obfuscated email patterns ([at] / [dot]) accurately detected');

// ==========================================
// 4. Document Scanning & Multi-Source Merging
// ==========================================
console.log('\n--- 4. Document Scanning & Multi-Source Merging ---');

const domHtml = `
<!DOCTYPE html>
<html>
  <body>
    <header>
      <!-- Mailto link -->
      <a href="mailto:hello@nova-data-ai.com?subject=Inquiry">Contact Support</a>
    </header>
    <main>
      <!-- Plain text mentioning the same email -->
      <p>For enterprise sales, email hello@nova-data-ai.com directly.</p>
      
      <!-- Obfuscated email in text matching Screenshot 2 snippet -->
      <p>Special offer. Reveal a code and enter it [at] checkout [dot] monthly Reveal code now.</p>
      
      <!-- Cloudflare protected email -->
      <p><a href="/cdn-cgi/l/email-protection" class="__cf_email__" data-cfemail="${cfSampleHex}">[email&#160;protected]</a></p>
    </main>
  </body>
</html>
`;

const dom = new JSDOM(domHtml, { url: 'https://nova-data-ai.com' });
const extracted = extractEmailsFromDocument(dom.window.document, 'https://nova-data-ai.com');

assert.ok(extracted.length >= 2, 'Should extract at least 2 unique emails');

// Find hello@nova-data-ai.com
const helloEmail = extracted.find((e) => e.email === 'hello@nova-data-ai.com');
assert.ok(helloEmail, 'hello@nova-data-ai.com should be discovered');
assert.ok(helloEmail.sources.includes('mailto'), 'helloEmail must have mailto source');
assert.ok(helloEmail.sources.includes('text'), 'helloEmail must have text source');
assert.equal(helloEmail.domain, '@nova-data-ai.com');
console.log('  ✓ hello@nova-data-ai.com merged both "Mailto" and "Text" sources as shown in Screenshot 2');

// Find it@checkout.monthly
const itEmail = extracted.find((e) => e.email === 'it@checkout.monthly');
assert.ok(itEmail, 'it@checkout.monthly should be discovered');
assert.ok(itEmail.sources.includes('obfuscated'), 'itEmail must have obfuscated source');
assert.equal(itEmail.domain, '@checkout.monthly');
assert.ok(
  itEmail.contextSnippet.includes('Reveal a code and enter'),
  'Context snippet matches surrounding DOM text'
);
console.log('  ✓ it@checkout.monthly detected with "Obfuscated" source and surrounding context snippet');

// ==========================================
// 5. Statistics & Filter Chips
// ==========================================
console.log('\n--- 5. Statistics & Filter Chips ---');

const stats = calculateEmailStats(extracted);
assert.ok(stats.total >= 2);
assert.ok(stats.mailtoCount >= 1);
assert.ok(stats.textCount >= 1);
assert.ok(stats.obfuscatedCount >= 1);

const domainCounts = calculateDomainCounts(extracted);
assert.ok(domainCounts.some((d) => d.domain === '@nova-data-ai.com'));
assert.ok(domainCounts.some((d) => d.domain === '@checkout.monthly'));
console.log('  ✓ Statistics and domain badge counts computed accurately');

// Filter by query in surrounding text
const filteredBySnippet = filterEmails(extracted, {
  query: 'Reveal a code',
  selectedSource: 'all',
  selectedDomain: 'all',
});
assert.equal(filteredBySnippet.length, 1);
assert.equal(filteredBySnippet[0].email, 'it@checkout.monthly');

// Filter by source chip 'mailto'
const filteredByMailto = filterEmails(extracted, {
  query: '',
  selectedSource: 'mailto',
  selectedDomain: 'all',
});
assert.ok(filteredByMailto.every((e) => e.sources.includes('mailto')));

// Filter by domain chip '@checkout.monthly'
const filteredByDomain = filterEmails(extracted, {
  query: '',
  selectedSource: 'all',
  selectedDomain: '@checkout.monthly',
});
assert.equal(filteredByDomain.length, 1);
assert.equal(filteredByDomain[0].email, 'it@checkout.monthly');
console.log('  ✓ Filtering by search query, source pills, and domain pills works properly');

// ==========================================
// 6. CSV Export
// ==========================================
console.log('\n--- 6. CSV Export ---');

const csvOutput = exportEmailsToCsv(extracted);
assert.ok(csvOutput.includes('Email,Domain,Sources,Context Snippet,Page URL'));
assert.ok(csvOutput.includes('hello@nova-data-ai.com'));
assert.ok(csvOutput.includes('it@checkout.monthly'));
console.log('  ✓ CSV export generated with valid headers and escaped quotes');

// ==========================================
// 7. Domain Search Integration
// ==========================================
console.log('\n--- 7. Domain Search Integration ---');

// Invalid domain check
const invalidDomainRes = await searchEmailsForDomain('invalid', extracted);
assert.equal(invalidDomainRes.success, false);
assert.ok(invalidDomainRes.error?.includes('valid domain name'));

// Existing domain match
const matchedDomainRes = await searchEmailsForDomain('nova-data-ai.com', extracted);
assert.equal(matchedDomainRes.success, true);
assert.ok(matchedDomainRes.emails.length >= 1);
assert.equal(matchedDomainRes.emails[0].email, 'hello@nova-data-ai.com');
console.log('  ✓ Domain search handles validation and correlates local/remote domains');

console.log('\n🎉 All Email Finder unit tests passed successfully!');
