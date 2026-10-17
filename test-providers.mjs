import assert from 'assert';
import {
  GeminiAdapter,
  AnthropicAdapter,
  OpenAIAdapter,
  OpenRouterAdapter,
  GroqAdapter,
  DeepSeekAdapter,
  MistralAdapter,
  CustomAdapter,
  ALL_PROVIDERS,
  getProviderAdapter,
} from './src/tools/ai-assistant/adapters.ts';

console.log('🧪 Starting AI Provider Adapters Test Suite...\n');

// 1. Verify all 8 providers are registered
const expectedProviders = [
  'gemini',
  'openai',
  'anthropic',
  'groq',
  'deepseek',
  'mistral',
  'openrouter',
  'custom',
];

assert.strictEqual(ALL_PROVIDERS.length, 8, 'Should have exactly 8 registered providers');
for (const pid of expectedProviders) {
  const adapter = getProviderAdapter(pid);
  assert.strictEqual(adapter.id, pid, `Adapter for ${pid} should have matching id`);
  assert.ok(adapter.name, `Adapter for ${pid} should have a name`);
  assert.ok(adapter.defaultBaseUrl, `Adapter for ${pid} should have defaultBaseUrl`);
  assert.ok(adapter.defaultModel, `Adapter for ${pid} should have defaultModel`);
  assert.ok(adapter.keyUrl, `Adapter for ${pid} should have keyUrl`);
}
console.log('✅ Provider Registry: All 8 providers present and verified.');

// 2. Google Gemini Adapter Tests
console.log('\n--- Testing Google Gemini Adapter ---');
const geminiStream = GeminiAdapter.buildStreamRequest(
  {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    apiKey: 'test-gemini-key',
    model: 'gemini-2.0-flash',
    messages: [
      { role: 'system', content: 'You are helpful' },
      { role: 'user', content: 'What is HTML?' },
      { role: 'assistant', content: 'HTML is markup' },
      { role: 'user', content: 'Tell me more' },
    ],
  },
  new AbortController().signal
);

assert.ok(geminiStream.url.includes('/models/gemini-2.0-flash:streamGenerateContent?alt=sse'));
assert.strictEqual(geminiStream.init.headers['x-goog-api-key'], 'test-gemini-key');
const geminiBody = JSON.parse(geminiStream.init.body);
assert.strictEqual(geminiBody.systemInstruction.parts[0].text, 'You are helpful');
assert.strictEqual(geminiBody.contents[0].role, 'user');
assert.strictEqual(geminiBody.contents[0].parts[0].text, 'What is HTML?');
assert.strictEqual(geminiBody.contents[1].role, 'model');
assert.strictEqual(geminiBody.contents[1].parts[0].text, 'HTML is markup');
assert.strictEqual(geminiBody.contents[2].role, 'user');
assert.strictEqual(geminiBody.contents[2].parts[0].text, 'Tell me more');
console.log('✅ Gemini buildStreamRequest verified: Correct URL, headers, roles, systemInstruction.');

// Test Gemini stream line parsing
const geminiChunk = 'data: {"candidates":[{"content":{"parts":[{"text":"Hello world"}]}}]}';
const parsedGemini = GeminiAdapter.parseStreamLine(geminiChunk);
assert.strictEqual(parsedGemini?.delta, 'Hello world');

const geminiSafetyChunk = 'data: {"candidates":[{"finishReason":"SAFETY"}]}';
const parsedSafety = GeminiAdapter.parseStreamLine(geminiSafetyChunk);
assert.ok(parsedSafety?.error?.includes('safety'));

// Test Gemini error parsing
const geminiErr = GeminiAdapter.parseErrorResponse(
  400,
  'Bad Request',
  JSON.stringify({ error: { message: 'API key not valid. Please pass a valid API key.' } })
);
assert.ok(geminiErr.includes('Invalid Google Gemini API key'));
console.log('✅ Gemini SSE stream parsing & error handling verified.');

// 3. Anthropic Claude Adapter Tests
console.log('\n--- Testing Anthropic Claude Adapter ---');
const claudeStream = AnthropicAdapter.buildStreamRequest(
  {
    baseUrl: 'https://api.anthropic.com/v1',
    apiKey: 'test-claude-key',
    model: 'claude-3-5-sonnet-latest',
    messages: [
      { role: 'system', content: 'System instruction' },
      { role: 'user', content: 'Hi Claude' },
      { role: 'assistant', content: 'Hello user' },
    ],
  },
  new AbortController().signal
);

