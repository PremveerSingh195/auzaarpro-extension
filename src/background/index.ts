// Auzaar Pro - Background Service Worker (Manifest V3)
import { getProviderAdapter } from '../tools/ai-assistant/adapters';

// Unblock iframe headers for Responsive Viewer (removes X-Frame-Options, frame-ancestors CSP, COOP/COEP/CORP)
async function setupIframeUnblockRules() {
  try {
    if (!chrome?.declarativeNetRequest) return;
    const RULE_ID = 9999;
    const headersToRemove = [
      'x-frame-options',
      'frame-options',
      'content-security-policy',
      'content-security-policy-report-only',
      'cross-origin-opener-policy',
      'cross-origin-embedder-policy',
      'cross-origin-resource-policy',
    ];

    const rule: chrome.declarativeNetRequest.Rule = {
      id: RULE_ID,
      priority: 1,
      action: {
        type: 'modifyHeaders' as chrome.declarativeNetRequest.RuleActionType,
        responseHeaders: headersToRemove.map((header) => ({
          header,
          operation: 'remove' as chrome.declarativeNetRequest.HeaderOperation,
        })),
      },
      condition: {
        urlFilter: '*',
        resourceTypes: ['sub_frame' as chrome.declarativeNetRequest.ResourceType],
      },
    };

    // 1. Update dynamic rules (persistent across service worker wakeups and browser restarts)
    if (chrome.declarativeNetRequest.updateDynamicRules) {
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [RULE_ID],
        addRules: [rule],
      });
    }

    // 2. Also ensure session rules are updated
    if (chrome.declarativeNetRequest.updateSessionRules) {
      await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: [RULE_ID],
        addRules: [rule],
      }).catch(() => {});
    }

    console.log('[Auzaar Pro] DeclarativeNetRequest subframe unblock rules active');
  } catch (err) {
    console.warn('[Auzaar Pro] DeclarativeNetRequest rules setup error:', err);
  }
}

chrome.runtime.onInstalled.addListener((details) => {
  setupIframeUnblockRules();
  if (details.reason === 'install') {
    console.log('[Auzaar Pro] Extension installed successfully!');
    chrome.storage.local.set({
      toolbox_settings: {
        theme: 'dark',
        accentColor: 'indigo',
        defaultFormat: 'png',
        jpgQuality: 90,
        sidebarPosition: 'right',
        dockVisible: true,
      },
      auzaar_settings: {
        theme: 'dark',
        accentColor: 'indigo',
        defaultFormat: 'png',
        jpgQuality: 90,
        sidebarPosition: 'right',
        dockVisible: true,
      },
    });
  }
});

setupIframeUnblockRules();

// Helper to toggle shell on active tab with auto-injection fallback
async function toggleShellOnTab(tabId: number) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'TOGGLE_SHELL' });
  } catch (err) {
    // If content script was not already loaded on this page (e.g. tabs opened before extension load)
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['content.js'],
      });
      setTimeout(() => {
        chrome.tabs.sendMessage(tabId, { type: 'TOGGLE_SHELL' }).catch(() => { });
      }, 150);
    } catch (e) {
      console.warn('[Auzaar Pro] Cannot inject on this tab (e.g. chrome:// or protected page):', e);
    }
  }
}

// 1. Chrome Action icon clicked -> Toggle On-Page Sidebar directly!
chrome.action.onClicked.addListener(async (tab) => {
  if (tab.id) {
    await toggleShellOnTab(tab.id);
  }
});

// 2. Keyboard shortcuts
chrome.commands.onCommand.addListener(async (command) => {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const activeTabId = tabs[0]?.id;
  if (!activeTabId) return;

  if (command === 'toggle-shell') {
    await toggleShellOnTab(activeTabId);
  } else if (command === 'quick-screenshot') {
    chrome.tabs.sendMessage(activeTabId, { type: 'QUICK_SCREENSHOT' }).catch(() => { });
  }
});

