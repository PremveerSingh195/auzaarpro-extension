import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Camera,
  Layers,
  Crop,
  FileCode,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Image as ImageIcon,
  Pipette,
  Clock,
  QrCode,
  PictureInPicture2,
  SquareCode,
} from 'lucide-react';
import { PageSpeedIcon } from '../tools/page-speed/PageSpeedIcon';
import { WebScrapeIcon } from '../tools/web-scrape';
import { SeoMetaIcon } from '../tools/seo-meta';
import { SpeedTestIcon } from '../tools/speed-test';
import { SiteStackIcon } from '../tools/site-stack';
import { ExportElementIcon } from '../tools/export-element';
import { ColorPaletteIcon } from '../tools/color-palette';
import { ListFontsIcon } from '../tools/list-fonts';
import { RulerMeasureIcon } from '../tools/ruler-measure';
import { UrlOpenerIcon } from '../tools/url-opener';
import { CookieEditorIcon } from '../tools/cookie-editor';
import { CssInspectorIcon } from '../tools/css-inspector';
import { LayoutToolsIcon } from '../tools/layout-tools';
import { AccessibilityIcon } from '../tools/accessibility';
import { AiAssistantIcon } from '../tools/ai-assistant';
import { FontChangerIcon } from '../tools/font-changer';
import { PatternBackgroundIcon } from '../tools/pattern-background';
import { DarkModeIcon } from '../tools/dark-mode';
import { CodeInjectionIcon } from '../tools/code-injection';
import { LiveTextEditorIcon } from '../tools/live-text-editor';
import { ImageReplacerIcon } from '../tools/image-replacer';
import { MoveElementIcon } from '../tools/move-element';
import { DeleteElementIcon } from '../tools/delete-element';
import { PageOutlinerIcon } from '../tools/page-outliner';
import { ReaderModeIcon } from '../tools/reader-mode';
import { SavePdfIcon } from '../tools/save-pdf';
import { TableCaptureIcon } from '../tools/table-capture';
import { ApiTesterIcon } from '../tools/api-tester';
import { BrokenLinkIcon } from '../tools/broken-link-checker';
import { WebpageMarkdownIcon } from '../tools/webpage-markdown';
import { TodoIcon } from '../tools/todo';
import { StickyNotesIcon } from '../tools/sticky-notes';

