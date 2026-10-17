import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Pin,
  PinOff,
  ExternalLink,
  Sparkles,
  Send,
  ArrowUp,
  Square,
  RotateCcw,
  Settings,
  Copy,
  Check,
  FileText,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { AiAssistantIcon } from './AiAssistantIcon';
import {
  getSavedConfig,
  saveConfig,
  testAIConnection,
  PROVIDER_DEFAULTS,
  extractPageContext,
  streamChatCompletion,
} from './aiClient';
import {
  AIConfig,
  AIProvider,
  ChatMessage,
  ProviderSavedSettings,
  TestConnectionResult,
} from './types';
import {
  ALL_PROVIDERS,
  PROVIDER_ADAPTERS,
  getProviderAdapter,
} from './adapters';

interface AiAssistantToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

const QUICK_PROMPTS = [
  'Summarize this page',
  'Find accessibility & layout issues',
  'Explain selected text',
  'Suggest CSS fixes for this page',
];

export const AiAssistantTool: React.FC<AiAssistantToolProps> = ({
  onClose,
  isPinned,
  onTogglePin,
}) => {
  // Config state
  const [provider, setProvider] = useState<AIProvider>('gemini');
  const [baseUrl, setBaseUrl] = useState<string>(PROVIDER_ADAPTERS.gemini.defaultBaseUrl);
  const [apiKey, setApiKey] = useState<string>('');
  const [model, setModel] = useState<string>('');
  const [showKey, setShowKey] = useState<boolean>(false);
  const [providerConfigs, setProviderConfigs] = useState<Partial<Record<AIProvider, ProviderSavedSettings>>>({});

  const [isConfigured, setIsConfigured] = useState<boolean>(false);
  const [showConfig, setShowConfig] = useState<boolean>(false);

  // Connection test state & verified configuration snapshot
  const [testStatus, setTestStatus] = useState<'not-tested' | 'testing' | 'success' | 'failed'>('not-tested');
  const [testResult, setTestResult] = useState<TestConnectionResult | null>(null);
  const [verifiedConfig, setVerifiedConfig] = useState<{
    provider: AIProvider;
    baseUrl: string;
    apiKey: string;
    model: string;
  } | null>(null);
  const [isTesting, setIsTesting] = useState<boolean>(false);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputPrompt, setInputPrompt] = useState<string>('');
  const [isStreaming, setIsStreaming] = useState<boolean>(false);
  const [includePageContext, setIncludePageContext] = useState<boolean>(true);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const abortStreamRef = useRef<(() => void) | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLTextAreaElement | null>(null);
  const [isInputFocused, setIsInputFocused] = useState<boolean>(false);

  // Auto-resize chat textarea to fit content smoothly up to 120px
  useEffect(() => {
    if (chatInputRef.current) {
      chatInputRef.current.style.height = 'auto';
      chatInputRef.current.style.height = `${Math.min(
        Math.max(chatInputRef.current.scrollHeight, 22),
        120
      )}px`;
    }
  }, [inputPrompt]);

  // Current provider adapter definition
  const currentAdapter = getProviderAdapter(provider);

  // Load saved config on mount
  useEffect(() => {
    getSavedConfig().then((saved) => {
      if (saved) {
        const activeProvider: AIProvider =
          saved.provider && saved.provider in PROVIDER_ADAPTERS
            ? saved.provider
            : 'gemini';
        const configs = saved.providerConfigs || {};
        const adapter = PROVIDER_ADAPTERS[activeProvider];

        setProvider(activeProvider);
        setBaseUrl(saved.baseUrl || adapter.defaultBaseUrl);
        setApiKey(saved.apiKey || '');
        const savedModel =
          saved.model && saved.model !== adapter.defaultModel ? saved.model : '';
        setModel(savedModel);
        setProviderConfigs(configs);

        const hasValidSetup =
          !adapter.requiresKey || (saved.apiKey && saved.apiKey.trim().length > 0);
        if (hasValidSetup) {
          setIsConfigured(true);
          setShowConfig(false);
          // Establish verified snapshot for the loaded valid configuration
          const effectiveModel = saved.model || adapter.defaultModel;
          setVerifiedConfig({
            provider: activeProvider,
            baseUrl: saved.baseUrl || adapter.defaultBaseUrl,
            apiKey: saved.apiKey || '',
            model: effectiveModel,
          });
          setTestStatus('success');
          setTestResult({
            ok: true,
            message: `Previously verified with ${adapter.name}`,
          });
        } else {
          setIsConfigured(false);
          setShowConfig(true);
          setVerifiedConfig(null);
          setTestStatus('not-tested');
        }
      } else {
        setIsConfigured(false);
        setShowConfig(true);
        setVerifiedConfig(null);
        setTestStatus('not-tested');
      }
    });
  }, []);

  // Invalidate previous test result whenever any configuration parameter changes
  const invalidateTest = () => {
    setVerifiedConfig(null);
    setTestStatus('not-tested');
    setTestResult(null);
  };

  // Compute whether the current configuration exactly matches a verified test snapshot
  const currentEffectiveConfig = {
    provider,
    baseUrl: baseUrl.trim() || currentAdapter.defaultBaseUrl,
    apiKey: apiKey.trim(),
    model: model.trim() || currentAdapter.defaultModel,
  };

  const isCurrentConfigVerified = Boolean(
    verifiedConfig &&
    testResult?.ok &&
    testStatus === 'success' &&
    verifiedConfig.provider === currentEffectiveConfig.provider &&
    verifiedConfig.baseUrl === currentEffectiveConfig.baseUrl &&
    verifiedConfig.apiKey === currentEffectiveConfig.apiKey &&
    verifiedConfig.model === currentEffectiveConfig.model
  );

  // Auto-scroll chat to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  // Handle provider selection switch
  const handleSelectProvider = (newProvider: AIProvider) => {
    if (newProvider === provider) return;

    // 1. Stash current inputs in per-provider map
    const updatedConfigs: Partial<Record<AIProvider, ProviderSavedSettings>> = {
      ...providerConfigs,
      [provider]: {
        baseUrl: baseUrl.trim(),
        apiKey: apiKey.trim(),
        model: model.trim(),
      },
    };
    setProviderConfigs(updatedConfigs);

    // 2. Load settings for the new provider
    const newAdapter = PROVIDER_ADAPTERS[newProvider];
    const savedForNew = updatedConfigs[newProvider];

    setProvider(newProvider);
    setBaseUrl(savedForNew?.baseUrl || newAdapter.defaultBaseUrl);
    setApiKey(savedForNew?.apiKey || '');
    const savedModel =
      savedForNew?.model && savedForNew.model !== newAdapter.defaultModel
        ? savedForNew.model
        : '';
    setModel(savedModel);

    // Invalidate test results immediately on provider switch
    invalidateTest();
  };

  // Test connection
  const handleTestConnection = async () => {
    if (isTesting) return; // Prevent duplicate requests
    setIsTesting(true);
    setTestStatus('testing');
    setTestResult(null);
    setVerifiedConfig(null);

    const configToTest: AIConfig = {
      provider,
      baseUrl: baseUrl.trim() || currentAdapter.defaultBaseUrl,
      apiKey: apiKey.trim(),
      model: model.trim() || currentAdapter.defaultModel,
    };

    try {
      const res = await testAIConnection(configToTest);
      setTestResult(res);
      if (res.ok) {
        setTestStatus('success');
        setVerifiedConfig({
          provider: configToTest.provider,
          baseUrl: configToTest.baseUrl,
          apiKey: configToTest.apiKey,
          model: configToTest.model,
        });
      } else {
        setTestStatus('failed');
        setVerifiedConfig(null);
      }
    } catch (err: any) {
      setTestResult({
        ok: false,
        error: err?.message || 'Connection test failed unexpectedly',
      });
      setTestStatus('failed');
      setVerifiedConfig(null);
    } finally {
      setIsTesting(false);
    }
  };

  // Save config & start chatting (Strictly blocked until verified)
  const handleStartChatting = async () => {
    if (!isCurrentConfigVerified) {
      setTestStatus('failed');
      setTestResult({
        ok: false,
        error: 'Mandatory: You must successfully test your connection before you can start chatting.',
      });
      return;
    }
    const finalBaseUrl = baseUrl.trim() || currentAdapter.defaultBaseUrl;
    const finalApiKey = apiKey.trim();
    const finalModel = model.trim() || currentAdapter.defaultModel;

    const updatedConfigs: Partial<Record<AIProvider, ProviderSavedSettings>> = {
      ...providerConfigs,
      [provider]: {
        baseUrl: finalBaseUrl,
        apiKey: finalApiKey,
        model: finalModel,
      },
    };

    const config: AIConfig = {
      provider,
      baseUrl: finalBaseUrl,
      apiKey: finalApiKey,
      model: finalModel,
      providerConfigs: updatedConfigs,
    };

    await saveConfig(config);
    setProviderConfigs(updatedConfigs);
    setIsConfigured(true);
    setShowConfig(false);
    setTestResult(null);
  };

  // Send message
  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputPrompt).trim();
    if (!text || isStreaming) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now(),
    };

    const assistantMsgId = `asst-${Date.now()}`;
    const assistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages([...nextMessages, assistantMsg]);
    setInputPrompt('');
    setIsStreaming(true);

    // Prepare API messages with system instructions and optional page context
    const apiMessages: { role: string; content: string }[] = [];

    let systemContent =
      'You are Auzaar Pro AI Assistant, an expert web developer, UI/UX designer, accessibility specialist, and developer companion assisting the user inside their browser.';

    if (includePageContext) {
      const pageCtx = extractPageContext();
      systemContent += `\n\n${pageCtx}`;
    }

    apiMessages.push({ role: 'system', content: systemContent });

    // Include recent history (up to last 10 messages)
    for (const m of nextMessages.slice(-10)) {
      apiMessages.push({ role: m.role, content: m.content });
    }

    const currentConfig: AIConfig = {
      provider,
      baseUrl: baseUrl.trim() || currentAdapter.defaultBaseUrl,
      apiKey: apiKey.trim(),
      model: model.trim() || currentAdapter.defaultModel,
    };

    const abortFn = streamChatCompletion({
      config: currentConfig,
      messages: apiMessages,
      onDelta: (delta) => {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, content: m.content + delta } : m
          )
        );
      },
      onDone: () => {
        setIsStreaming(false);
        abortStreamRef.current = null;
      },
      onError: (err) => {
        setIsStreaming(false);
        abortStreamRef.current = null;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                ...m,
                content:
                  m.content ||
                  `⚠️ Error: ${err}\n\nPlease verify your API key, model name, and endpoint in Settings.`,
              }
              : m
          )
        );
      },
    });

    abortStreamRef.current = abortFn;
  };

  const handleStopStream = () => {
    if (abortStreamRef.current) {
      abortStreamRef.current();
      abortStreamRef.current = null;
    }
    setIsStreaming(false);
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedMsgId(id);
    setTimeout(() => setCopiedMsgId(null), 2000);
  };

  const handleClearChat = () => {
    handleStopStream();
    setMessages([]);
  };

  const isKeyMissing = currentAdapter.requiresKey && !apiKey.trim();

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        background: '#141518',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .ai-spin {
          animation: spin 1s linear infinite;
        }
        input::placeholder {
          color: #64748b !important;
          opacity: 0.85;
        }
      `}</style>

      {/* Top Header (Draggable) */}
      <div
        data-popup-header="true"
        title="Click and hold to drag panel • Double-click to reset position"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: 'rgba(192, 132, 252, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <AiAssistantIcon size={16} color="#c084fc" />
          </div>
          <span
            style={{
              fontSize: 13.5,
              fontWeight: 600,
              color: '#f1f5f9',
              letterSpacing: '-0.01em',
              whiteSpace: 'nowrap',
            }}
          >
            AI Assistant
          </span>

          {isConfigured && !showConfig && (
            <button
              onClick={() => setShowConfig(true)}
              title={`Provider: ${currentAdapter.name} | Model: ${model || currentAdapter.defaultModel}. Click to configure.`}
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 6,
                padding: '2px 8px',
                color: '#cbd5e1',
                fontSize: 11,
                fontFamily: "'JetBrains Mono', monospace",
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                maxWidth: 160,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              <span
                style={{
                  color: '#38bdf8',
                  fontWeight: 600,
                  fontSize: 10,
                  textTransform: 'uppercase',
                }}
              >
                {currentAdapter.shortName}
              </span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {model || currentAdapter.defaultModel}
              </span>
              <Settings size={11} color="#94a3b8" />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin panel' : 'Pin panel'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: isPinned ? 'rgba(192, 132, 252, 0.2)' : 'transparent',
                border: 'none',
                color: isPinned ? '#c084fc' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
            </button>
          )}

          <button
            onClick={onClose}
            title="Close AI Assistant"
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Main Body: Configuration Card OR Chat Interface */}
      {showConfig || !isConfigured ? (
        /* Connect a model Configuration View */
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              background: '#1c1d22',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 16,
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
            }}
          >
            {/* Header: Sparkle + Connect a model */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={16} color="#38bdf8" />
                <span style={{ fontSize: 15, fontWeight: 700, color: '#ffffff' }}>
                  Connect a model
                </span>
              </div>

              {isConfigured && (
                <button
                  onClick={() => setShowConfig(false)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: 12,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                >
                  <X size={14} />
                  <span>Back to chat</span>
                </button>
              )}
            </div>

            {/* Provider Section Header */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <label style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 600 }}>
                  Provider
                </label>
                <a
                  href={currentAdapter.keyUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    fontSize: 12,
                    color: '#38bdf8',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <span>Get an API key</span>
                  <ExternalLink size={12} />
                </a>
              </div>

              {/* Provider Selection Grid: 8 Supported AI Providers */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 6,
                  background: '#15161b',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 12,
                  padding: 6,
                }}
              >
                {ALL_PROVIDERS.map((p) => {
                  const isSelected = provider === p.id;

                  return (
                    <button
                      key={p.id}
                      onClick={() => handleSelectProvider(p.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 8,
                        background: isSelected ? '#2c2d38' : 'transparent',
                        border: isSelected
                          ? '1px solid rgba(56, 189, 248, 0.5)'
                          : '1px solid transparent',
                        color: isSelected ? '#ffffff' : '#94a3b8',
                        fontSize: 12,
                        fontWeight: isSelected ? 600 : 500,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        textAlign: 'left',
                        boxShadow: isSelected
                          ? '0 2px 8px rgba(56, 189, 248, 0.15)'
                          : 'none',
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                          e.currentTarget.style.color = '#e2e8f0';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.color = '#94a3b8';
                        }
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          minWidth: 0,
                          overflow: 'hidden',
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            background: isSelected
                              ? '#38bdf8'
                              : 'rgba(255, 255, 255, 0.2)',
                            flexShrink: 0,
                          }}
                        />
                        <span
                          style={{
                            textOverflow: 'ellipsis',
                            overflow: 'hidden',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {p.name}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Provider Info Banner */}
              <div
                style={{
                  background: 'rgba(56, 189, 248, 0.06)',
                  border: '1px solid rgba(56, 189, 248, 0.15)',
                  borderRadius: 8,
                  padding: '8px 10px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                  fontSize: 11.5,
                  color: '#94a3b8',
                  lineHeight: 1.45,
                }}
              >
                <div style={{ color: '#38bdf8', marginTop: 1, flexShrink: 0 }}>
                  <Sparkles size={13} />
                </div>
                <div>
                  <span style={{ color: '#e2e8f0', fontWeight: 600 }}>
                    {currentAdapter.name}:
                  </span>{' '}
                  {currentAdapter.description}
                </div>
              </div>
            </div>

            {/* Base URL Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <label style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 500 }}>
                  Base URL
                </label>
                {baseUrl !== currentAdapter.defaultBaseUrl && (
                  <button
                    onClick={() => {
                      setBaseUrl(currentAdapter.defaultBaseUrl);
                      invalidateTest();
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#38bdf8',
                      fontSize: 11,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Reset default
                  </button>
                )}
              </div>
              <input
                type="text"
                value={baseUrl}
                onChange={(e) => {
                  setBaseUrl(e.target.value);
                  invalidateTest();
                }}
                placeholder={currentAdapter.defaultBaseUrl}
                style={{
                  background: '#202128',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 8,
                  padding: '9px 12px',
                  color: '#e2e8f0',
                  fontSize: 12,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  outline: 'none',
                }}
              />
            </div>

            {/* API Key Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <label style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 500 }}>
                  {currentAdapter.keyLabel}
                </label>
                {!currentAdapter.requiresKey && (
                  <span
                    style={{
                      fontSize: 11,
                      color: '#84cc16',
                      background: 'rgba(132, 204, 22, 0.12)',
                      padding: '1px 6px',
                      borderRadius: 4,
                    }}
                  >
                    Optional for local
                  </span>
                )}
              </div>

              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    invalidateTest();
                  }}
                  placeholder={currentAdapter.keyPlaceholder}
                  style={{
                    width: '100%',
                    background: '#202128',
                    border:
                      isKeyMissing && apiKey.length === 0
                        ? '1px solid rgba(255, 255, 255, 0.12)'
                        : '1px solid rgba(56, 189, 248, 0.4)',
                    borderRadius: 8,
                    padding: '9px 36px 9px 12px',
                    color: '#e2e8f0',
                    fontSize: 12.5,
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />

                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  title={showKey ? 'Hide API key' : 'Show API key'}
                  style={{
                    position: 'absolute',
                    right: 8,
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                >
                  {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>

            {/* Model Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <label style={{ fontSize: 13, color: '#e2e8f0', fontWeight: 500 }}>
                  Model
                </label>
                {model.trim().length > 0 && (
                  <button
                    onClick={() => {
                      setModel('');
                      invalidateTest();
                    }}
                    title="Clear custom model to use default placeholder"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#38bdf8',
                      fontSize: 11,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    Clear (use default)
                  </button>
                )}
              </div>

              <input
                type="text"
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  invalidateTest();
                }}
                placeholder={currentAdapter.defaultModel}
                style={{
                  background: '#202128',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 8,
                  padding: '9px 12px',
                  color: '#e2e8f0',
                  fontSize: 12.5,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  outline: 'none',
                }}
              />
            </div>

            {/* Test Connection Button & Status Feedback */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting || (currentAdapter.requiresKey && !apiKey.trim())}
                style={{
                  width: '100%',
                  background: '#22232b',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: 8,
                  padding: '9px 12px',
                  color:
                    currentAdapter.requiresKey && !apiKey.trim()
                      ? '#64748b'
                      : '#cbd5e1',
                  fontSize: 12.5,
                  fontWeight: 500,
                  cursor:
                    isTesting || (currentAdapter.requiresKey && !apiKey.trim())
                      ? 'not-allowed'
                      : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isTesting && (!currentAdapter.requiresKey || apiKey.trim())) {
                    e.currentTarget.style.background = '#2a2b36';
                    e.currentTarget.style.color = '#ffffff';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#22232b';
                  e.currentTarget.style.color =
                    currentAdapter.requiresKey && !apiKey.trim()
                      ? '#64748b'
                      : '#cbd5e1';
                }}
              >
                <RefreshCw
                  size={13}
                  className={isTesting ? 'ai-spin' : ''}
                  color={isTesting ? '#38bdf8' : '#94a3b8'}
                />
                <span>
                  {isTesting
                    ? 'Testing connection...'
                    : `Test Connection (${currentAdapter.shortName})`}
                </span>
              </button>

              {/* Connection Test Status Indicator (4 States: Not tested, Testing, Connection successful, Connection failed) */}
              <div
                style={{
                  padding: '11px 13px',
                  borderRadius: 8,
                  fontSize: 12,
                  lineHeight: 1.45,
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 9,
                  background:
                    testStatus === 'success' && isCurrentConfigVerified
                      ? 'rgba(34, 197, 94, 0.12)'
                      : testStatus === 'failed'
                        ? 'rgba(239, 68, 68, 0.12)'
                        : testStatus === 'testing'
                          ? 'rgba(56, 189, 248, 0.12)'
                          : 'rgba(255, 255, 255, 0.03)',
                  border:
                    testStatus === 'success' && isCurrentConfigVerified
                      ? '1px solid rgba(34, 197, 94, 0.35)'
                      : testStatus === 'failed'
                        ? '1px solid rgba(239, 68, 68, 0.35)'
                        : testStatus === 'testing'
                          ? '1px solid rgba(56, 189, 248, 0.35)'
                          : '1px solid rgba(255, 255, 255, 0.08)',
                  color:
                    testStatus === 'success' && isCurrentConfigVerified
                      ? '#86efac'
                      : testStatus === 'failed'
                        ? '#fca5a5'
                        : testStatus === 'testing'
                          ? '#7dd3fc'
                          : '#94a3b8',
                  transition: 'all 0.2s ease',
                }}
              >
                <div style={{ marginTop: 2, flexShrink: 0 }}>
                  {testStatus === 'testing' ? (
                    <RefreshCw size={14} className="ai-spin" color="#38bdf8" />
                  ) : testStatus === 'success' && isCurrentConfigVerified ? (
                    <CheckCircle2 size={14} color="#22c55e" />
                  ) : testStatus === 'failed' ? (
                    <AlertCircle size={14} color="#ef4444" />
                  ) : (
                    <AlertCircle size={14} color="#94a3b8" />
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>
                      {testStatus === 'testing'
                        ? 'Testing connection...'
                        : testStatus === 'success' && isCurrentConfigVerified
                          ? 'Connection successful'
                          : testStatus === 'failed'
                            ? 'Connection failed'
                            : 'Not tested'}
                    </span>
                    {(!isCurrentConfigVerified || testStatus === 'not-tested') && (
                      <span
                        style={{
                          fontSize: 9.5,
                          background: 'rgba(234, 179, 8, 0.15)',
                          color: '#facc15',
                          padding: '1px 5px',
                          borderRadius: 4,
                          fontWeight: 600,
                        }}
                      >
                        Test Required
                      </span>
                    )}
                  </div>
                  <div style={{ marginTop: 2, fontSize: 11.5, wordBreak: 'break-word' }}>
                    {testStatus === 'testing'
                      ? `Contacting ${currentAdapter.name} and validating model '${model.trim() || currentAdapter.defaultModel}'...`
                      : testStatus === 'success' && isCurrentConfigVerified
                        ? testResult?.message || 'Connection verified. Model is responsive and ready.'
                        : testStatus === 'failed'
                          ? testResult?.error || 'Validation failed. Check your API key and model.'
                          : 'You must test your connection successfully before you can start chatting.'}
                  </div>
                </div>
              </div>
            </div>

            {/* Start Chatting Button (Strictly Disabled until Connection is Verified) */}
            <button
              onClick={handleStartChatting}
              disabled={!isCurrentConfigVerified || isTesting}
              title={
                !isCurrentConfigVerified
                  ? 'Mandatory: You must test and verify your connection successfully before chatting'
                  : 'Connection verified. Start chatting!'
              }
              style={{
                marginTop: 4,
                width: '100%',
                background: isCurrentConfigVerified ? '#ffffff' : '#22232b',
                border: isCurrentConfigVerified
                  ? 'none'
                  : '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 9999,
                padding: '11px',
                color: isCurrentConfigVerified ? '#0f172a' : '#64748b',
                fontSize: 13.5,
                fontWeight: 600,
                cursor: isCurrentConfigVerified ? 'pointer' : 'not-allowed',
                opacity: isCurrentConfigVerified ? 1 : 0.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                transition: 'all 0.2s ease',
                boxShadow: isCurrentConfigVerified
                  ? '0 4px 14px rgba(255, 255, 255, 0.18)'
                  : 'none',
              }}
            >
              <Sparkles size={15} color={isCurrentConfigVerified ? '#0f172a' : '#64748b'} />
              <span>{isCurrentConfigVerified ? 'Start chatting' : 'Start chatting (Test Required)'}</span>
            </button>

            {/* Security and client storage note */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                fontSize: 11,
                color: '#64748b',
                marginTop: 2,
                textAlign: 'center',
              }}
            >
              <ShieldCheck size={13} color="#475569" />
              <span>
                Keys are stored locally in your browser (chrome.storage.local) and sent directly to provider.
              </span>
            </div>
          </div>
        </div>
      ) : (
        /* Chat Interface View */
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Sub-bar: Page Context Toggle + Model Badge + Clear Chat */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 14px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
              background: 'rgba(0, 0, 0, 0.2)',
            }}
          >
            <button
              onClick={() => setIncludePageContext((prev) => !prev)}
              title="Attach active webpage text and title context to queries"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: includePageContext
                  ? 'rgba(56, 189, 248, 0.15)'
                  : 'transparent',
                border: includePageContext
                  ? '1px solid rgba(56, 189, 248, 0.3)'
                  : '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 6,
                padding: '3px 8px',
                color: includePageContext ? '#38bdf8' : '#94a3b8',
                fontSize: 11,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <FileText size={12} />
              <span>Page Context: {includePageContext ? 'ON' : 'OFF'}</span>
            </button>

            <button
              onClick={handleClearChat}
              title="Clear conversation"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                fontSize: 11,
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
              }}
            >
              <RotateCcw size={11} />
              <span>Clear chat</span>
            </button>
          </div>

          {/* Messages Stream Area */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {messages.length === 0 ? (
              /* Empty state with prompt chips */
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '30px 10px',
                  textAlign: 'center',
                  gap: 16,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    background: 'rgba(192, 132, 252, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <AiAssistantIcon size={22} color="#c084fc" />
                </div>

                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9' }}>
                    Ask anything about this page
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                    Using <strong style={{ color: '#e2e8f0' }}>{model}</strong> on{' '}
                    <span style={{ color: '#38bdf8' }}>{currentAdapter.name}</span>
                  </div>
                </div>

                {/* Quick Prompts */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    width: '100%',
                    maxWidth: 320,
                  }}
                >
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleSendMessage(prompt)}
                      style={{
                        background: '#1c1d24',
                        border: '1px solid rgba(255, 255, 255, 0.07)',
                        borderRadius: 8,
                        padding: '8px 12px',
                        color: '#cbd5e1',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#252631';
                        e.currentTarget.style.color = '#ffffff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#1c1d24';
                        e.currentTarget.style.color = '#cbd5e1';
                      }}
                    >
                      {prompt} →
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isCopied = copiedMsgId === msg.id;

                return (
                  <div
                    key={msg.id}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: isUser ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <div
                      style={{
                        maxWidth: '88%',
                        background: isUser ? '#22232b' : '#191a20',
                        border: isUser
                          ? '1px solid rgba(255, 255, 255, 0.12)'
                          : '1px solid rgba(255, 255, 255, 0.07)',
                        borderRadius: 12,
                        padding: '10px 12px',
                        color: isUser ? '#ffffff' : '#e2e8f0',
                        fontSize: 12.5,
                        lineHeight: 1.55,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        position: 'relative',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                      }}
                    >
                      {msg.content || (isStreaming ? 'Thinking...' : '')}

                      {/* Copy message button on assistant response */}
                      {!isUser && msg.content && (
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            marginTop: 6,
                          }}
                        >
                          <button
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            title="Copy response"
                            style={{
                              background: 'transparent',
                              border: 'none',
                              color: isCopied ? '#84cc16' : '#64748b',
                              cursor: 'pointer',
                              padding: 2,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 10,
                            }}
                          >
                            {isCopied ? <Check size={11} /> : <Copy size={11} />}
                            <span>{isCopied ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Chat Input Bar */}
          <div
            style={{
              padding: '10px 14px 12px',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              background: '#191a20',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {/* Unified Modern Input Card */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                background: '#22232b',
                border: isInputFocused
                  ? '1px solid rgba(56, 189, 248, 0.5)'
                  : '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 12,
                padding: '7px 7px 7px 12px',
                gap: 8,
                boxShadow: isInputFocused
                  ? '0 0 0 2px rgba(56, 189, 248, 0.15), 0 2px 8px rgba(0, 0, 0, 0.25)'
                  : '0 2px 6px rgba(0, 0, 0, 0.15)',
                transition: 'all 0.15s ease',
              }}
            >
              <textarea
                ref={chatInputRef}
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onFocus={() => setIsInputFocused(true)}
                onBlur={() => setIsInputFocused(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={`Ask ${currentAdapter.shortName} about this page...`}
                rows={1}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  padding: '4px 0',
                  margin: 0,
                  color: '#f8fafc',
                  fontSize: 13,
                  lineHeight: 1.45,
                  fontFamily: "'Inter', sans-serif",
                  resize: 'none',
                  boxSizing: 'border-box',
                  maxHeight: 120,
                  minHeight: 22,
                }}
              />

              {isStreaming ? (
                <button
                  onClick={handleStopStream}
                  title="Stop generation"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: 'rgba(239, 68, 68, 0.2)',
                    border: '1px solid rgba(239, 68, 68, 0.4)',
                    color: '#f87171',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
                  }}
                >
                  <Square size={13} fill="#f87171" />
                </button>
              ) : (
                <button
                  onClick={() => handleSendMessage()}
                  disabled={!inputPrompt.trim()}
                  title={inputPrompt.trim() ? 'Send message' : 'Type a message to send'}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    background: inputPrompt.trim()
                      ? '#38bdf8'
                      : 'rgba(255, 255, 255, 0.05)',
                    border: 'none',
                    color: inputPrompt.trim()
                      ? '#0f172a'
                      : 'rgba(255, 255, 255, 0.25)',
                    cursor: inputPrompt.trim() ? 'pointer' : 'default',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'all 0.15s ease',
                    boxShadow: inputPrompt.trim()
                      ? '0 2px 8px rgba(56, 189, 248, 0.35)'
                      : 'none',
                  }}
                  onMouseEnter={(e) => {
                    if (inputPrompt.trim()) {
                      e.currentTarget.style.transform = 'scale(1.04)';
                      e.currentTarget.style.background = '#7dd3fc';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (inputPrompt.trim()) {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.background = '#38bdf8';
                    }
                  }}
                >
                  <ArrowUp size={16} strokeWidth={2.4} />
                </button>
              )}
            </div>

            {/* Micro hint below */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 4px',
                fontSize: 10.5,
                color: '#64748b',
              }}
            >
              <span>
                <strong>Enter</strong> to send • <strong>Shift + Enter</strong> for new line
              </span>
              <span
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10,
                  color: '#94a3b8',
                }}
              >
                {model.trim() || currentAdapter.defaultModel}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
