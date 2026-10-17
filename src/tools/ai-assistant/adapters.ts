import { AIConfig, AIProvider } from './types';

export interface ProviderDefinition {
  id: AIProvider;
  name: string;
  shortName: string;
  defaultBaseUrl: string;
  defaultModel: string;
  keyUrl: string;
  keyLabel: string;
  keyPlaceholder: string;
  requiresKey: boolean;
  tagline: string;
  description: string;
  supportsCustomBaseUrl: boolean;

  /**
   * Build fetch request params for streaming chat
   */
  buildStreamRequest: (
    params: {
      baseUrl: string;
      apiKey: string;
      model: string;
      messages: { role: string; content: string }[];
    },
    signal: AbortSignal
  ) => { url: string; init: RequestInit };

  /**
   * Build fetch request params for lightweight connection test
   */
  buildTestRequest: (
    params: {
      baseUrl: string;
      apiKey: string;
      model: string;
    },
    signal: AbortSignal
  ) => { url: string; init: RequestInit };

  /**
   * Parse a single SSE line into delta or status
   */
  parseStreamLine: (
    line: string
  ) => { delta?: string; done?: boolean; error?: string } | null;

  /**
   * Parse HTTP error response body into friendly error message
   */
  parseErrorResponse: (
    status: number,
    statusText: string,
    bodyText: string
  ) => string;

  /**
   * Strictly verify that the test response body actually contains valid model completion output
   */
  verifyTestResponse: (
    status: number,
    bodyText: string
  ) => { ok: boolean; error?: string };
}

/**
 * Standard OpenAI-compatible SSE parser helper
 */
function parseOpenAIStreamLine(line: string): { delta?: string; done?: boolean; error?: string } | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith(':')) return null;

  if (trimmed === 'data: [DONE]') {
    return { done: true };
  }

  if (trimmed.startsWith('data: ')) {
    const data = trimmed.slice(6).trim();
    if (!data) return null;
    if (data === '[DONE]') return { done: true };

    try {
      const json = JSON.parse(data);
      if (json.error) {
        return { error: json.error.message || 'Stream error from provider' };
      }
      const delta = json.choices?.[0]?.delta?.content;
      if (delta) {
        return { delta };
      }
    } catch {
      // Ignore partial chunks
    }
  }

  return null;
}

/**
 * Standard OpenAI-compatible error response parser
 */
function parseOpenAIError(providerName: string, status: number, statusText: string, bodyText: string): string {
  try {
    const json = JSON.parse(bodyText);
    if (json.error?.message) {
      if (status === 401) {
        return `Authentication failed (401): Invalid ${providerName} API key. Please check your credentials.`;
      }
      if (status === 404) {
        return `Model or endpoint not found (404): ${json.error.message}`;
      }
      if (status === 429) {
        return `Rate limit or quota exceeded (429): ${json.error.message}`;
      }
      return `${json.error.message} (${status})`;
    }
  } catch {}

  if (status === 401) return `Authentication failed (401): Invalid API key for ${providerName}.`;
  if (status === 403) return `Access forbidden (403): Your account does not have access to this resource.`;
  if (status === 404) return `Resource not found (404): Model or endpoint not found on ${providerName}.`;
  if (status === 429) return `Rate limit or quota exceeded (429) for ${providerName}.`;
  if (status >= 500) return `${providerName} service is currently unavailable (HTTP ${status}). Please try again later.`;

  return `${providerName} error (HTTP ${status}): ${bodyText || statusText}`;
}

/**
 * Verify OpenAI-compatible test completion response
 */
function verifyOpenAITestResponse(providerName: string, bodyText: string): { ok: boolean; error?: string } {
  try {
    const json = JSON.parse(bodyText);
    if (json.error) {
      return { ok: false, error: json.error.message || `${providerName} returned an error.` };
    }
    if (Array.isArray(json.choices) && json.choices.length > 0) {
      return { ok: true };
    }
    return { ok: false, error: `${providerName} responded without a valid completion choices array.` };
  } catch {
    return { ok: false, error: `${providerName} response was not valid JSON.` };
  }
}