export const Popup: React.FC = () => {
  const [currentTabDomain, setCurrentTabDomain] = useState<string>('');

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.url) {
        try {
          const url = new URL(tabs[0].url);
          setCurrentTabDomain(url.hostname);
        } catch {
          setCurrentTabDomain('Active Tab');
        }
      }
    });
  }, []);

  // Send message to toggle sidebar
  const handleToggleSidebar = () => {
    chrome.runtime.sendMessage({ type: 'TOGGLE_SHELL_ACTIVE_TAB' });
    window.close();
  };

  const handleTriggerQuickCapture = (mode: string) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_CAPTURE_MODE', mode });
      }
    });
    window.close();
  };

  const handleTriggerAiAssistant = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_AI_ASSISTANT' });
      }
    });
    window.close();
  };

  const handleTriggerAccessibility = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_ACCESSIBILITY' });
      }
    });
    window.close();
  };

  const handleTriggerLayoutTools = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_LAYOUT_TOOLS' });
      }
    });
    window.close();
  };

  const handleTriggerCssInspector = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_CSS_INSPECTOR' });
      }
    });
    window.close();
  };

  const handleTriggerCookieEditor = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_COOKIE_EDITOR' });
      }
    });
    window.close();
  };

  const handleTriggerUrlOpener = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_URL_OPENER' });
      }
    });
    window.close();
  };

  const handleTriggerRulerMeasure = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_RULER_MEASURE' });
      }
    });
    window.close();
  };

  const handleTriggerLiveTextEditor = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_LIVE_TEXT_EDITOR' });
      }
    });
    window.close();
  };

  const handleTriggerCodeInjection = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_CODE_INJECTION' });
      }
    });
    window.close();
  };

  const handleTriggerDarkMode = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_DARK_MODE' });
      }
    });
    window.close();
  };

  const handleTriggerPatternBackground = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_PATTERN_BACKGROUND' });
      }
    });
    window.close();
  };

  const handleTriggerFontChanger = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_FONT_CHANGER' });
      }
    });
    window.close();
  };

  const handleTriggerListFonts = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_LIST_FONTS' });
      }
    });
    window.close();
  };

  const handleTriggerColorPalette = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_COLOR_PALETTE' });
      }
    });
    window.close();
  };

  const handleTriggerExportElement = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_EXPORT_ELEMENT' });
      }
    });
    window.close();
  };

  const handleTriggerPageSpeed = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'PAGE_SPEED' });
      }
    });
    window.close();
  };

  const handleTriggerWebScrape = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'WEB_SCRAPE' });
      }
    });
    window.close();
  };

  const handleTriggerSeoMeta = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'SEO_META' });
      }
    });
    window.close();
  };

  const handleTriggerSpeedTest = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'SPEED_TEST' });
      }
    });
    window.close();
  };

  const handleTriggerSiteStack = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'SITE_STACK' });
      }
    });
    window.close();
  };

  const handleTriggerMoveElement = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_MOVE_ELEMENT' });
      }
    });
    window.close();
  };

  const handleTriggerDeleteElement = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_DELETE_ELEMENT' });
      }
    });
    window.close();
  };

  const handleTriggerPageOutliner = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_PAGE_OUTLINER' });
      }
    });
    window.close();
  };

  const handleTriggerReaderMode = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_READER_MODE' });
      }
    });
    window.close();
  };

  const handleTriggerSavePdf = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_SAVE_PDF' });
      }
    });
    window.close();
  };

  const handleTriggerTableCapture = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_TABLE_CAPTURE' });
      }
    });
    window.close();
  };

  const handleTriggerApiTester = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_API_TESTER' });
      }
    });
    window.close();
  };

  const handleTriggerBrokenLinkChecker = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_BROKEN_LINK_CHECKER' });
      }
    });
    window.close();
  };

  const handleTriggerWebpageMarkdown = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_WEBPAGE_MARKDOWN' });
      }
    });
    window.close();
  };

  const handleTriggerTodo = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_TODO' });
      }
    });
    window.close();
  };

  const handleTriggerStickyNotes = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'TRIGGER_STICKY_NOTES' });
      }
    });
    window.close();
  };

  const handleTriggerJsonFormatter = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'JSON_FORMATTER' });
      }
    });
    window.close();
  };

  const handleTriggerPictureInPicture = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'PICTURE_IN_PICTURE' });
      }
    });
    window.close();
  };

  const handleTriggerExtractImages = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'EXTRACT_IMAGES' });
      }
    });
    window.close();
  };

  const handleTriggerImageReplacer = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'IMAGE_REPLACER' });
      }
    });
    window.close();
  };

  const handleTriggerColorPicker = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'COLOR_PICKER' });
      }
    });
    window.close();
  };

  const handleTriggerWorldClock = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'WORLD_CLOCK' });
      }
    });
    window.close();
  };

  const handleTriggerQrCode = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { type: 'QR_CODE' });
      }
    });
    window.close();
  };

  return (
    <div className="popup-container">
      {/* Header */}
      <div className="popup-header">
        <div className="popup-logo-wrap">
          <img className="popup-logo" src="icons/icon48.png" alt="Auzaar Pro" />
          <div className="popup-brand">
            Auzaar Pro
          </div>
        </div>
        <span style={{ fontSize: 11, color: '#64748b' }}>v1.0.0</span>
      </div>

      {/* Main Body */}
      <div className="popup-body">
        {/* Toggle Sidebar Button */}
        <button className="toggle-btn" onClick={handleToggleSidebar}>
          <Layers size={16} /> Open Toolbar on Page
        </button>

        {/* Quick Capture Options */}
        <div>
          <div className="section-label" style={{ marginBottom: 8 }}>
            Quick Actions
          </div>
          <div className="quick-actions-grid">
            <div className="quick-action-card" onClick={handleTriggerAiAssistant}>
              <div className="quick-action-title">
                <AiAssistantIcon size={14} strokeWidth={1.8} />
                <span>AI Assistant</span>
              </div>
              <div className="quick-action-desc">BYOK chat · page context</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerAccessibility}>
              <div className="quick-action-title">
                <AccessibilityIcon size={14} strokeWidth={1.8} />
                <span>Accessibility</span>
              </div>
              <div className="quick-action-desc">Contrast · alt text · ARIA</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerLayoutTools}>
              <div className="quick-action-title">
                <LayoutToolsIcon size={14} strokeWidth={1.8} />
                <span>Layout Tools</span>
              </div>
              <div className="quick-action-desc">Box model · flex/grid · parents</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerCssInspector}>
              <div className="quick-action-title">
                <CssInspectorIcon size={14} strokeWidth={1.8} />
                <span>CSS Inspector</span>
              </div>
              <div className="quick-action-desc">Live styles + computed values</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerCookieEditor}>
              <div className="quick-action-title">
                <CookieEditorIcon size={14} strokeWidth={1.8} />
                <span>Cookie Editor</span>
              </div>
              <div className="quick-action-desc">List, edit, add &amp; export cookies</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerUrlOpener}>
              <div className="quick-action-title">
                <UrlOpenerIcon size={14} strokeWidth={1.8} />
                <span>URL Opener</span>
              </div>
              <div className="quick-action-desc">Bulk-open URLs &amp; adjust mid-run</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerRulerMeasure}>
              <div className="quick-action-title">
                <RulerMeasureIcon size={14} strokeWidth={1.8} />
                <span>Ruler &amp; Measure</span>
              </div>
              <div className="quick-action-desc">Click two points · distance &amp; angle</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerLiveTextEditor}>
              <div className="quick-action-title">
                <LiveTextEditorIcon size={14} strokeWidth={1.8} />
                <span>Live Text Editor</span>
              </div>
              <div className="quick-action-desc">Click to edit · track changes · export HTML</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerCodeInjection}>
              <div className="quick-action-title">
                <CodeInjectionIcon size={14} strokeWidth={1.8} />
                <span>Code Injection</span>
              </div>
              <div className="quick-action-desc">JS · CSS · HTML · per-domain drafts + snippets</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerDarkMode}>
              <div className="quick-action-title">
                <DarkModeIcon size={14} strokeWidth={1.8} />
                <span>Dark Mode</span>
              </div>
              <div className="quick-action-desc">Force dark on any site · per-domain · brightness</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerPatternBackground}>
              <div className="quick-action-title">
                <PatternBackgroundIcon size={14} strokeWidth={1.8} />
                <span>Pattern Background</span>
              </div>
              <div className="quick-action-desc">8 patterns · live preview · presets · copy CSS</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerFontChanger}>
              <div className="quick-action-title">
                <FontChangerIcon size={14} strokeWidth={1.8} />
                <span>Font Changer</span>
              </div>
              <div className="quick-action-desc">Pick element · 50+ Google Fonts · live preview</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerListFonts}>
              <div className="quick-action-title">
                <ListFontsIcon size={14} strokeWidth={1.8} />
                <span>List Fonts</span>
              </div>
              <div className="quick-action-desc">Detect fonts on page &amp; highlight</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerColorPalette}>
              <div className="quick-action-title">
                <ColorPaletteIcon size={14} strokeWidth={1.8} />
                <span>Color Palette</span>
              </div>
              <div className="quick-action-desc">Extract all colors &amp; highlight</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerExportElement}>
              <div className="quick-action-title">
                <ExportElementIcon size={14} strokeWidth={1.8} />
                <span>Export Element</span>
              </div>
              <div className="quick-action-desc">Pick · HTML + CSS → CodePen</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerSiteStack}>
              <div className="quick-action-title">
                <SiteStackIcon size={14} strokeWidth={1.8} />
                <span>Site Stack</span>
              </div>
              <div className="quick-action-desc">Frameworks, CMS &amp; server stack</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerSpeedTest}>
              <div className="quick-action-title">
                <SpeedTestIcon size={14} strokeWidth={1.8} />
                <span>Internet Speed</span>
              </div>
              <div className="quick-action-desc">Download, upload &amp; ping test</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerPageSpeed}>
              <div className="quick-action-title">
                <PageSpeedIcon size={14} strokeWidth={1.8} />
                <span>Page Speed</span>
              </div>
              <div className="quick-action-desc">Audit Web Vitals &amp; assets</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerWebScrape}>
              <div className="quick-action-title">
                <WebScrapeIcon size={14} strokeWidth={1.8} />
                <span>Web Scrape</span>
              </div>
              <div className="quick-action-desc">Auto-detect &amp; scrape data</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerSeoMeta}>
              <div className="quick-action-title">
                <SeoMetaIcon size={14} strokeWidth={1.8} />
                <span>SEO Meta</span>
              </div>
              <div className="quick-action-desc">On-page audit &amp; meta tags</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerJsonFormatter}>
              <div className="quick-action-title">
                <SquareCode size={14} strokeWidth={1.8} />
                <span>JSON Formatter</span>
              </div>
              <div className="quick-action-desc">Format, repair &amp; tree view</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerPictureInPicture}>
              <div className="quick-action-title">
                <PictureInPicture2 size={14} strokeWidth={1.8} />
                <span>Picture-in-Picture</span>
              </div>
              <div className="quick-action-desc">Float video player in PiP</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerQrCode}>
              <div className="quick-action-title">
                <QrCode size={14} strokeWidth={1.8} />
                <span>QR Code</span>
              </div>
              <div className="quick-action-desc">Generate styled QR &amp; scan</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerWorldClock}>
              <div className="quick-action-title">
                <Clock size={14} strokeWidth={1.8} />
                <span>World Clock</span>
              </div>
              <div className="quick-action-desc">Track time across global cities</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerColorPicker}>
              <div className="quick-action-title">
                <Pipette size={14} strokeWidth={1.8} />
                <span>Color Picker</span>
              </div>
              <div className="quick-action-desc">Sample pixels &amp; copy HEX/RGB</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerExtractImages}>
              <div className="quick-action-title">
                <ImageIcon size={14} strokeWidth={1.8} />
                <span>Extract Images</span>
              </div>
              <div className="quick-action-desc">Find &amp; download page assets</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerImageReplacer}>
              <div className="quick-action-title">
                <ImageReplacerIcon size={14} stroke="#c084fc" />
                <span>Image Replacer</span>
              </div>
              <div className="quick-action-desc">Drop file or URL · persists</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerMoveElement}>
              <div className="quick-action-title">
                <MoveElementIcon size={14} stroke="#f59e0b" />
                <span>Move Element</span>
              </div>
              <div className="quick-action-desc">Drag to reposition · nudge · persists per-site</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerDeleteElement}>
              <div className="quick-action-title">
                <DeleteElementIcon size={14} stroke="#ef4444" />
                <span>Delete Element</span>
              </div>
              <div className="quick-action-desc">Click to remove · undo per item · restore all</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerPageOutliner}>
              <div className="quick-action-title">
                <PageOutlinerIcon size={14} stroke="#10b981" />
                <span>Page Outliner</span>
              </div>
              <div className="quick-action-desc">Outline elements · color · opacity · width</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerReaderMode}>
              <div className="quick-action-title">
                <ReaderModeIcon size={14} stroke="#eab308" />
                <span>Reader Mode</span>
              </div>
              <div className="quick-action-desc">Theme · font · width · print · clean reading</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerSavePdf}>
              <div className="quick-action-title">
                <SavePdfIcon size={14} stroke="#f97316" />
                <span>Save as PDF</span>
              </div>
              <div className="quick-action-desc">Live preview · A4/Letter · margins · download</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerTableCapture}>
              <div className="quick-action-title">
                <TableCaptureIcon size={14} color="#84cc16" />
                <span>Table Capture</span>
              </div>
              <div className="quick-action-desc">Every &lt;table&gt; · CSV · TSV · JSON · Markdown</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerApiTester}>
              <div className="quick-action-title">
                <ApiTesterIcon size={14} stroke="#fb7185" />
                <span>API Tester</span>
              </div>
              <div className="quick-action-desc">Any origin · history · CORS-free</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerBrokenLinkChecker}>
              <div className="quick-action-title">
                <BrokenLinkIcon size={14} stroke="#fb7185" />
                <span>Broken Link Checker</span>
              </div>
              <div className="quick-action-desc">Parallel HEAD checks · live progress · CSV export</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerWebpageMarkdown}>
              <div className="quick-action-title">
                <WebpageMarkdownIcon size={14} stroke="#38bdf8" />
                <span>Webpage → Markdown</span>
              </div>
              <div className="quick-action-desc">Page · main · picked · GitHub-flavored MD</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerTodo}>
              <div className="quick-action-title">
                <TodoIcon size={14} stroke="#22c55e" />
                <span>Todo</span>
              </div>
              <div className="quick-action-desc">Per-site task list · open / done filter</div>
            </div>

            <div className="quick-action-card" onClick={handleTriggerStickyNotes}>
              <div className="quick-action-title">
                <StickyNotesIcon size={14} stroke="#facc15" />
                <span>Sticky Notes</span>
              </div>
              <div className="quick-action-desc">Drop notes anywhere · drag · 6 colors · per-site persist</div>
            </div>

            <div className="quick-action-card" onClick={handleToggleSidebar}>
              <div className="quick-action-title">
                <Camera size={14} strokeWidth={1.8} />
                <span>Screenshot</span>
              </div>
              <div className="quick-action-desc">Capture what's on screen</div>
            </div>

            <div className="quick-action-card" onClick={handleToggleSidebar}>
              <div className="quick-action-title">
                <Crop size={14} strokeWidth={1.8} />
                <span>Select area</span>
              </div>
              <div className="quick-action-desc">Drag a rectangle to crop</div>
            </div>

            <div className="quick-action-card" onClick={handleToggleSidebar}>
              <div className="quick-action-title">
                <FileCode size={14} strokeWidth={1.8} />
                <span>Full page</span>
              </div>
              <div className="quick-action-desc">Scroll &amp; stitch entire page</div>
            </div>
          </div>
        </div>

        {/* Tools Summary */}
        <div style={{ background: 'rgba(255, 255, 255, 0.03)', borderRadius: 8, padding: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8' }}>
            <span>Tools Active</span>
            <span style={{ color: '#818cf8', fontWeight: 600 }}>Core Suite Ready</span>
          </div>
          <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
            Cookie Editor, URL Opener, Ruler &amp; Measure, List Fonts, Color Palette, Export Element, Site Stack, Speed Test, Page Speed, Web Scrape, SEO Meta, JSON Formatter, PiP, QR Code &amp; Screenshot Studio are active.
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="popup-footer">
        <div>{currentTabDomain || 'Browser Tab'}</div>
        <div>⌘+Shift+A</div>
      </div>
    </div>
  );
};

const root = document.getElementById('popup-root');
if (root) {
  createRoot(root).render(<Popup />);
}