assert.ok(claudeStream.url.endsWith('/messages'));
assert.strictEqual(claudeStream.init.headers['x-api-key'], 'test-claude-key');
assert.strictEqual(claudeStream.init.headers['anthropic-version'], '2023-06-01');
const claudeBody = JSON.parse(claudeStream.init.body);
assert.strictEqual(claudeBody.system, 'System instruction');
assert.strictEqual(claudeBody.messages[0].role, 'user');
assert.strictEqual(claudeBody.messages[0].content, 'Hi Claude');
assert.strictEqual(claudeBody.messages[1].role, 'assistant');
assert.strictEqual(claudeBody.stream, true);
assert.strictEqual(claudeBody.max_tokens, 4096);
console.log('✅ Claude buildStreamRequest verified: Correct /messages endpoint, headers, max_tokens, alternating messages.');

// Test Claude stream line parsing
const claudeChunk = 'data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Hi from Claude"}}';
const parsedClaude = AnthropicAdapter.parseStreamLine(claudeChunk);
assert.strictEqual(parsedClaude?.delta, 'Hi from Claude');

const claudeStop = 'data: {"type":"message_stop"}';
const parsedClaudeStop = AnthropicAdapter.parseStreamLine(claudeStop);
assert.strictEqual(parsedClaudeStop?.done, true);
console.log('✅ Claude SSE stream parsing verified.');

// 4. OpenAI Adapter Tests
console.log('\n--- Testing OpenAI Adapter ---');
const openaiStream = OpenAIAdapter.buildStreamRequest(
  {
    baseUrl: 'https://api.openai.com/v1',
    apiKey: 'sk-test-key',
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: 'Hello' }],
  },
  new AbortController().signal
);
assert.ok(openaiStream.url.endsWith('/chat/completions'));
assert.strictEqual(openaiStream.init.headers['Authorization'], 'Bearer sk-test-key');
const openaiChunk = 'data: {"choices":[{"delta":{"content":"Hi OpenAI"}}]}';
const parsedOpenAI = OpenAIAdapter.parseStreamLine(openaiChunk);
assert.strictEqual(parsedOpenAI?.delta, 'Hi OpenAI');
const openaiDone = 'data: [DONE]';
assert.strictEqual(OpenAIAdapter.parseStreamLine(openaiDone)?.done, true);
console.log('✅ OpenAI buildStreamRequest and SSE parsing verified.');

// 5. OpenRouter Adapter Tests
console.log('\n--- Testing OpenRouter Adapter ---');
const openRouterStream = OpenRouterAdapter.buildStreamRequest(
  {
    baseUrl: 'https://openrouter.ai/api/v1',
    apiKey: 'sk-or-test',
    model: 'anthropic/claude-3.5-sonnet',
    messages: [{ role: 'user', content: 'Hello' }],
  },
  new AbortController().signal
);
assert.ok(openRouterStream.url.endsWith('/chat/completions'));
assert.strictEqual(openRouterStream.init.headers['HTTP-Referer'], 'https://tool-box.callsmaster.com');
assert.strictEqual(openRouterStream.init.headers['X-Title'], 'Auzaar Pro Chrome Extension');
console.log('✅ OpenRouter headers verified.');

// 6. Groq Adapter Tests
console.log('\n--- Testing Groq Adapter ---');
const groqStream = GroqAdapter.buildStreamRequest(
  {
    baseUrl: 'https://api.groq.com/openai/v1',
    apiKey: 'gsk-test',
    model: 'llama-3.3-70b-versatile',
    messages: [{ role: 'user', content: 'Hello' }],
  },
  new AbortController().signal
);
assert.ok(groqStream.url.endsWith('/chat/completions'));
assert.strictEqual(groqStream.init.headers['Authorization'], 'Bearer gsk-test');
console.log('✅ Groq endpoint and authorization verified.');