/**
 * Clean base URL helper for OpenAI-compatible endpoints
 */
function getOpenAIEndpoint(baseUrl: string): string {
  let clean = (baseUrl || 'https://api.openai.com/v1').trim().replace(/\/+$/, '');
  if (clean.endsWith('/chat/completions')) {
    return clean;
  }
  // If user only typed localhost:11434 without /v1, add /v1
  if (clean.match(/^http:\/\/(localhost|127\.0\.0\.1):11434$/)) {
    return `${clean}/v1/chat/completions`;
  }
  return `${clean}/chat/completions`;
}

// -------------------------------------------------------------
// 1. Google Gemini Provider Adapter (Native Gemini REST API)
// -------------------------------------------------------------
export const GeminiAdapter: ProviderDefinition = {
  id: 'gemini',
  name: 'Google Gemini',
  shortName: 'Gemini',
  defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  defaultModel: 'gemini-2.5-flash',
  keyUrl: 'https://aistudio.google.com/apikey',
  keyLabel: 'Google AI Studio API Key',
  keyPlaceholder: 'AIzaSy...',
  requiresKey: true,
  tagline: 'Native official Google Gemini API',
  description:
    'Free & paid API keys available directly from Google AI Studio. Works natively without needing an OpenAI key.',
  supportsCustomBaseUrl: true,

  buildStreamRequest: ({ baseUrl, apiKey, model, messages }, signal) => {
    const cleanBase = (baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
    const cleanModel = model.trim().replace(/^models\//, '');
    const url = `${cleanBase}/models/${encodeURIComponent(cleanModel)}:streamGenerateContent?alt=sse`;

    const systemMessages = messages.filter((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    // Gemini requires alternating roles 'user' and 'model'. Merge consecutive turns.
    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const m of nonSystemMessages) {
      const geminiRole = m.role === 'assistant' ? 'model' : 'user';
      if (contents.length > 0 && contents[contents.length - 1].role === geminiRole) {
        contents[contents.length - 1].parts.push({ text: m.content });
      } else {
        contents.push({ role: geminiRole, parts: [{ text: m.content }] });
      }
    }

    if (contents.length === 0) {
      contents.push({ role: 'user', parts: [{ text: 'Hello' }] });
    }

    const payload: any = {
      contents,
      generationConfig: {
        temperature: 0.7,
      },
    };

    if (systemMessages.length > 0) {
      payload.systemInstruction = {
        parts: [{ text: systemMessages.map((m) => m.content).join('\n\n') }],
      };
    }

    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim(),
        },
        body: JSON.stringify(payload),
        signal,
      },
    };
  },

  buildTestRequest: ({ baseUrl, apiKey, model }, signal) => {
    const cleanBase = (baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
    const cleanModel = model.trim().replace(/^models\//, '');
    const url = `${cleanBase}/models/${encodeURIComponent(cleanModel)}:generateContent`;

    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey.trim(),
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'ping' }] }],
          generationConfig: {
            maxOutputTokens: 2,
          },
        }),
        signal,
      },
    };
  },

  verifyTestResponse: (status, bodyText) => {
    try {
      const json = JSON.parse(bodyText);
      if (json.error) {
        return { ok: false, error: json.error.message || 'Gemini returned an error.' };
      }
      if (Array.isArray(json.candidates) && json.candidates.length > 0) {
        return { ok: true };
      }
      return { ok: false, error: 'Gemini responded without valid model candidates.' };
    } catch {
      return { ok: false, error: 'Failed to parse Gemini response as JSON.' };
    }
  },

  parseStreamLine: (line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(':')) return null;

    if (trimmed.startsWith('data: ')) {
      const data = trimmed.slice(6).trim();
      if (!data) return null;

      try {
        const json = JSON.parse(data);
        if (json.error) {
          return { error: json.error.message || 'Gemini error' };
        }

        const candidate = json.candidates?.[0];
        if (candidate) {
          const parts = candidate.content?.parts;
          if (Array.isArray(parts)) {
            const text = parts.map((p: any) => p.text || '').join('');
            if (text) {
              return { delta: text };
            }
          }

          if (candidate.finishReason === 'SAFETY') {
            return { error: 'Response was blocked by Google Gemini safety filters.' };
          }
          if (candidate.finishReason === 'RECITATION') {
            return { error: 'Response blocked due to recitation check.' };
          }
          if (candidate.finishReason === 'STOP') {
            return { done: true };
          }
        }
      } catch {
        // partial chunk
      }
    }

    return null;
  },

  parseErrorResponse: (status, statusText, bodyText) => {
    try {
      const json = JSON.parse(bodyText);
      if (json.error?.message) {
        const msg = json.error.message;
        if (msg.includes('API key not valid') || msg.includes('API_KEY_INVALID')) {
          return 'Invalid Google Gemini API key. Please check your API key from Google AI Studio.';
        }
        if (status === 404 || msg.includes('models/')) {
          return `Model not found or unsupported (404): ${msg}. Please enter a valid Gemini model name.`;
        }
        if (status === 429) {
          return `Google Gemini rate limit exceeded (${status}). Please check your quota in Google AI Studio.`;
        }
        return `${msg} (${status})`;
      }
    } catch {}

    if (status === 401 || status === 403) {
      return 'Unauthorized (401/403): Invalid Google Gemini API key.';
    }
    if (status === 404) {
      return `Model not found (404). Please verify that the Gemini model name is valid and enabled for your API key.`;
    }
    if (status === 429) {
      return 'Rate limit exceeded (429): Google Gemini quota reached.';
    }

    return `Google Gemini error (HTTP ${status}): ${bodyText || statusText}`;
  },
};

