import { AIConfig, AIProvider, TestConnectionResult } from './types';
import { PROVIDER_ADAPTERS } from './adapters';

export const PROVIDER_DEFAULTS: Record<
  AIProvider,
  { baseUrl: string; model: string; keyUrl: string }
> = {
  gemini: {
    baseUrl: PROVIDER_ADAPTERS.gemini.defaultBaseUrl,
    model: PROVIDER_ADAPTERS.gemini.defaultModel,
    keyUrl: PROVIDER_ADAPTERS.gemini.keyUrl,
  },
  openai: {
    baseUrl: PROVIDER_ADAPTERS.openai.defaultBaseUrl,
    model: PROVIDER_ADAPTERS.openai.defaultModel,
    keyUrl: PROVIDER_ADAPTERS.openai.keyUrl,
  },
  anthropic: {
    baseUrl: PROVIDER_ADAPTERS.anthropic.defaultBaseUrl,
    model: PROVIDER_ADAPTERS.anthropic.defaultModel,
    keyUrl: PROVIDER_ADAPTERS.anthropic.keyUrl,
  },
  groq: {
    baseUrl: PROVIDER_ADAPTERS.groq.defaultBaseUrl,
    model: PROVIDER_ADAPTERS.groq.defaultModel,
    keyUrl: PROVIDER_ADAPTERS.groq.keyUrl,
  },
  deepseek: {
    baseUrl: PROVIDER_ADAPTERS.deepseek.defaultBaseUrl,
    model: PROVIDER_ADAPTERS.deepseek.defaultModel,
    keyUrl: PROVIDER_ADAPTERS.deepseek.keyUrl,
  },
  mistral: {
    baseUrl: PROVIDER_ADAPTERS.mistral.defaultBaseUrl,
    model: PROVIDER_ADAPTERS.mistral.defaultModel,
    keyUrl: PROVIDER_ADAPTERS.mistral.keyUrl,
  },
  openrouter: {
    baseUrl: PROVIDER_ADAPTERS.openrouter.defaultBaseUrl,
    model: PROVIDER_ADAPTERS.openrouter.defaultModel,
    keyUrl: PROVIDER_ADAPTERS.openrouter.keyUrl,
  },
  custom: {
    baseUrl: PROVIDER_ADAPTERS.custom.defaultBaseUrl,
    model: PROVIDER_ADAPTERS.custom.defaultModel,
    keyUrl: PROVIDER_ADAPTERS.custom.keyUrl,
  },
};

const STORAGE_KEY = 'auzaar_ai_config';

/**
 * Load saved AI configuration from chrome.storage.local
 */
export async function getSavedConfig(): Promise<AIConfig | null> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_KEY], (res) => {
      resolve((res[STORAGE_KEY] as AIConfig) || null);
    });
  });
}

/**
 * Save AI configuration into chrome.storage.local
 */
export async function saveConfig(config: AIConfig): Promise<void> {
  if (typeof chrome === 'undefined' || !chrome.storage?.local) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {}
    return;
  }
  return new Promise((resolve) => {
    chrome.storage.local.set({ [STORAGE_KEY]: config }, () => {
      resolve();
    });
  });
}

/**
 * Test AI connection with provider and active credentials
 */
export async function testAIConnection(config: AIConfig): Promise<TestConnectionResult> {
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    return {
      ok: false,
      error: 'Chrome extension runtime is unavailable in this environment.',
    };
  }

  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        type: 'AI_TEST_CONNECTION',
        provider: config.provider,
        baseUrl: config.baseUrl,
        apiKey: config.apiKey,
        model: config.model,
      },
      (res: TestConnectionResult | undefined) => {
        if (chrome.runtime.lastError) {
          resolve({
            ok: false,
            error: chrome.runtime.lastError.message || 'Failed to communicate with extension background worker',
          });
        } else if (!res) {
          resolve({
            ok: false,
            error: 'No response received from background service worker.',
          });
        } else {
          resolve(res);
        }
      }
    );
  });
}

/**
 * Extract active webpage context for AI understanding
 */
export function extractPageContext(): string {
  try {
    const title = document.title || 'Untitled page';
    const url = window.location.href;
    const selectedText = window.getSelection()?.toString().trim();

    const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
      .filter((h) => !h.closest('tool-box-root, auzaar-pro-root'))
      .map((h) => h.textContent?.trim())
      .filter(Boolean)
      .slice(0, 10)
      .join(' | ');

    // Extract readable body text snippet
    const mainEl =
      document.querySelector('main, article, #content, .content') || document.body;
    const clone = mainEl.cloneNode(true) as HTMLElement;

    // Remove scripts, styles, and Auzaar Pro internal elements
    clone
      .querySelectorAll('script, style, noscript, tool-box-root, auzaar-pro-root')
      .forEach((s) => s.remove());
    const rawText = clone.textContent || '';
    const cleanText = rawText.replace(/\s+/g, ' ').trim().slice(0, 2000);

    return `[Active Page Context]\nTitle: ${title}\nURL: ${url}\n${
      selectedText ? `Selected text: "${selectedText}"\n` : ''
    }Headings: ${headings || 'none'}\nPage Excerpt: ${cleanText}`;
  } catch (err) {
    console.warn('[Auzaar Pro] Error extracting page context:', err);
    return `[Active Page Context]\nURL: ${window.location.href}`;
  }
}

/**
 * Send streaming chat completion through background service worker
 */
export function streamChatCompletion({
  config,
  messages,
  onDelta,
  onDone,
  onError,
}: {
  config: AIConfig;
  messages: { role: string; content: string }[];
  onDelta: (delta: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
}): () => void {
  let port: chrome.runtime.Port | null = null;
  let isClosed = false;

  try {
    port = chrome.runtime.connect({ name: 'ai-stream' });

    port.onMessage.addListener((msg) => {
      if (isClosed) return;
      if (msg.type === 'DELTA') {
        onDelta(msg.delta);
      } else if (msg.type === 'DONE') {
        onDone();
        port?.disconnect();
      } else if (msg.type === 'ERROR') {
        onError(msg.error);
        port?.disconnect();
      }
    });

    port.onDisconnect.addListener(() => {
      if (!isClosed) {
        onDone();
      }
    });

    port.postMessage({
      type: 'START_CHAT',
      provider: config.provider,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model: config.model,
      messages,
    });
  } catch (err: any) {
    onError(err?.message || 'Failed to initialize AI stream');
  }

  // Return abort function
  return () => {
    isClosed = true;
    try {
      port?.disconnect();
    } catch {}
  };
}