// 7. DeepSeek Adapter Tests
console.log('\n--- Testing DeepSeek Adapter ---');
const deepseekStream = DeepSeekAdapter.buildStreamRequest(
  {
    baseUrl: 'https://api.deepseek.com',
    apiKey: 'sk-deepseek',
    model: 'deepseek-chat',
    messages: [{ role: 'user', content: 'Hello' }],
  },
  new AbortController().signal
);
assert.ok(deepseekStream.url.endsWith('/chat/completions'));
assert.strictEqual(deepseekStream.init.headers['Authorization'], 'Bearer sk-deepseek');
console.log('✅ DeepSeek endpoint and authorization verified.');

// 8. Mistral Adapter Tests
console.log('\n--- Testing Mistral Adapter ---');
const mistralStream = MistralAdapter.buildStreamRequest(
  {
    baseUrl: 'https://api.mistral.ai/v1',
    apiKey: 'test-mistral',
    model: 'mistral-small-latest',
    messages: [{ role: 'user', content: 'Hello' }],
  },
  new AbortController().signal
);
assert.ok(mistralStream.url.endsWith('/chat/completions'));
assert.strictEqual(mistralStream.init.headers['Authorization'], 'Bearer test-mistral');
console.log('✅ Mistral endpoint and authorization verified.');

// 9. Custom / Local Adapter Tests
console.log('\n--- Testing Custom / Local Adapter ---');
const localStreamWithoutKey = CustomAdapter.buildStreamRequest(
  {
    baseUrl: 'http://localhost:11434',
    apiKey: '',
    model: 'llama3.2',
    messages: [{ role: 'user', content: 'Hello' }],
  },
  new AbortController().signal
);
assert.strictEqual(localStreamWithoutKey.url, 'http://localhost:11434/v1/chat/completions');
assert.strictEqual(localStreamWithoutKey.init.headers['Authorization'], undefined);

const localStreamWithKey = CustomAdapter.buildStreamRequest(
  {
    baseUrl: 'http://localhost:8000/v1',
    apiKey: 'my-custom-key',
    model: 'custom-model',
    messages: [{ role: 'user', content: 'Hello' }],
  },
  new AbortController().signal
);
assert.strictEqual(localStreamWithKey.url, 'http://localhost:8000/v1/chat/completions');
assert.strictEqual(localStreamWithKey.init.headers['Authorization'], 'Bearer my-custom-key');
console.log('✅ Custom / Local adapter verified: Optional key, Ollama URL normalization.');

console.log('\n--- Testing Connection Test Request Builders (buildTestRequest) ---');
for (const p of ALL_PROVIDERS) {
  const req = p.buildTestRequest(
    {
      baseUrl: p.defaultBaseUrl,
      apiKey: 'test-key-123',
      model: p.defaultModel,
    },
    new AbortController().signal
  );
  assert.ok(req.url, `${p.name} buildTestRequest should return a url`);
  assert.strictEqual(req.init.method, 'POST', `${p.name} buildTestRequest should use POST`);
  assert.ok(req.init.body, `${p.name} buildTestRequest should have a body`);

  const parsedBody = JSON.parse(req.init.body);
  if (p.id === 'gemini') {
    assert.ok(req.url.includes(':generateContent'), 'Gemini test URL should use generateContent');
    assert.strictEqual(req.init.headers['x-goog-api-key'], 'test-key-123');
    assert.ok(parsedBody.contents, 'Gemini body should contain contents');
  } else if (p.id === 'anthropic') {
    assert.ok(req.url.endsWith('/messages'), 'Anthropic test URL should end with /messages');
    assert.strictEqual(req.init.headers['x-api-key'], 'test-key-123');
    assert.strictEqual(parsedBody.model, p.defaultModel);
  } else {
    assert.ok(req.url.includes('/chat/completions'), `${p.name} test URL should include /chat/completions`);
    assert.strictEqual(parsedBody.model, p.defaultModel);
    if (p.id !== 'custom') {
      assert.strictEqual(req.init.headers['Authorization'], 'Bearer test-key-123');
    }
  }
}
console.log('✅ buildTestRequest: Verified for all 8 providers.');

console.log('\n--- Testing Response Verification (verifyTestResponse) ---');
// 1. Google Gemini response verification
const geminiValidResponse = JSON.stringify({
  candidates: [{ content: { parts: [{ text: 'pong' }] } }],
});
assert.strictEqual(GeminiAdapter.verifyTestResponse(200, geminiValidResponse).ok, true);