// -------------------------------------------------------------
// 2. Anthropic Claude Provider Adapter (Native Messages API)
// -------------------------------------------------------------
export const AnthropicAdapter: ProviderDefinition = {
  id: 'anthropic',
  name: 'Anthropic Claude',
  shortName: 'Claude',
  defaultBaseUrl: 'https://api.anthropic.com/v1',
  defaultModel: 'claude-3-5-sonnet-latest',
  keyUrl: 'https://console.anthropic.com/settings/keys',
  keyLabel: 'Anthropic API Key',
  keyPlaceholder: 'sk-ant-api03-...',
  requiresKey: true,
  tagline: 'Native Anthropic Messages API',
  description: 'Direct connection to Claude models via Anthropic Console.',
  supportsCustomBaseUrl: true,

  buildStreamRequest: ({ baseUrl, apiKey, model, messages }, signal) => {
    const cleanBase = (baseUrl || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
    const url = `${cleanBase}/messages`;

    const systemMessages = messages.filter((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    // Anthropic requires strictly alternating user/assistant turns starting with 'user'
    const anthropicMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
    for (const m of nonSystemMessages) {
      const role = m.role === 'assistant' ? 'assistant' : 'user';
      if (anthropicMessages.length > 0 && anthropicMessages[anthropicMessages.length - 1].role === role) {
        anthropicMessages[anthropicMessages.length - 1].content += `\n\n${m.content}`;
      } else {
        anthropicMessages.push({ role, content: m.content });
      }
    }

    if (anthropicMessages.length === 0 || anthropicMessages[0].role !== 'user') {
      anthropicMessages.unshift({ role: 'user', content: 'Hello' });
    }

    const payload: any = {
      model: model.trim(),
      max_tokens: 4096,
      messages: anthropicMessages,
      stream: true,
    };

    if (systemMessages.length > 0) {
      payload.system = systemMessages.map((m) => m.content).join('\n\n');
    }

    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify(payload),
        signal,
      },
    };
  },

  buildTestRequest: ({ baseUrl, apiKey, model }, signal) => {
    const cleanBase = (baseUrl || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
    const url = `${cleanBase}/messages`;

    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: model.trim(),
          max_tokens: 5,
          messages: [{ role: 'user', content: 'ping' }],
        }),
        signal,
      },
    };
  },

  verifyTestResponse: (status, bodyText) => {
    try {
      const json = JSON.parse(bodyText);
      if (json.error) {
        return { ok: false, error: json.error.message || 'Anthropic returned an error.' };
      }
      if (json.type === 'message' || Array.isArray(json.content)) {
        return { ok: true };
      }
      return { ok: false, error: 'Anthropic responded without valid message content.' };
    } catch {
      return { ok: false, error: 'Failed to parse Anthropic response as JSON.' };
    }
  },

  parseStreamLine: (line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith(':')) return null;

    if (trimmed.startsWith('data: ')) {
      const data = trimmed.slice(6).trim();
      if (!data) return null;

      try {
        const json = JSON.parse(data);
        if (json.type === 'content_block_delta' && json.delta?.text) {
          return { delta: json.delta.text };
        }
        if (json.type === 'message_stop') {
          return { done: true };
        }
        if (json.type === 'error' && json.error?.message) {
          return { error: json.error.message };
        }
      } catch {
        // partial chunk
      }
    }

    return null;
  },

  parseErrorResponse: (status, statusText, bodyText) => {
    try {
      const json = JSON.parse(bodyText);
      if (json.error?.message) {
        if (status === 401) {
          return 'Invalid Anthropic API key. Please check your key from console.anthropic.com.';
        }
        if (status === 404) {
          return `Anthropic model not found (${status}): ${json.error.message}.`;
        }
        if (status === 429) {
          return `Anthropic rate limit or credit limit reached (${status}): ${json.error.message}`;
        }
        return `${json.error.message} (${status})`;
      }
    } catch {}

    if (status === 401) return 'Invalid Anthropic API key (401 Unauthorized).';
    if (status === 429) return 'Anthropic rate limit or credit quota exceeded (429).';
    return `Anthropic API error (HTTP ${status}): ${bodyText || statusText}`;
  },
};