// 3. Message handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || !message.type) return false;

  // Toggle Shell on Active Tab (e.g. from popup)
  if (message.type === 'TOGGLE_SHELL_ACTIVE_TAB') {
    chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
      const activeTabId = tabs[0]?.id;
      if (activeTabId) {
        await toggleShellOnTab(activeTabId);
      }
    });
    sendResponse({ ok: true });
    return true;
  }

  // Capture Visible Tab
  if (message.type === 'CAPTURE_VISIBLE_TAB') {
    const format = message.format === 'jpeg' ? 'jpeg' : 'png';
    const options: chrome.extensionTypes.ImageDetails = {
      format: format,
    };
    if (format === 'jpeg' && typeof message.quality === 'number') {
      options.quality = Math.max(1, Math.min(100, Math.round(message.quality * 100)));
    }

    const captureCallback = (dataUrl?: string) => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
      } else if (!dataUrl) {
        sendResponse({ error: 'Failed to capture screen: No image data returned.' });
      } else {
        sendResponse({ dataUrl });
      }
    };

    if (sender.tab && typeof sender.tab.windowId === 'number') {
      chrome.tabs.captureVisibleTab(sender.tab.windowId, options, captureCallback);
    } else {
      chrome.tabs.captureVisibleTab(options, captureCallback);
    }
    return true; // async
  }

  // Download Image File
  if (message.type === 'DOWNLOAD_IMAGE') {
    chrome.downloads.download(
      {
        url: message.url,
        filename: message.filename || `auzaar-pro-${Date.now()}.png`,
        saveAs: message.saveAs ?? false,
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          sendResponse({ error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ success: true, downloadId });
        }
      }
    );
    return true;
  }

  // Fetch Image Data (bypasses page CORS via extension host_permissions)
  if (message.type === 'FETCH_IMAGE_DATA') {
    fetch(message.url)
      .then((res) => res.blob())
      .then((blob) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          sendResponse({ dataUrl: reader.result as string });
        };
        reader.onerror = () => {
          sendResponse({ error: 'Failed to read blob' });
        };
        reader.readAsDataURL(blob);
      })
      .catch((err) => {
        sendResponse({ error: err.message });
      });
    return true;
  }

  // Open Tab (supports URL Opener tool from content script)
  if (message.type === 'OPEN_TAB') {
    chrome.tabs.create(
      {
        url: message.url,
        active: message.active ?? true,
      },
      (tab) => {
        if (chrome.runtime.lastError) {
          sendResponse({ error: chrome.runtime.lastError.message });
        } else {
          sendResponse({ success: true, tabId: tab?.id });
        }
      }
    );
    return true;
  }

  // Get Cookies for URL (supports Cookie Editor tool)
  if (message.type === 'GET_COOKIES') {
    try {
      chrome.cookies.getAll({ url: message.url }, (cookies) => {
        if (chrome.runtime.lastError) {
          sendResponse({ error: chrome.runtime.lastError.message, cookies: [] });
        } else {
          sendResponse({ cookies: cookies || [] });
        }
      });
    } catch (e: any) {
      sendResponse({ error: e?.message || 'Failed to get cookies', cookies: [] });
    }
    return true;
  }

  // Set / Save Cookie
  if (message.type === 'SET_COOKIE') {
    try {
      chrome.cookies.set(message.details, (cookie) => {
        if (chrome.runtime.lastError || !cookie) {
          sendResponse({ error: chrome.runtime.lastError?.message || 'Failed to save cookie' });
        } else {
          sendResponse({ success: true, cookie });
        }
      });
    } catch (e: any) {
      sendResponse({ error: e?.message || 'Failed to save cookie' });
    }
    return true;
  }

  // Remove Cookie
  if (message.type === 'REMOVE_COOKIE') {
    try {
      chrome.cookies.remove(
        {
          url: message.url,
          name: message.name,
          storeId: message.storeId,
        },
        (details) => {
          if (chrome.runtime.lastError || !details) {
            sendResponse({ error: chrome.runtime.lastError?.message || 'Failed to delete cookie' });
          } else {
            sendResponse({ success: true, details });
          }
        }
      );
    } catch (e: any) {
      sendResponse({ error: e?.message || 'Failed to delete cookie' });
    }
    return true;
  }

  // API Tester CORS-Free Request Handler
  if (message.type === 'EXECUTE_API_REQUEST') {
    const { method, url, headers, body } = message.request;
    const startTime = Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    fetch(url, {
      method,
      headers: headers || {},
      body: method !== 'GET' && method !== 'HEAD' && body ? body : undefined,
      signal: controller.signal,
    })
      .then(async (res) => {
        clearTimeout(timeoutId);
        const timeMs = Date.now() - startTime;
        const resHeaders: [string, string][] = [];
        res.headers.forEach((value, key) => {
          resHeaders.push([key, value]);
        });
        const text = await res.text();
        const contentType = res.headers.get('content-type') || '';
        const isJson =
          contentType.includes('application/json') ||
          (() => {
            try {
              JSON.parse(text);
              return true;
            } catch {
              return false;
            }
          })();
        const sizeBytes = new Blob([text]).size;

        sendResponse({
          success: true,
          response: {
            status: res.status,
            statusText: res.statusText || (res.status === 200 ? 'OK' : ''),
            headers: resHeaders,
            data: text,
            timeMs,
            sizeBytes,
            isJson,
            contentType,
          },
        });
      })
      .catch((err) => {
        clearTimeout(timeoutId);
        sendResponse({
          success: false,
          error: err?.message || 'Network request failed',
        });
      });
    return true;
  }

  // AI Test Connection Handler
  if (message.type === 'AI_TEST_CONNECTION') {
    const { provider, baseUrl, apiKey, model } = message;
    const adapter = getProviderAdapter(provider);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout
    const startTime = Date.now();

    (async () => {
      try {
        const { url, init } = adapter.buildTestRequest(
          { baseUrl, apiKey, model },
          controller.signal
        );

        const res = await fetch(url, init);
        clearTimeout(timeoutId);
        const latencyMs = Date.now() - startTime;

        const bodyText = await res.text().catch(() => '');

        if (!res.ok) {
          const friendlyError = adapter.parseErrorResponse(res.status, res.statusText, bodyText);
          sendResponse({
            ok: false,
            error: friendlyError,
            status: res.status,
          });
          return;
        }

        // Strictly verify that the response actually contains valid model completion output
        const verified = adapter.verifyTestResponse(res.status, bodyText);
        if (!verified.ok) {
          sendResponse({
            ok: false,
            error: verified.error || 'Provider returned unexpected or invalid completion structure.',
            status: res.status,
          });
          return;
        }

        sendResponse({
          ok: true,
          message: `Connected successfully to ${adapter.name} (${latencyMs}ms)`,
          latencyMs,
          model,
        });
      } catch (err: any) {
        clearTimeout(timeoutId);
        const isTimeout = err.name === 'AbortError';
        const msg = isTimeout
          ? 'Connection timed out after 15 seconds. Please check your network or endpoint URL.'
          : `Connection failed: ${err.message || 'Unable to reach provider'}. ${
              provider === 'custom'
                ? 'Verify that your local AI server (e.g. Ollama) is running and reachable.'
                : ''
            }`;
        sendResponse({
          ok: false,
          error: msg,
        });
      }
    })();
    return true; // async
  }

  return false;
});

