export type AIProvider =
  | 'gemini'
  | 'openai'
  | 'anthropic'
  | 'groq'
  | 'deepseek'
  | 'mistral'
  | 'openrouter'
  | 'custom';

export interface ProviderSavedSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface AIConfig {
  provider: AIProvider;
  baseUrl: string;
  apiKey: string;
  model: string;
  providerConfigs?: Partial<Record<AIProvider, ProviderSavedSettings>>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface TestConnectionResult {
  ok: boolean;
  message?: string;
  error?: string;
  latencyMs?: number;
  model?: string;
  status?: number;
}