// -------------------------------------------------------------
// 3. OpenAI Provider Adapter
// -------------------------------------------------------------
export const OpenAIAdapter: ProviderDefinition = {
  id: 'openai',
  name: 'OpenAI',
  shortName: 'OpenAI',
  defaultBaseUrl: 'https://api.openai.com/v1',
  defaultModel: 'gpt-4o-mini',
  keyUrl: 'https://platform.openai.com/api-keys',
  keyLabel: 'OpenAI API Key',
  keyPlaceholder: 'sk-...',
  requiresKey: true,
  tagline: 'Official OpenAI Chat Completions API',
  description: 'Access GPT models directly with your OpenAI API key.',
  supportsCustomBaseUrl: true,

  buildStreamRequest: ({ baseUrl, apiKey, model, messages }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://api.openai.com/v1');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          messages,
          stream: true,
        }),
        signal,
      },
    };
  },

  buildTestRequest: ({ baseUrl, apiKey, model }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://api.openai.com/v1');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 2,
        }),
        signal,
      },
    };
  },

  verifyTestResponse: (status, bodyText) => verifyOpenAITestResponse('OpenAI', bodyText),
  parseStreamLine: parseOpenAIStreamLine,
  parseErrorResponse: (status, statusText, bodyText) =>
    parseOpenAIError('OpenAI', status, statusText, bodyText),
};