// AI Assistant streaming bridge via Provider Adapters (avoids page CSP)
chrome.runtime.onConnect.addListener((port) => {
  if (port.name === 'ai-stream') {
    const abortController = new AbortController();

    port.onDisconnect.addListener(() => {
      abortController.abort();
    });

    port.onMessage.addListener(async (msg) => {
      if (msg.type === 'START_CHAT') {
        const { provider, baseUrl, apiKey, model, messages } = msg;
        const adapter = getProviderAdapter(provider);

        try {
          const { url, init } = adapter.buildStreamRequest(
            { baseUrl, apiKey, model, messages },
            abortController.signal
          );

          const res = await fetch(url, init);

          if (!res.ok) {
            const errBody = await res.text().catch(() => '');
            const friendlyError = adapter.parseErrorResponse(res.status, res.statusText, errBody);
            port.postMessage({
              type: 'ERROR',
              error: friendlyError,
            });
            return;
          }

          const reader = res.body?.getReader();
          if (!reader) {
            port.postMessage({ type: 'ERROR', error: 'No response stream available from provider' });
            return;
          }

          const decoder = new TextDecoder('utf-8');
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed || trimmed.startsWith(':')) continue;

              const parsed = adapter.parseStreamLine(trimmed);
              if (!parsed) continue;

              if (parsed.error) {
                port.postMessage({ type: 'ERROR', error: parsed.error });
                return;
              }
              if (parsed.delta) {
                port.postMessage({ type: 'DELTA', delta: parsed.delta });
              }
              if (parsed.done) {
                port.postMessage({ type: 'DONE' });
                return;
              }
            }
          }

          port.postMessage({ type: 'DONE' });
        } catch (err: any) {
          if (err.name !== 'AbortError') {
            const errorMsg = `Streaming failed: ${err?.message || 'Network request failed'}. ${
              provider === 'custom'
                ? 'Please ensure your local model server (e.g. Ollama) is running.'
                : ''
            }`;
            port.postMessage({ type: 'ERROR', error: errorMsg });
          }
        }
      }
    });
  }
});

