import React, { useState, useEffect } from 'react';
import { Sidebar } from '../shell/Sidebar';
import { FloatingPill } from '../shell/FloatingPill';
import { initAutoApply } from '../tools/dark-mode';
import { initAutoApplyImageReplacements } from '../tools/image-replacer';
import { initAutoApplyMoveElements } from '../tools/move-element';
import { StickyNotesOverlay } from '../tools/sticky-notes';
import {
  RedditUserAnalyzerIcon,
  extractUsernameFromUrl,
} from '../tools/reddit-user-analyzer';

export const App: React.FC = () => {
  const [targetRedditUser, setTargetRedditUser] = useState<string | undefined>(undefined);
  const [detectedProfileUser, setDetectedProfileUser] = useState<string | null>(() => {
    return typeof window !== 'undefined' ? extractUsernameFromUrl(window.location.href) : null;
  });

  // Watch for client-side SPA route changes on Reddit
  useEffect(() => {
    let lastUrl = typeof window !== 'undefined' ? window.location.href : '';
    const checkUrl = () => {
      if (typeof window === 'undefined') return;
      const current = window.location.href;
      if (current !== lastUrl) {
        lastUrl = current;
        const user = extractUsernameFromUrl(current);
        setDetectedProfileUser(user);
      }
    };

    const interval = setInterval(checkUrl, 500);
    window.addEventListener('popstate', checkUrl);
    return () => {
      clearInterval(interval);
      window.removeEventListener('popstate', checkUrl);
    };
  }, []);
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    try {
      return (
        sessionStorage.getItem('toolbox_persist_open') === 'true' ||
        sessionStorage.getItem('auzaar_persist_open') === 'true'
      );
    } catch {
      return false;
    }
  });
  const [activeTool, setActiveTool] = useState<string | null>(() => {
    try {
      if (
        sessionStorage.getItem('toolbox_persist_open') === 'true' ||
        sessionStorage.getItem('auzaar_persist_open') === 'true'
      ) {
        return (
          sessionStorage.getItem('toolbox_persist_tool') ||
          sessionStorage.getItem('auzaar_persist_tool') ||
          null
        );
      }
    } catch {}
    return null;
  });
  const [transientHide, setTransientHide] = useState<boolean>(false);

  // Clear one-time reload persistence after reading
  useEffect(() => {
    try {
      sessionStorage.removeItem('toolbox_persist_open');
      sessionStorage.removeItem('toolbox_persist_tool');
      sessionStorage.removeItem('auzaar_persist_open');
      sessionStorage.removeItem('auzaar_persist_tool');
    } catch {}
    initAutoApply();
    initAutoApplyImageReplacements();
    initAutoApplyMoveElements();
  }, []);

  // Toggle helper
  const handleToggle = () => setIsOpen((prev) => !prev);

  // Listen for Chrome runtime messages
  useEffect(() => {
    const messageListener = (message: any, _sender: any, sendResponse: any) => {
      if (message?.type === 'TOGGLE_SHELL') {
        setIsOpen((prev) => {
          if (!prev) setActiveTool(null);
          return !prev;
        });
        sendResponse?.({ status: 'ok', open: !isOpen });
        return true;
      }
      if (message?.type === 'OPEN_TOOL' && message?.toolId) {
        if (message.toolId === 'reddit-user-analyzer') {
          const targetUrl = message?.url || (typeof window !== 'undefined' ? window.location.href : '');
          const detected = extractUsernameFromUrl(targetUrl);
          setTargetRedditUser(detected || undefined);
        }
        setActiveTool(message.toolId);
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'QUICK_SCREENSHOT' || message?.type === 'TRIGGER_CAPTURE_MODE') {
        setActiveTool('screenshot');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'EXTRACT_IMAGES' || message?.type === 'TRIGGER_EXTRACT_IMAGES') {
        setActiveTool('extract-images');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'COLOR_PICKER' || message?.type === 'TRIGGER_COLOR_PICKER') {
        setActiveTool('color-picker');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'WORLD_CLOCK' || message?.type === 'TRIGGER_WORLD_CLOCK') {
        setActiveTool('world-clock');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'QR_CODE' || message?.type === 'TRIGGER_QR_CODE') {
        setActiveTool('qr-code');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'PICTURE_IN_PICTURE' || message?.type === 'TRIGGER_PIP') {
        setActiveTool('picture-in-picture');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'JSON_FORMATTER' || message?.type === 'TRIGGER_JSON_FORMATTER') {
        setActiveTool('json-formatter');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'PAGE_SPEED' || message?.type === 'TRIGGER_PAGE_SPEED') {
        setActiveTool('page-speed');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'WEB_SCRAPE' || message?.type === 'TRIGGER_WEB_SCRAPE') {
        setActiveTool('web-scrape');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'SEO_META' || message?.type === 'TRIGGER_SEO_META') {
        setActiveTool('seo-meta');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'SPEED_TEST' || message?.type === 'TRIGGER_SPEED_TEST') {
        setActiveTool('speed-test');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'SITE_STACK' || message?.type === 'TRIGGER_SITE_STACK') {
        setActiveTool('site-stack');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'EXPORT_ELEMENT' || message?.type === 'TRIGGER_EXPORT_ELEMENT') {
        setActiveTool('export-element');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'COLOR_PALETTE' || message?.type === 'TRIGGER_COLOR_PALETTE') {
        setActiveTool('color-palette');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'LIVE_TEXT_EDITOR' || message?.type === 'TRIGGER_LIVE_TEXT_EDITOR') {
        setActiveTool('live-text-editor');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'CODE_INJECTION' || message?.type === 'TRIGGER_CODE_INJECTION') {
        setActiveTool('code-injection');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'DARK_MODE' || message?.type === 'TRIGGER_DARK_MODE') {
        setActiveTool('dark-mode');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'PATTERN_BACKGROUND' || message?.type === 'TRIGGER_PATTERN_BACKGROUND') {
        setActiveTool('pattern-background');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'FONT_CHANGER' || message?.type === 'TRIGGER_FONT_CHANGER') {
        setActiveTool('font-changer');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'LIST_FONTS' || message?.type === 'TRIGGER_LIST_FONTS') {
        setActiveTool('list-fonts');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'RULER_MEASURE' || message?.type === 'TRIGGER_RULER_MEASURE') {
        setActiveTool('ruler-measure');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'URL_OPENER' || message?.type === 'TRIGGER_URL_OPENER') {
        setActiveTool('url-opener');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'COOKIE_EDITOR' || message?.type === 'TRIGGER_COOKIE_EDITOR') {
        setActiveTool('cookie-editor');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'CSS_INSPECTOR' || message?.type === 'TRIGGER_CSS_INSPECTOR') {
        setActiveTool('css-inspector');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'LAYOUT_TOOLS' || message?.type === 'TRIGGER_LAYOUT_TOOLS') {
        setActiveTool('layout-tools');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'ACCESSIBILITY' || message?.type === 'TRIGGER_ACCESSIBILITY') {
        setActiveTool('accessibility');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'AI_ASSISTANT' || message?.type === 'TRIGGER_AI_ASSISTANT') {
        setActiveTool('ai-assistant');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'IMAGE_REPLACER' || message?.type === 'TRIGGER_IMAGE_REPLACER') {
        setActiveTool('image-replacer');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'MOVE_ELEMENT' || message?.type === 'TRIGGER_MOVE_ELEMENT') {
        setActiveTool('move-element');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'DELETE_ELEMENT' || message?.type === 'TRIGGER_DELETE_ELEMENT') {
        setActiveTool('delete-element');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'PAGE_OUTLINER' || message?.type === 'TRIGGER_PAGE_OUTLINER') {
        setActiveTool('page-outliner');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'READER_MODE' || message?.type === 'TRIGGER_READER_MODE') {
        setActiveTool('reader-mode');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'SAVE_PDF' || message?.type === 'TRIGGER_SAVE_PDF') {
        setActiveTool('save-pdf');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'TABLE_CAPTURE' || message?.type === 'TRIGGER_TABLE_CAPTURE') {
        setActiveTool('table-capture');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'API_TESTER' || message?.type === 'TRIGGER_API_TESTER') {
        setActiveTool('api-tester');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'BROKEN_LINK_CHECKER' || message?.type === 'TRIGGER_BROKEN_LINK_CHECKER') {
        setActiveTool('broken-link-checker');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'WEBPAGE_MARKDOWN' || message?.type === 'TRIGGER_WEBPAGE_MARKDOWN') {
        setActiveTool('webpage-markdown');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'TODO' || message?.type === 'TRIGGER_TODO') {
        setActiveTool('todo');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'STICKY_NOTES' || message?.type === 'TRIGGER_STICKY_NOTES') {
        setActiveTool('sticky-notes');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'TAB_MANAGER' || message?.type === 'TRIGGER_TAB_MANAGER') {
        setActiveTool('tab-manager');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'CLEAR_BROWSING_DATA' || message?.type === 'TRIGGER_CLEAR_BROWSING_DATA') {
        setActiveTool('clear-browsing-data');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'EMAIL_FINDER' || message?.type === 'TRIGGER_EMAIL_FINDER') {
        setActiveTool('email-finder');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'ENCODER_DECODER' || message?.type === 'TRIGGER_ENCODER_DECODER') {
        setActiveTool('encoder-decoder');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'SUBREDDIT_INSIGHTS' || message?.type === 'TRIGGER_SUBREDDIT_INSIGHTS') {
        setActiveTool('subreddit-insights');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      if (message?.type === 'REDDIT_USER_ANALYZER' || message?.type === 'TRIGGER_REDDIT_USER_ANALYZER') {
        const targetUrl = message?.url || (typeof window !== 'undefined' ? window.location.href : '');
        const detected = extractUsernameFromUrl(targetUrl);
        setTargetRedditUser(detected || undefined);
        setActiveTool('reddit-user-analyzer');
        setIsOpen(true);
        sendResponse?.({ status: 'ok', detectedUser: detected });
        return true;
      }
      if (message?.type === 'CROSS_POST_FINDER' || message?.type === 'TRIGGER_CROSS_POST_FINDER') {
        setActiveTool('cross-post-finder');
        setIsOpen(true);
        sendResponse?.({ status: 'ok' });
        return true;
      }
      return false;
    };

    chrome.runtime.onMessage.addListener(messageListener);
    return () => chrome.runtime.onMessage.removeListener(messageListener);
  }, [isOpen]);

  // Global keyboard shortcuts (Cmd+Shift+A for toolbar, Cmd+Shift+S for screenshot, Cmd+Shift+I for extract images, Cmd+Shift+C for color picker, Cmd+Shift+T for world clock, Cmd+Shift+Q for qr code, Cmd+Shift+P for picture in picture, Cmd+Shift+J for json formatter, Cmd+Shift+E for page speed, Cmd+Shift+W for web scrape, Cmd+Shift+M for seo meta)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Support Option+Shift+D (⌥⇧D) / Alt+Shift+D for Dark Mode
      if (e.altKey && e.shiftKey && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('dark-mode');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+J (⌥⇧J) / Alt+Shift+J for Code Injection
      if (e.altKey && e.shiftKey && (e.key === 'j' || e.key === 'J')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('code-injection');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+E (⌥⇧E) / Alt+Shift+E for Live Text Editor
      if (e.altKey && e.shiftKey && (e.key === 'e' || e.key === 'E')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('live-text-editor');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+R (⌥⇧R) / Alt+Shift+R for Image Replacer
      if (e.altKey && e.shiftKey && (e.key === 'r' || e.key === 'R')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('image-replacer');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+M (⌥⇧M) / Alt+Shift+M for Move Element
      if (e.altKey && e.shiftKey && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('move-element');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+X (⌥⇧X) / Alt+Shift+X for Delete Element
      if (e.altKey && e.shiftKey && (e.key === 'x' || e.key === 'X')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('delete-element');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+O (⌥⇧O) / Alt+Shift+O for Page Outliner
      if (e.altKey && e.shiftKey && (e.key === 'o' || e.key === 'O')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('page-outliner');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+B (⌥⇧B) / Alt+Shift+B for Reader Mode
      if (e.altKey && e.shiftKey && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('reader-mode');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+P (⌥⇧P) / Alt+Shift+P for Save as PDF
      if (e.altKey && e.shiftKey && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('save-pdf');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+T (⌥⇧T) / Alt+Shift+T for Table Capture
      if (e.altKey && e.shiftKey && (e.key === 't' || e.key === 'T')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('table-capture');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+A (⌥⇧A) / Alt+Shift+A for API Tester
      if (e.altKey && e.shiftKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('api-tester');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+L (⌥⇧L) / Alt+Shift+L for Broken Link Checker
      if (e.altKey && e.shiftKey && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('broken-link-checker');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+K (⌥⇧K) / Alt+Shift+K for Webpage to Markdown
      if (e.altKey && e.shiftKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('webpage-markdown');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+U (⌥⇧U) / Alt+Shift+U for Todo List
      if (e.altKey && e.shiftKey && (e.key === 'u' || e.key === 'U')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('todo');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+N (⌥⇧N) / Alt+Shift+N for Sticky Notes
      if (e.altKey && e.shiftKey && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('sticky-notes');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+W (⌥⇧W) / Alt+Shift+W for Tab Manager
      if (e.altKey && e.shiftKey && (e.key === 'w' || e.key === 'W')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('tab-manager');
        setIsOpen(true);
        return;
      }

      // Support Option+Shift+C (⌥⇧C) / Alt+Shift+C for Clear Browsing Data
      if (e.altKey && e.shiftKey && (e.key === 'c' || e.key === 'C')) {
        e.preventDefault();
        e.stopPropagation();
        setActiveTool('clear-browsing-data');
        setIsOpen(true);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey) {
        if (e.key === 'a' || e.key === 'A') {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen((prev) => {
            if (!prev) setActiveTool(null);
            return !prev;
          });
        } else if (e.key === 's' || e.key === 'S') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('screenshot');
          setIsOpen(true);
        } else if (e.key === 'i' || e.key === 'I') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('extract-images');
          setIsOpen(true);
        } else if (e.key === 'c' || e.key === 'C') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('color-picker');
          setIsOpen(true);
        } else if (e.key === 't' || e.key === 'T') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('world-clock');
          setIsOpen(true);
        } else if (e.key === 'q' || e.key === 'Q') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('qr-code');
          setIsOpen(true);
        } else if (e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('picture-in-picture');
          setIsOpen(true);
        } else if (e.key === 'j' || e.key === 'J') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('json-formatter');
          setIsOpen(true);
        } else if (e.key === 'e' || e.key === 'E') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('page-speed');
          setIsOpen(true);
        } else if (e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('web-scrape');
          setIsOpen(true);
        } else if (e.key === 'm' || e.key === 'M') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('seo-meta');
          setIsOpen(true);
        } else if (e.key === 'k' || e.key === 'K') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('speed-test');
          setIsOpen(true);
        } else if (e.key === 'y' || e.key === 'Y') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('site-stack');
          setIsOpen(true);
        } else if (e.key === 'x' || e.key === 'X') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('export-element');
          setIsOpen(true);
        } else if (e.key === 'l' || e.key === 'L') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('color-palette');
          setIsOpen(true);
        } else if (e.key === 'z' || e.key === 'Z') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('pattern-background');
          setIsOpen(true);
        } else if (e.key === 'v' || e.key === 'V') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('font-changer');
          setIsOpen(true);
        } else if (e.key === 'f' || e.key === 'F') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('list-fonts');
          setIsOpen(true);
        } else if (e.key === 'u' || e.key === 'U') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('ruler-measure');
          setIsOpen(true);
        } else if (e.key === 'o' || e.key === 'O') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('url-opener');
          setIsOpen(true);
        } else if (e.key === 'b' || e.key === 'B') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('cookie-editor');
          setIsOpen(true);
        } else if (e.key === 'd' || e.key === 'D') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('css-inspector');
          setIsOpen(true);
        } else if (e.key === 'g' || e.key === 'G') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('layout-tools');
          setIsOpen(true);
        } else if (e.key === 'h' || e.key === 'H') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('accessibility');
          setIsOpen(true);
        } else if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          e.stopPropagation();
          setActiveTool('ai-assistant');
          setIsOpen(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, []);

  // Handle transient hiding for screenshots without unmounting the React tree
  const handleSetTransientHide = (hide: boolean) => {
    setTransientHide(hide);
    const host = (document.querySelector('auzaar-pro-root') || document.querySelector('tool-box-root')) as HTMLElement | null;
    if (host) {
      host.style.visibility = hide ? 'hidden' : 'visible';
    }
  };

  return (
    <div
      id="auzaar-pro-app-root"
      style={{
        visibility: transientHide ? 'hidden' : 'visible',
        opacity: transientHide ? 0 : 1,
        pointerEvents: transientHide ? 'none' : 'auto',
      }}
    >
      {/* Persistent On-Page Sticky Notes Overlay - decoupled from tool drawer lifecycle */}
      <StickyNotesOverlay />

      {/* Floating Edge Launcher Pill when drawer is closed */}
      {!isOpen && (
        <FloatingPill
          onOpen={() => {
            setActiveTool(null);
            setIsOpen(true);
          }}
        />
      )}

      {/* Floating Contextual Reddit Profile Pill matching Screenshot 2 */}
      {detectedProfileUser && activeTool !== 'reddit-user-analyzer' && (
        <button
          onClick={() => {
            setTargetRedditUser(detectedProfileUser);
            setActiveTool('reddit-user-analyzer');
            setIsOpen(true);
          }}
          title={`Analyze u/${detectedProfileUser} with Auzaar Pro`}
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 2147483640,
            background: 'linear-gradient(135deg, #ff4500 0%, #ea580c 100%)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            borderRadius: 24,
            padding: '9px 16px',
            color: '#ffffff',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(234, 88, 12, 0.45)',
            fontFamily: "'Inter', -apple-system, sans-serif",
            userSelect: 'none',
            transition: 'transform 0.15s ease, box-shadow 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 12px 28px rgba(234, 88, 12, 0.6)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 8px 24px rgba(234, 88, 12, 0.45)';
          }}
        >
          <RedditUserAnalyzerIcon size={16} stroke="#ffffff" />
          <span>Analyze u/{detectedProfileUser}</span>
        </button>
      )}

      {/* Main Auzaar Pro Sidebar */}
      {isOpen && (
        <Sidebar
          isOpen={isOpen}
          initialToolId={activeTool}
          onClose={() => setIsOpen(false)}
          onSetTransientHide={handleSetTransientHide}
          targetRedditUser={targetRedditUser}
        />
      )}
    </div>
  );
};