// -------------------------------------------------------------
// 4. OpenRouter Provider Adapter
// -------------------------------------------------------------
export const OpenRouterAdapter: ProviderDefinition = {
  id: 'openrouter',
  name: 'OpenRouter',
  shortName: 'OpenRouter',
  defaultBaseUrl: 'https://openrouter.ai/api/v1',
  defaultModel: 'anthropic/claude-3.5-sonnet',
  keyUrl: 'https://openrouter.ai/keys',
  keyLabel: 'OpenRouter API Key',
  keyPlaceholder: 'sk-or-v1-...',
  requiresKey: true,
  tagline: 'Unified gateway to 200+ AI models',
  description: 'One API key for Claude, GPT-4o, Gemini, DeepSeek, and open models.',
  supportsCustomBaseUrl: true,

  buildStreamRequest: ({ baseUrl, apiKey, model, messages }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://openrouter.ai/api/v1');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
          'HTTP-Referer': 'https://tool-box.callsmaster.com',
          'X-Title': 'Auzaar Pro Chrome Extension',
        },
        body: JSON.stringify({
          model: model.trim(),
          messages,
          stream: true,
        }),
        signal,
      },
    };
  },

  buildTestRequest: ({ baseUrl, apiKey, model }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://openrouter.ai/api/v1');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
          'HTTP-Referer': 'https://tool-box.callsmaster.com',
          'X-Title': 'Auzaar Pro Chrome Extension',
        },
        body: JSON.stringify({
          model: model.trim(),
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 2,
        }),
        signal,
      },
    };
  },

  verifyTestResponse: (status, bodyText) => verifyOpenAITestResponse('OpenRouter', bodyText),
  parseStreamLine: parseOpenAIStreamLine,
  parseErrorResponse: (status, statusText, bodyText) =>
    parseOpenAIError('OpenRouter', status, statusText, bodyText),
};

// -------------------------------------------------------------
// 5. Groq Provider Adapter
// -------------------------------------------------------------
export const GroqAdapter: ProviderDefinition = {
  id: 'groq',
  name: 'Groq',
  shortName: 'Groq',
  defaultBaseUrl: 'https://api.groq.com/openai/v1',
  defaultModel: 'llama-3.3-70b-versatile',
  keyUrl: 'https://console.groq.com/keys',
  keyLabel: 'Groq API Key',
  keyPlaceholder: 'gsk_...',
  requiresKey: true,
  tagline: 'Ultra-fast LPU inference engine',
  description: 'Sub-second AI completions powered by Groq LPUs.',
  supportsCustomBaseUrl: true,

  buildStreamRequest: ({ baseUrl, apiKey, model, messages }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://api.groq.com/openai/v1');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          messages,
          stream: true,
        }),
        signal,
      },
    };
  },

  buildTestRequest: ({ baseUrl, apiKey, model }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://api.groq.com/openai/v1');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 2,
        }),
        signal,
      },
    };
  },

  verifyTestResponse: (status, bodyText) => verifyOpenAITestResponse('Groq', bodyText),
  parseStreamLine: parseOpenAIStreamLine,
  parseErrorResponse: (status, statusText, bodyText) =>
    parseOpenAIError('Groq', status, statusText, bodyText),
};

// -------------------------------------------------------------
// 6. DeepSeek Provider Adapter
// -------------------------------------------------------------
export const DeepSeekAdapter: ProviderDefinition = {
  id: 'deepseek',
  name: 'DeepSeek',
  shortName: 'DeepSeek',
  defaultBaseUrl: 'https://api.deepseek.com',
  defaultModel: 'deepseek-chat',
  keyUrl: 'https://platform.deepseek.com/api_keys',
  keyLabel: 'DeepSeek API Key',
  keyPlaceholder: 'sk-...',
  requiresKey: true,
  tagline: 'DeepSeek-V3 and DeepSeek-R1 Native Cloud',
  description: 'Direct high-performance access to DeepSeek models.',
  supportsCustomBaseUrl: true,

  buildStreamRequest: ({ baseUrl, apiKey, model, messages }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://api.deepseek.com');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          messages,
          stream: true,
        }),
        signal,
      },
    };
  },

  buildTestRequest: ({ baseUrl, apiKey, model }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://api.deepseek.com');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 2,
        }),
        signal,
      },
    };
  },

  verifyTestResponse: (status, bodyText) => verifyOpenAITestResponse('DeepSeek', bodyText),
  parseStreamLine: parseOpenAIStreamLine,
  parseErrorResponse: (status, statusText, bodyText) =>
    parseOpenAIError('DeepSeek', status, statusText, bodyText),
};