const geminiEmptyCandidates = JSON.stringify({ candidates: [] });
assert.strictEqual(GeminiAdapter.verifyTestResponse(200, geminiEmptyCandidates).ok, false);

const geminiErrorResponse = JSON.stringify({ error: { message: 'API key expired' } });
const geminiVerifiedErr = GeminiAdapter.verifyTestResponse(200, geminiErrorResponse);
assert.strictEqual(geminiVerifiedErr.ok, false);
assert.ok(geminiVerifiedErr.error?.includes('API key expired'));

const geminiHtmlError = '<html><body>502 Bad Gateway</body></html>';
assert.strictEqual(GeminiAdapter.verifyTestResponse(200, geminiHtmlError).ok, false);

// 2. Anthropic Claude response verification
const claudeValidResponse = JSON.stringify({
  type: 'message',
  content: [{ type: 'text', text: 'pong' }],
});
assert.strictEqual(AnthropicAdapter.verifyTestResponse(200, claudeValidResponse).ok, true);

const claudeEmptyResponse = JSON.stringify({});
assert.strictEqual(AnthropicAdapter.verifyTestResponse(200, claudeEmptyResponse).ok, false);

const claudeErrorResponse = JSON.stringify({ error: { message: 'Credit balance too low' } });
const claudeVerifiedErr = AnthropicAdapter.verifyTestResponse(200, claudeErrorResponse);
assert.strictEqual(claudeVerifiedErr.ok, false);
assert.ok(claudeVerifiedErr.error?.includes('Credit balance too low'));

// 3. OpenAI and OpenAI-compatible response verification
const openAIValidResponse = JSON.stringify({
  choices: [{ message: { content: 'pong' } }],
});
const openAICompatProviders = [
  OpenAIAdapter,
  OpenRouterAdapter,
  GroqAdapter,
  DeepSeekAdapter,
  MistralAdapter,
  CustomAdapter,
];

for (const p of openAICompatProviders) {
  // Valid response
  assert.strictEqual(p.verifyTestResponse(200, openAIValidResponse).ok, true, `${p.name} should accept valid choices`);

  // Invalid: empty choices
  assert.strictEqual(p.verifyTestResponse(200, JSON.stringify({ choices: [] })).ok, false, `${p.name} should reject empty choices`);

  // Invalid: missing choices
  assert.strictEqual(p.verifyTestResponse(200, JSON.stringify({})).ok, false, `${p.name} should reject missing choices`);

  // Invalid: provider error JSON
  const errRes = p.verifyTestResponse(200, JSON.stringify({ error: { message: 'Quota exceeded' } }));
  assert.strictEqual(errRes.ok, false, `${p.name} should reject error payload`);
  assert.ok(errRes.error?.includes('Quota exceeded'));

  // Invalid: HTML body
  assert.strictEqual(p.verifyTestResponse(200, '<!DOCTYPE html>Error').ok, false, `${p.name} should reject HTML body`);
}
console.log('✅ verifyTestResponse: Verified for all 8 providers (valid completions, empty choices, error payloads, HTML errors).');

console.log('\n--- Testing Error Parsing (parseErrorResponse) ---');
// Test 401, 404, 429 across representative adapters
const geminiKeyErr = GeminiAdapter.parseErrorResponse(400, 'Bad Request', JSON.stringify({ error: { message: 'API_KEY_INVALID' } }));
assert.ok(geminiKeyErr.includes('Google Gemini API key'));

const claudeKeyErr = AnthropicAdapter.parseErrorResponse(401, 'Unauthorized', JSON.stringify({ error: { message: 'invalid x-api-key' } }));
assert.ok(claudeKeyErr.includes('Anthropic API key'));

const openaiRateErr = OpenAIAdapter.parseErrorResponse(429, 'Too Many Requests', JSON.stringify({ error: { message: 'Rate limit reached' } }));
assert.ok(openaiRateErr.includes('Rate limit'));

const customErr = CustomAdapter.parseErrorResponse(404, 'Not Found', 'Model not loaded');
assert.ok(customErr.includes('Local / Custom Provider'));
console.log('✅ parseErrorResponse: Verified error formatting.');

console.log('\n🎉 ALL 8 PROVIDER ADAPTER TESTS PASSED SUCCESSFULLY! 🎉\n');