// -------------------------------------------------------------
// 7. Mistral AI Provider Adapter
// -------------------------------------------------------------
export const MistralAdapter: ProviderDefinition = {
  id: 'mistral',
  name: 'Mistral AI',
  shortName: 'Mistral',
  defaultBaseUrl: 'https://api.mistral.ai/v1',
  defaultModel: 'mistral-small-latest',
  keyUrl: 'https://console.mistral.ai/api-keys/',
  keyLabel: 'Mistral API Key',
  keyPlaceholder: '...',
  requiresKey: true,
  tagline: 'Frontier European AI models',
  description: 'Direct access to Mistral AI models.',
  supportsCustomBaseUrl: true,

  buildStreamRequest: ({ baseUrl, apiKey, model, messages }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://api.mistral.ai/v1');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          messages,
          stream: true,
        }),
        signal,
      },
    };
  },

  buildTestRequest: ({ baseUrl, apiKey, model }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'https://api.mistral.ai/v1');
    return {
      url,
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: model.trim(),
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 2,
        }),
        signal,
      },
    };
  },

  verifyTestResponse: (status, bodyText) => verifyOpenAITestResponse('Mistral AI', bodyText),
  parseStreamLine: parseOpenAIStreamLine,
  parseErrorResponse: (status, statusText, bodyText) =>
    parseOpenAIError('Mistral AI', status, statusText, bodyText),
};

// -------------------------------------------------------------
// 8. Custom / Local Provider Adapter (Ollama, LM Studio, etc.)
// -------------------------------------------------------------
export const CustomAdapter: ProviderDefinition = {
  id: 'custom',
  name: 'Custom / Local',
  shortName: 'Custom / Local',
  defaultBaseUrl: 'http://localhost:11434/v1',
  defaultModel: 'llama3.2',
  keyUrl: 'https://ollama.com',
  keyLabel: 'API Key (Optional)',
  keyPlaceholder: 'Optional for local Ollama / LM Studio',
  requiresKey: false,
  tagline: 'Ollama, LM Studio, vLLM, or Custom OpenAI API',
  description:
    'Works with Ollama, LM Studio, LocalAI, vLLM, or any custom endpoint. API key is optional.',
  supportsCustomBaseUrl: true,

  buildStreamRequest: ({ baseUrl, apiKey, model, messages }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'http://localhost:11434/v1');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (apiKey && apiKey.trim()) {
      headers['Authorization'] = `Bearer ${apiKey.trim()}`;
    }

    return {
      url,
      init: {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: model.trim(),
          messages,
          stream: true,
        }),
        signal,
      },
    };
  },

  buildTestRequest: ({ baseUrl, apiKey, model }, signal) => {
    const url = getOpenAIEndpoint(baseUrl || 'http://localhost:11434/v1');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (apiKey && apiKey.trim()) {
      headers['Authorization'] = `Bearer ${apiKey.trim()}`;
    }

    return {
      url,
      init: {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model: model.trim(),
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 2,
        }),
        signal,
      },
    };
  },

  verifyTestResponse: (status, bodyText) => verifyOpenAITestResponse('Local / Custom Provider', bodyText),
  parseStreamLine: parseOpenAIStreamLine,
  parseErrorResponse: (status, statusText, bodyText) => {
    return parseOpenAIError('Local / Custom Provider', status, statusText, bodyText);
  },
};

// -------------------------------------------------------------
// Provider Registry & Helper Lookups
// -------------------------------------------------------------
export const PROVIDER_ADAPTERS: Record<AIProvider, ProviderDefinition> = {
  gemini: GeminiAdapter,
  openai: OpenAIAdapter,
  openrouter: OpenRouterAdapter,
  anthropic: AnthropicAdapter,
  groq: GroqAdapter,
  deepseek: DeepSeekAdapter,
  mistral: MistralAdapter,
  custom: CustomAdapter,
};

export const ALL_PROVIDERS: ProviderDefinition[] = [
  GeminiAdapter,
  OpenAIAdapter,
  AnthropicAdapter,
  GroqAdapter,
  DeepSeekAdapter,
  MistralAdapter,
  OpenRouterAdapter,
  CustomAdapter,
];

export function getProviderAdapter(provider?: AIProvider | string): ProviderDefinition {
  if (provider && provider in PROVIDER_ADAPTERS) {
    return PROVIDER_ADAPTERS[provider as AIProvider];
  }
  return GeminiAdapter;
}
