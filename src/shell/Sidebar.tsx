import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChevronRight,
  Smartphone,
  Search,
  Camera,
  Settings,
  X,
  Image as ImageIcon,
  Pipette,
  Clock,
  QrCode,
  PictureInPicture2,
  SquareCode,
} from 'lucide-react';
import { ScreenshotTool } from '../tools/screenshot/ScreenshotTool';
import { ResponsiveViewer } from '../tools/responsive/ResponsiveViewer';
import { ExtractImagesTool } from '../tools/extract-images/ExtractImagesTool';
import { ColorPickerTool } from '../tools/color-picker/ColorPickerTool';
import { WorldClockTool } from '../tools/world-clock';
import { QrCodeTool } from '../tools/qr-code';
import { PictureInPictureTool } from '../tools/picture-in-picture';
import { JsonFormatterTool } from '../tools/json-formatter';
import { PageSpeedTool, PageSpeedIcon } from '../tools/page-speed';
import { WebScrapeTool, WebScrapeIcon } from '../tools/web-scrape';
import { SeoMetaTool, SeoMetaIcon } from '../tools/seo-meta';
import { SpeedTestTool, SpeedTestIcon } from '../tools/speed-test';
import { SiteStackTool, SiteStackIcon } from '../tools/site-stack';
import {
  ExportElementTool,
  ExportHighlightOverlay,
  ExportElementIcon,
  ExtractedElementData,
} from '../tools/export-element';
import { ColorPaletteTool, ColorPaletteIcon } from '../tools/color-palette';
import { ListFontsTool, ListFontsIcon } from '../tools/list-fonts';
import { RulerMeasureTool, RulerMeasureIcon } from '../tools/ruler-measure';
import { UrlOpenerTool, UrlOpenerIcon } from '../tools/url-opener';
import { CookieEditorTool, CookieEditorIcon } from '../tools/cookie-editor';
import { CssInspectorTool, CssInspectorIcon } from '../tools/css-inspector';
import { LayoutToolsTool, LayoutToolsIcon } from '../tools/layout-tools';
import { AccessibilityTool, AccessibilityIcon } from '../tools/accessibility';
import { AiAssistantTool, AiAssistantIcon } from '../tools/ai-assistant';
import { FontChangerTool, FontChangerIcon } from '../tools/font-changer';
import { PatternBackgroundTool, PatternBackgroundIcon } from '../tools/pattern-background';
import { DarkModeTool, DarkModeIcon } from '../tools/dark-mode';
import { CodeInjectionTool, CodeInjectionIcon } from '../tools/code-injection';
import { LiveTextEditorTool, LiveTextEditorIcon } from '../tools/live-text-editor';
import { ImageReplacerTool, ImageReplacerIcon } from '../tools/image-replacer';
import { MoveElementTool, MoveElementIcon } from '../tools/move-element';
import { DeleteElementTool, DeleteElementIcon } from '../tools/delete-element';
import { PageOutlinerTool, PageOutlinerIcon } from '../tools/page-outliner';
import { ReaderModeTool, ReaderModeIcon } from '../tools/reader-mode';
import { SavePdfTool, SavePdfIcon } from '../tools/save-pdf';
import { TableCaptureTool, TableCaptureIcon } from '../tools/table-capture';
import { ApiTesterTool, ApiTesterIcon } from '../tools/api-tester';
import { BrokenLinkCheckerTool, BrokenLinkIcon } from '../tools/broken-link-checker';
import { WebpageMarkdownTool, WebpageMarkdownIcon } from '../tools/webpage-markdown';
import { TodoTool, TodoIcon } from '../tools/todo';
import { StickyNotesTool, StickyNotesIcon } from '../tools/sticky-notes';
import { SettingsPanel } from './SettingsPanel';

interface SidebarProps {
  isOpen: boolean;
  initialToolId?: string | null;
  onClose: () => void;
  onSetTransientHide: (hide: boolean) => void;
}

interface ToolDef {
  id: string;
  name: string;
  icon: React.ElementType;
  section: 'pinned' | 'inspect';
}

// Working features: Page Speed, Web Scrape, JSON Formatter, Picture-in-Picture, QR Code, World Clock, Color Picker, Extract Images, Responsive Viewer, Screenshot, and Settings
const SIDEBAR_TOOLS: ToolDef[] = [
  // PINNED TOOLS
  { id: 'ai-assistant', name: 'AI Assistant', icon: AiAssistantIcon, section: 'pinned' },
  { id: 'accessibility', name: 'Accessibility', icon: AccessibilityIcon, section: 'pinned' },
  { id: 'layout-tools', name: 'Layout Tools', icon: LayoutToolsIcon, section: 'pinned' },
  { id: 'css-inspector', name: 'CSS Inspector', icon: CssInspectorIcon, section: 'pinned' },
  { id: 'cookie-editor', name: 'Cookie Editor', icon: CookieEditorIcon, section: 'pinned' },
  { id: 'url-opener', name: 'URL Opener', icon: UrlOpenerIcon, section: 'pinned' },
  { id: 'ruler-measure', name: 'Ruler & Measure', icon: RulerMeasureIcon, section: 'pinned' },
  { id: 'live-text-editor', name: 'Live Text Editor', icon: LiveTextEditorIcon, section: 'pinned' },
  { id: 'code-injection', name: 'Code Injection', icon: CodeInjectionIcon, section: 'pinned' },
  { id: 'dark-mode', name: 'Dark Mode', icon: DarkModeIcon, section: 'pinned' },
  { id: 'pattern-background', name: 'Pattern Background', icon: PatternBackgroundIcon, section: 'pinned' },
  { id: 'font-changer', name: 'Font Changer', icon: FontChangerIcon, section: 'pinned' },
  { id: 'list-fonts', name: 'List Fonts', icon: ListFontsIcon, section: 'pinned' },
  { id: 'color-palette', name: 'Color Palette', icon: ColorPaletteIcon, section: 'pinned' },
  { id: 'export-element', name: 'Export Element', icon: ExportElementIcon, section: 'pinned' },
  { id: 'site-stack', name: 'Site Stack', icon: SiteStackIcon, section: 'pinned' },
  { id: 'speed-test', name: 'Speed Test', icon: SpeedTestIcon, section: 'pinned' },
  { id: 'page-speed', name: 'Page Speed', icon: PageSpeedIcon, section: 'pinned' },
  { id: 'web-scrape', name: 'Web Scrape', icon: WebScrapeIcon, section: 'pinned' },
  { id: 'seo-meta', name: 'SEO Meta', icon: SeoMetaIcon, section: 'pinned' },
  { id: 'json-formatter', name: 'JSON Formatter', icon: SquareCode, section: 'pinned' },
  { id: 'picture-in-picture', name: 'Picture-in-Picture', icon: PictureInPicture2, section: 'pinned' },
  { id: 'qr-code', name: 'QR Code', icon: QrCode, section: 'pinned' },
  { id: 'world-clock', name: 'World Clock', icon: Clock, section: 'pinned' },
  { id: 'color-picker', name: 'Color Picker', icon: Pipette, section: 'pinned' },
  { id: 'extract-images', name: 'Extract Images', icon: ImageIcon, section: 'pinned' },
  { id: 'image-replacer', name: 'Image Replacer', icon: ImageReplacerIcon, section: 'pinned' },
  { id: 'move-element', name: 'Move Element', icon: MoveElementIcon, section: 'pinned' },
  { id: 'delete-element', name: 'Delete Element', icon: DeleteElementIcon, section: 'pinned' },
  { id: 'page-outliner', name: 'Page Outliner', icon: PageOutlinerIcon, section: 'pinned' },
  { id: 'reader-mode', name: 'Reader Mode', icon: ReaderModeIcon, section: 'pinned' },
  { id: 'save-pdf', name: 'Save as PDF', icon: SavePdfIcon, section: 'pinned' },
  { id: 'table-capture', name: 'Table Capture', icon: TableCaptureIcon, section: 'pinned' },
  { id: 'api-tester', name: 'API Tester', icon: ApiTesterIcon, section: 'pinned' },
  { id: 'broken-link-checker', name: 'Broken Link Checker', icon: BrokenLinkIcon, section: 'pinned' },
  { id: 'webpage-markdown', name: 'Webpage → Markdown', icon: WebpageMarkdownIcon, section: 'pinned' },
  { id: 'todo', name: 'Todo', icon: TodoIcon, section: 'pinned' },
  { id: 'sticky-notes', name: 'Sticky Notes', icon: StickyNotesIcon, section: 'pinned' },
  { id: 'responsive-viewer', name: 'Responsive Viewer', icon: Smartphone, section: 'pinned' },
  { id: 'screenshot', name: 'Screenshot', icon: Camera, section: 'pinned' },

  // SETTINGS
  { id: 'settings', name: 'Settings', icon: Settings, section: 'inspect' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  initialToolId = null,
  onClose,
  onSetTransientHide,
}) => {
  // When activeToolId is non-null (e.g. 'screenshot' or 'settings'), dock is compact (52px) and tool panel is open.
  // When activeToolId is null, sidebar extends to 214px with search and tool list.
  const [activeToolId, setActiveToolId] = useState<string | null>(initialToolId);
  const [lastUsedToolId, setLastUsedToolId] = useState<string | null>(null);
  const [isPinned, setIsPinned] = useState<boolean>(() => {
    try {
      const persisted = sessionStorage.getItem('toolbox_persist_pinned') || sessionStorage.getItem('auzaar_persist_pinned');
      if (persisted !== null) {
        sessionStorage.removeItem('toolbox_persist_pinned');
        sessionStorage.removeItem('auzaar_persist_pinned');
        return persisted === 'true';
      }
    } catch {}
    return false;
  });
  const [isOverlayActive, setIsOverlayActive] = useState<boolean>(false);
  const [hoveredToolId, setHoveredToolId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const selectedItemRef = useRef<HTMLButtonElement | null>(null);
  const [isJsonFullScreen, setIsJsonFullScreen] = useState<boolean>(false);
  const [isExportPicking, setIsExportPicking] = useState<boolean>(false);
  const [lastExportedData, setLastExportedData] = useState<ExtractedElementData | null>(null);

  // Floating draggable popup state
  const [panelPosition, setPanelPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDraggingPanel, setIsDraggingPanel] = useState<boolean>(false);
  const isDraggingPanelRef = useRef<boolean>(false);
  const dragStartOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const toolPanelRef = useRef<HTMLDivElement | null>(null);

  // Reset dragged position when activeToolId closes
  useEffect(() => {
    if (activeToolId === null) {
      setPanelPosition(null);
    }
  }, [activeToolId]);

  // Keep panel within visible viewport bounds when window resizes
  useEffect(() => {
    const handleResize = () => {
      if (!panelPosition || !toolPanelRef.current) return;
      const rect = toolPanelRef.current.getBoundingClientRect();
      const minMargin = 8;
      const maxX = Math.max(minMargin, window.innerWidth - rect.width - minMargin);
      const maxY = Math.max(minMargin, window.innerHeight - 200 - minMargin);

      const clampedX = Math.round(Math.min(maxX, Math.max(minMargin, panelPosition.x)));
      const clampedY = Math.round(Math.min(maxY, Math.max(minMargin, panelPosition.y)));

      if (clampedX !== panelPosition.x || clampedY !== panelPosition.y) {
        setPanelPosition({ x: clampedX, y: clampedY });
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [panelPosition]);

  // Mouse handler for dragging popup by its header
  const handlePanelMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if (activeToolId === 'json-formatter' && isJsonFullScreen) return;

    const target = e.target as HTMLElement | null;
    if (!target) return;

    // Prevent dragging when user interacts with buttons, inputs, selects, links, or other interactive elements
    if (
      target.closest(
        'button, input, textarea, select, a, option, [role="button"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="tab"], [contenteditable="true"]'
      )
    ) {
      return;
    }

    const panelEl = toolPanelRef.current;
    if (!panelEl) return;

    // Identify if the click originated on the popup header
    const panelRect = panelEl.getBoundingClientRect();
    const isExplicitHeader = !!target.closest(
      '[data-popup-header="true"], [data-drag-handle="true"], [data-tool-header="true"], .auzaar-tool-header, .tool-header'
    );
    const isInHeaderZone = (e.clientY - panelRect.top) <= 54;

    if (!isExplicitHeader && !isInHeaderZone) {
      return;
    }

    e.preventDefault();
    isDraggingPanelRef.current = true;
    setIsDraggingPanel(true);

    dragStartOffsetRef.current = {
      x: e.clientX - panelRect.left,
      y: e.clientY - panelRect.top,
    };

    document.body.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';

    let currentClampedX = panelRect.left;
    let currentClampedY = panelRect.top;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDraggingPanelRef.current || !toolPanelRef.current) return;

      const panel = toolPanelRef.current;
      const rect = panel.getBoundingClientRect();
      const panelWidth = rect.width || 390;

      const minMargin = 8;
      const minVisibleHeight = 200;
      const maxX = Math.max(minMargin, window.innerWidth - panelWidth - minMargin);
      const maxY = Math.max(minMargin, window.innerHeight - minVisibleHeight - minMargin);

      const rawX = moveEvent.clientX - dragStartOffsetRef.current.x;
      const rawY = moveEvent.clientY - dragStartOffsetRef.current.y;

      currentClampedX = Math.round(Math.min(maxX, Math.max(minMargin, rawX)));
      currentClampedY = Math.round(Math.min(maxY, Math.max(minMargin, rawY)));

      panel.style.left = `${currentClampedX}px`;
      panel.style.top = `${currentClampedY}px`;
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';

      const availableHeight = window.innerHeight - currentClampedY - 12;
      const clampedHeight = Math.max(260, Math.min(760, availableHeight));
      panel.style.height = `${clampedHeight}px`;
      panel.style.maxHeight = `${clampedHeight}px`;
    };

    const handleMouseUp = () => {
      isDraggingPanelRef.current = false;
      setIsDraggingPanel(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);

      setPanelPosition({ x: currentClampedX, y: currentClampedY });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: false });
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handlePanelDoubleClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (target.closest('button, input, textarea, select, a, [role="button"]')) return;

    const panelEl = toolPanelRef.current;
    if (!panelEl) return;
    const panelRect = panelEl.getBoundingClientRect();
    const isExplicitHeader = !!target.closest(
      '[data-popup-header="true"], [data-drag-handle="true"], [data-tool-header="true"], .auzaar-tool-header, .tool-header'
    );
    const isInHeaderZone = (e.clientY - panelRect.top) <= 54;

    if (isExplicitHeader || isInHeaderZone) {
      setPanelPosition(null);
      panelEl.style.left = '';
      panelEl.style.top = '';
      panelEl.style.right = '';
      panelEl.style.bottom = '';
      panelEl.style.height = '';
      panelEl.style.maxHeight = '';
    }
  };

  // Load last used tool from storage on mount
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.get(['toolbox_last_used_tool', 'auzaar_last_used_tool'], (res) => {
        const lastTool = res?.toolbox_last_used_tool || res?.auzaar_last_used_tool;
        if (typeof lastTool === 'string') {
          setLastUsedToolId(lastTool);
        }
      });
    }
  }, []);

  useEffect(() => {
    if (initialToolId !== undefined) {
      setActiveToolId(initialToolId);
      if (initialToolId && initialToolId !== 'settings') {
        setLastUsedToolId(initialToolId);
        if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
          chrome.storage.local.set({ toolbox_last_used_tool: initialToolId, auzaar_last_used_tool: initialToolId }).catch(() => {});
        }
        if (initialToolId === 'export-element') {
          setIsExportPicking(true);
        }
      }
    }
  }, [initialToolId]);

  // Live search filtering across available tools
  const query = searchQuery.trim().toLowerCase();
  const filteredTools = useMemo(() => {
    if (!query) return SIDEBAR_TOOLS;
    return SIDEBAR_TOOLS.filter((t) => t.name.toLowerCase().includes(query));
  }, [query]);

  // Reset or initialize selectedIndex when query changes
  useEffect(() => {
    if (query && filteredTools.length > 0) {
      setSelectedIndex(0);
    } else {
      setSelectedIndex(-1);
    }
  }, [query, filteredTools.length]);

  // Scroll selected item into view when navigating via keyboard
  useEffect(() => {
    if (selectedItemRef.current) {
      selectedItemRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

  if (!isOpen) return null;

  const isExtended = activeToolId === null;

  const handleToolClick = (toolId: string | null) => {
    setActiveToolId(toolId);
    if (toolId && toolId !== 'settings') {
      setLastUsedToolId(toolId);
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ toolbox_last_used_tool: toolId, auzaar_last_used_tool: toolId }).catch(() => {});
      }
      if (toolId === 'export-element') {
        setIsExportPicking(true);
      }
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (searchQuery) {
        setSearchQuery('');
        setSelectedIndex(-1);
      } else if (selectedIndex >= 0) {
        setSelectedIndex(-1);
      } else {
        onClose();
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredTools.length === 0) return;
      setSelectedIndex((prev) => {
        if (prev === -1) return 0;
        return (prev + 1) % filteredTools.length;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredTools.length === 0) return;
      setSelectedIndex((prev) => {
        if (prev <= 0) return filteredTools.length - 1;
        return prev - 1;
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredTools.length === 0) return;
      if (selectedIndex >= 0 && selectedIndex < filteredTools.length) {
        handleToolClick(filteredTools[selectedIndex].id);
      } else if (query && filteredTools.length > 0) {
        handleToolClick(filteredTools[0].id);
      }
    }
  };

  const isHiddenForPicker = isOverlayActive || isExportPicking;

  return (
    <>
      {/* 1. Main Sidebar (Transitions between Compact 52px and Extended 214px) */}
      <aside
        style={{
          position: 'fixed',
          top: 12,
          right: 12,
          width: isExtended ? 214 : 52,
          height: 'calc(100vh - 24px)',
          maxHeight: 'calc(100vh - 24px)',
          zIndex: 2147483645,
          background: '#121316',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 16,
          boxShadow: '0 20px 48px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          padding: isExtended ? '10px 8px' : '10px 6px',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          color: '#f8fafc',
          userSelect: 'none',
          boxSizing: 'border-box',
          transition: 'width 0.22s cubic-bezier(0.16, 1, 0.3, 1), padding 0.2s ease',
          overflow: 'hidden',
          animation: 'auzaar-slide-in 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          ...(isHiddenForPicker ? { opacity: 0, pointerEvents: 'none' as const, visibility: 'hidden' as const } : {}),
        }}
      >
        {isExtended ? (
          /* ================= EXTENDED SIDEBAR MODE ================= */
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              minHeight: 0,
              gap: 6,
              minWidth: 198,
              overflow: 'hidden',
            }}
          >
            {/* Header: Logo, Brand Name, Collapse Chevron */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '2px 4px 6px 4px',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* Auzaar Pro Brand Icon */}
                <img
                  src={chrome.runtime.getURL('icons/icon48.png')}
                  alt="Auzaar Pro"
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    objectFit: 'contain',
                  }}
                />
                <span
                  style={{
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: 14,
                    letterSpacing: '-0.02em',
                  }}
                >
                  Auzaar Pro
                </span>
              </div>

              {/* Collapse Chevron Right Button */}
              <button
                onClick={onClose}
                title="Collapse sidebar · ⌘+Shift+A"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: 4,
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.15s ease, color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                  e.currentTarget.style.color = '#ffffff';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = '#94a3b8';
                }}
              >
                <ChevronRight size={16} strokeWidth={1.9} />
              </button>
            </div>

            {/* Search Input Feature */}
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.07)',
                borderRadius: 8,
                height: 30,
                padding: '0 8px',
                gap: 6,
                marginBottom: 2,
                flexShrink: 0,
              }}
            >
              <Search size={13} color="#64748b" style={{ flexShrink: 0 }} />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search tools..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={filteredTools.length > 0}
                aria-controls="auzaar-pro-search-list"
                aria-activedescendant={
                  selectedIndex >= 0 && filteredTools[selectedIndex]
                    ? `tool-option-${filteredTools[selectedIndex].id}`
                    : undefined
                }
                aria-label="Search tools"
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#f8fafc',
                  fontSize: 12,
                  width: '100%',
                  fontFamily: 'inherit',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedIndex(-1);
                    searchInputRef.current?.focus();
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 0,
                    display: 'flex',
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Independently Scrollable Features List */}
            <div
              id="auzaar-pro-search-list"
              role="listbox"
              aria-label="Tool suggestions"
              className="auzaar-custom-scrollbar"
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                overflowX: 'hidden',
                overscrollBehavior: 'contain',
                scrollbarWidth: 'thin',
                scrollbarColor: 'rgba(255, 255, 255, 0.15) transparent',
                display: 'flex',
                flexDirection: 'column',
                gap: 1,
                paddingRight: 4,
              }}
            >
              {/* PINNED SECTION (All Available Tools) */}
              {filteredTools.some((t) => t.section === 'pinned') && (
                <>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: '#64748b',
                      letterSpacing: '0.06em',
                      padding: '6px 8px 3px 8px',
                      flexShrink: 0,
                    }}
                  >
                    PINNED
                  </div>

                  {filteredTools
                    .filter((t) => t.section === 'pinned')
                    .map((tool) => {
                      const IconComp = tool.icon;
                      const isHovered = hoveredToolId === tool.id;
                      const isLastUsed = lastUsedToolId === tool.id;
                      const isActive = activeToolId === tool.id;
                      const filteredIndex = filteredTools.findIndex((t) => t.id === tool.id);
                      const isSelected = selectedIndex === filteredIndex;

                      return (
                        <button
                          key={tool.id}
                          id={`tool-option-${tool.id}`}
                          role="option"
                          aria-selected={isSelected}
                          ref={isSelected ? selectedItemRef : null}
                          title={isLastUsed ? `${tool.name} · last used` : tool.name}
                          onClick={() => handleToolClick(tool.id)}
                          onMouseEnter={() => {
                            setHoveredToolId(tool.id);
                            setSelectedIndex(filteredIndex);
                          }}
                          onMouseLeave={() => setHoveredToolId(null)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            width: '100%',
                            height: 32,
                            padding: '0 8px',
                            borderRadius: 8,
                            border: isSelected
                              ? '1px solid rgba(129, 140, 248, 0.45)'
                              : '1px solid transparent',
                            background: isActive
                              ? 'rgba(99, 102, 241, 0.22)'
                              : isSelected
                              ? 'rgba(99, 102, 241, 0.16)'
                              : isHovered
                              ? 'rgba(255, 255, 255, 0.06)'
                              : 'transparent',
                            color: isActive || isSelected ? '#ffffff' : isHovered ? '#ffffff' : '#cbd5e1',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background 0.12s ease, color 0.12s ease, border-color 0.12s ease',
                            flexShrink: 0,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                            <IconComp
                              size={15}
                              strokeWidth={1.8}
                              color={isActive || isSelected ? '#818cf8' : isHovered ? '#ffffff' : '#94a3b8'}
                              style={{
                                flexShrink: 0,
                                color: isActive || isSelected ? '#818cf8' : isHovered ? '#ffffff' : '#94a3b8',
                                transition: 'color 0.12s ease',
                              }}
                            />
                            <span
                              style={{
                                fontSize: 12.5,
                                fontWeight: isSelected || isActive ? 600 : 500,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {tool.name}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                            {isSelected && (
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 600,
                                  color: 'rgba(129, 140, 248, 0.9)',
                                  fontFamily: 'monospace',
                                  padding: '1px 5px',
                                  borderRadius: 4,
                                  background: 'rgba(99, 102, 241, 0.18)',
                                  border: '1px solid rgba(129, 140, 248, 0.3)',
                                }}
                              >
                                ↵
                              </span>
                            )}
                            {isLastUsed && !isSelected && (
                              <span
                                style={{
                                  width: 5.5,
                                  height: 5.5,
                                  borderRadius: '50%',
                                  background: '#ffffff',
                                  flexShrink: 0,
                                  marginRight: 4,
                                }}
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                </>
              )}

              {/* No matching tools found */}
              {filteredTools.length === 0 && (
                <div
                  style={{
                    padding: '24px 12px',
                    textAlign: 'center',
                    color: '#64748b',
                    fontSize: 12,
                  }}
                >
                  No tools found for "{searchQuery}"
                </div>
              )}
            </div>

            {/* Fixed Bottom Section: Settings */}
            {filteredTools.some((t) => t.section === 'inspect') && (
              <div
                style={{
                  flexShrink: 0,
                  marginTop: 'auto',
                  paddingTop: 6,
                  borderTop: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: '#64748b',
                    letterSpacing: '0.06em',
                    padding: '2px 8px 4px 8px',
                  }}
                >
                  SETTINGS
                </div>

                {filteredTools
                  .filter((t) => t.section === 'inspect')
                  .map((tool) => {
                    const IconComp = tool.icon;
                    const isHovered = hoveredToolId === tool.id;
                    const isActive = activeToolId === tool.id;
                    const filteredIndex = filteredTools.findIndex((t) => t.id === tool.id);
                    const isSelected = selectedIndex === filteredIndex;

                    return (
                      <button
                        key={tool.id}
                        id={`tool-option-${tool.id}`}
                        role="option"
                        aria-selected={isSelected}
                        ref={isSelected ? selectedItemRef : null}
                        onClick={() => handleToolClick(tool.id)}
                        onMouseEnter={() => {
                          setHoveredToolId(tool.id);
                          setSelectedIndex(filteredIndex);
                        }}
                        onMouseLeave={() => setHoveredToolId(null)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          width: '100%',
                          height: 32,
                          padding: '0 8px',
                          borderRadius: 8,
                          border: isSelected
                            ? '1px solid rgba(129, 140, 248, 0.45)'
                            : '1px solid transparent',
                          background: isActive
                            ? 'rgba(99, 102, 241, 0.22)'
                            : isSelected
                            ? 'rgba(99, 102, 241, 0.16)'
                            : isHovered
                            ? 'rgba(255, 255, 255, 0.06)'
                            : 'transparent',
                          color: isActive || isSelected ? '#ffffff' : isHovered ? '#ffffff' : '#cbd5e1',
                          cursor: 'pointer',
                          textAlign: 'left',
                          transition: 'background 0.12s ease, color 0.12s ease, border-color 0.12s ease',
                          flexShrink: 0,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <IconComp
                            size={15}
                            strokeWidth={1.8}
                            color={isActive || isSelected ? '#818cf8' : isHovered ? '#ffffff' : '#94a3b8'}
                            style={{
                              flexShrink: 0,
                              color: isActive || isSelected ? '#818cf8' : isHovered ? '#ffffff' : '#94a3b8',
                              transition: 'color 0.12s ease',
                            }}
                          />
                          <span
                            style={{
                              fontSize: 12.5,
                              fontWeight: isSelected || isActive ? 600 : 500,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {tool.name}
                          </span>
                        </div>
                        {isSelected && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 600,
                              color: 'rgba(129, 140, 248, 0.9)',
                              fontFamily: 'monospace',
                              padding: '1px 5px',
                              borderRadius: 4,
                              background: 'rgba(99, 102, 241, 0.18)',
                              border: '1px solid rgba(129, 140, 248, 0.3)',
                              flexShrink: 0,
                            }}
                          >
                            ↵
                          </span>
                        )}
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        ) : (
          /* ================= COMPACT DOCK MODE ================= */
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              height: '100%',
              minHeight: 0,
              width: '100%',
              overflow: 'hidden',
            }}
          >
            {/* Top Section */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                width: '100%',
                flexShrink: 0,
              }}
            >
              {/* Collapse Button (Chevron Right) */}
              <button
                onClick={onClose}
                title="Collapse toolbar · ⌘+Shift+A"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: hoveredToolId === 'collapse' ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                  border: 'none',
                  color: hoveredToolId === 'collapse' ? '#ffffff' : '#94a3b8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={() => setHoveredToolId('collapse')}
                onMouseLeave={() => setHoveredToolId(null)}
              >
                <ChevronRight size={17} strokeWidth={1.9} />
              </button>

              {/* Divider */}
              <div
                style={{
                  width: 24,
                  height: 1,
                  background: 'rgba(255, 255, 255, 0.08)',
                  margin: '2px 0',
                }}
              />
            </div>

            {/* Scrollable Tool Icons */}
            <div
              className="auzaar-custom-scrollbar"
              style={{
                flex: 1,
                minHeight: 0,
                width: '100%',
                overflowY: 'auto',
                overflowX: 'hidden',
                overscrollBehavior: 'contain',
                scrollbarWidth: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                padding: '2px 0',
              }}
            >
              {SIDEBAR_TOOLS.filter((t) => t.section === 'pinned').map((tool) => {
                const IconComp = tool.icon;
                const isActive = activeToolId === tool.id;
                const isHovered = hoveredToolId === tool.id;
                const isLastUsed = lastUsedToolId === tool.id;

                return (
                  <button
                    key={tool.id}
                    onClick={() => handleToolClick(isActive ? null : tool.id)}
                    title={isLastUsed ? `${tool.name} · last used` : tool.name}
                    onMouseEnter={() => setHoveredToolId(tool.id)}
                    onMouseLeave={() => setHoveredToolId(null)}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: isActive
                        ? 'rgba(99, 102, 241, 0.18)'
                        : isHovered
                        ? 'rgba(255, 255, 255, 0.08)'
                        : 'transparent',
                      border: isActive
                        ? '1px solid rgba(99, 102, 241, 0.4)'
                        : '1px solid transparent',
                      color: isActive ? '#818cf8' : isHovered ? '#ffffff' : '#94a3b8',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.15s ease',
                      position: 'relative',
                      flexShrink: 0,
                    }}
                  >
                    <IconComp
                      size={18}
                      strokeWidth={1.85}
                      color={isActive ? '#818cf8' : isHovered ? '#ffffff' : '#94a3b8'}
                    />
                    {isLastUsed && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          width: 5,
                          height: 5,
                          borderRadius: '50%',
                          background: '#ffffff',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom Section: Settings & Expand Sidebar */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                width: '100%',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 1,
                  background: 'rgba(255, 255, 255, 0.08)',
                  margin: '2px 0',
                }}
              />

              {/* Settings Button */}
              <button
                onClick={() => setActiveToolId((prev) => (prev === 'settings' ? null : 'settings'))}
                title="Settings"
                onMouseEnter={() => setHoveredToolId('settings')}
                onMouseLeave={() => setHoveredToolId(null)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background:
                    activeToolId === 'settings'
                      ? 'rgba(99, 102, 241, 0.18)'
                      : hoveredToolId === 'settings'
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'transparent',
                  border:
                    activeToolId === 'settings'
                      ? '1px solid rgba(99, 102, 241, 0.4)'
                      : '1px solid transparent',
                  color:
                    activeToolId === 'settings'
                      ? '#818cf8'
                      : hoveredToolId === 'settings'
                      ? '#ffffff'
                      : '#94a3b8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                  flexShrink: 0,
                }}
              >
                <Settings
                  size={18}
                  strokeWidth={1.85}
                  color={
                    activeToolId === 'settings'
                      ? '#818cf8'
                      : hoveredToolId === 'settings'
                      ? '#ffffff'
                      : '#94a3b8'
                  }
                />
              </button>

              {/* Auzaar Pro Brand Button (Extend sidebar) */}
              <button
                onClick={() => setActiveToolId(null)}
                title="Auzaar Pro (Extend sidebar)"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 11,
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.18s ease',
                  marginTop: 2,
                  padding: 0,
                  overflow: 'hidden',
                }}
              >
                <img
                  src={chrome.runtime.getURL('icons/icon48.png')}
                  alt="Auzaar Pro"
                  style={{ width: 34, height: 34, borderRadius: 9, objectFit: 'contain' }}
                />
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* 2. Tool Panel (Attached directly to the left of the dock when a panel tool is active) */}
      {!isExtended && activeToolId && activeToolId !== 'responsive-viewer' && activeToolId !== 'web-scrape' && activeToolId !== 'reader-mode' && activeToolId !== 'save-pdf' && activeToolId !== 'webpage-markdown' && (
        <div
          ref={toolPanelRef}
          onMouseDown={handlePanelMouseDown}
          onDoubleClick={handlePanelDoubleClick}
          style={{
            position: 'fixed',
            top: panelPosition
              ? `${panelPosition.y}px`
              : activeToolId === 'json-formatter' && isJsonFullScreen
              ? 0
              : 12,
            right: panelPosition
              ? 'auto'
              : activeToolId === 'json-formatter'
              ? isJsonFullScreen
                ? 0
                : 80 // 52px dock + 12px margin + 16px clean gap
              : 76,
            bottom: activeToolId === 'json-formatter' && isJsonFullScreen ? 0 : undefined,
            left: panelPosition
              ? `${panelPosition.x}px`
              : activeToolId === 'json-formatter'
              ? isJsonFullScreen
                ? 0
                : 14
              : undefined,
            width:
              activeToolId === 'json-formatter'
                ? isJsonFullScreen
                  ? '100vw'
                  : 'auto'
                : activeToolId === 'speed-test'
                ? 415
                : activeToolId === 'live-text-editor' ||
                  activeToolId === 'code-injection' ||
                  activeToolId === 'dark-mode' ||
                  activeToolId === 'pattern-background' ||
                  activeToolId === 'font-changer' ||
                  activeToolId === 'ai-assistant' ||
                  activeToolId === 'accessibility' ||
                  activeToolId === 'layout-tools' ||
                  activeToolId === 'css-inspector' ||
                  activeToolId === 'cookie-editor' ||
                  activeToolId === 'url-opener' ||
                  activeToolId === 'ruler-measure' ||
                  activeToolId === 'list-fonts' ||
                  activeToolId === 'color-palette' ||
                  activeToolId === 'export-element' ||
                  activeToolId === 'site-stack' ||
                  activeToolId === 'page-speed' ||
                  activeToolId === 'seo-meta' ||
                  activeToolId === 'extract-images' ||
                  activeToolId === 'color-picker' ||
                  activeToolId === 'world-clock' ||
                  activeToolId === 'qr-code' ||
                  activeToolId === 'picture-in-picture' ||
                  activeToolId === 'image-replacer' ||
                  activeToolId === 'move-element' ||
                  activeToolId === 'delete-element' ||
                  activeToolId === 'page-outliner' ||
                  activeToolId === 'table-capture' ||
                  activeToolId === 'api-tester' ||
                  activeToolId === 'broken-link-checker' ||
                  activeToolId === 'todo' ||
                  activeToolId === 'sticky-notes'
                ? 390
                : 340,
            height: panelPosition
              ? `${Math.max(260, Math.min(760, window.innerHeight - panelPosition.y - 12))}px`
              : activeToolId === 'json-formatter' && isJsonFullScreen
              ? '100vh'
              : 'calc(100vh - 24px)',
            maxHeight: panelPosition
              ? `${Math.max(260, window.innerHeight - panelPosition.y - 12)}px`
              : activeToolId === 'json-formatter' && isJsonFullScreen
              ? '100vh'
              : 'calc(100vh - 24px)',
            zIndex: activeToolId === 'json-formatter' && isJsonFullScreen ? 2147483647 : 2147483645,
            background: '#141518',
            border:
              activeToolId === 'json-formatter' && isJsonFullScreen
                ? 'none'
                : isDraggingPanel
                ? '1px solid rgba(132, 204, 22, 0.45)'
                : '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius:
              activeToolId === 'json-formatter' && isJsonFullScreen
                ? 0
                : 16,
            boxShadow: isDraggingPanel
              ? '0 25px 65px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(132, 204, 22, 0.35)'
              : '0 20px 48px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.05)',
            display: 'flex',
            flexDirection: 'column',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            color: '#f8fafc',
            userSelect: 'none',
            overflow: 'hidden',
            animation: panelPosition ? 'none' : 'auzaar-slide-in 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
            transition: isDraggingPanel
              ? 'none'
              : 'box-shadow 0.2s ease, border-color 0.2s ease, opacity 0.2s ease',
            ...(isHiddenForPicker ? { opacity: 0, pointerEvents: 'none' as const, visibility: 'hidden' as const } : {}),
          }}
        >
          {activeToolId === 'ai-assistant' && (
            <AiAssistantTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'accessibility' && (
            <AccessibilityTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'layout-tools' && (
            <LayoutToolsTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'css-inspector' && (
            <CssInspectorTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'cookie-editor' && (
            <CookieEditorTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'url-opener' && (
            <UrlOpenerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'ruler-measure' && (
            <RulerMeasureTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'live-text-editor' && (
            <LiveTextEditorTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'code-injection' && (
            <CodeInjectionTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'dark-mode' && (
            <DarkModeTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'pattern-background' && (
            <PatternBackgroundTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'font-changer' && (
            <FontChangerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'list-fonts' && (
            <ListFontsTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'color-palette' && (
            <ColorPaletteTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'export-element' && (
            <ExportElementTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
              onStartPicker={() => setIsExportPicking(true)}
              lastExported={lastExportedData}
            />
          )}

          {activeToolId === 'site-stack' && (
            <SiteStackTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'speed-test' && (
            <SpeedTestTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'page-speed' && (
            <PageSpeedTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'seo-meta' && (
            <SeoMetaTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'json-formatter' && (
            <JsonFormatterTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
              isFullScreen={isJsonFullScreen}
              onToggleFullScreen={() => setIsJsonFullScreen((prev) => !prev)}
            />
          )}

          {activeToolId === 'picture-in-picture' && (
            <PictureInPictureTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'qr-code' && (
            <QrCodeTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'world-clock' && (
            <WorldClockTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'color-picker' && (
            <ColorPickerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'extract-images' && (
            <ExtractImagesTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'image-replacer' && (
            <ImageReplacerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'move-element' && (
            <MoveElementTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'delete-element' && (
            <DeleteElementTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'page-outliner' && (
            <PageOutlinerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'table-capture' && (
            <TableCaptureTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'api-tester' && (
            <ApiTesterTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'broken-link-checker' && (
            <BrokenLinkCheckerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'todo' && (
            <TodoTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'sticky-notes' && (
            <StickyNotesTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
            />
          )}

          {activeToolId === 'screenshot' && (
            <ScreenshotTool
              onSetTransientHide={onSetTransientHide}
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={() => setIsPinned((prev) => !prev)}
              onSetOverlayActive={setIsOverlayActive}
            />
          )}

          {activeToolId === 'settings' && (
            <SettingsPanel
              onClose={() => setActiveToolId(null)}
            />
          )}
        </div>
      )}

      {/* 3. Responsive Viewer (Full-Screen Multi-Device Workspace) */}
      {activeToolId === 'responsive-viewer' && (
        <ResponsiveViewer
          onClose={() => setActiveToolId(null)}
        />
      )}

      {/* Reader Mode Tool (Clean Reading Experience Modal) */}
      {activeToolId === 'reader-mode' && (
        <ReaderModeTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={() => setIsPinned((prev) => !prev)}
        />
      )}

      {/* Save as PDF Tool (Clean PDF Preview and Export Modal) */}
      {activeToolId === 'save-pdf' && (
        <SavePdfTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={() => setIsPinned((prev) => !prev)}
        />
      )}

      {/* Webpage to Markdown Tool (Split/Preview Modal) */}
      {activeToolId === 'webpage-markdown' && (
        <WebpageMarkdownTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={() => setIsPinned((prev) => !prev)}
        />
      )}

      {/* 4. Web Scrape Tool (Floating Widget + Table Modal) */}
      {activeToolId === 'web-scrape' && (
        <WebScrapeTool
          onClose={() => setActiveToolId(null)}
          onSwitchTool={() => setActiveToolId('settings')}
          isPinned={isPinned}
          onTogglePin={() => setIsPinned((prev) => !prev)}
        />
      )}

      {/* 5. Export Element Highlight Overlay (Screen Picker) */}
      <ExportHighlightOverlay
        isActive={isExportPicking}
        onElementSelected={(data) => {
          setLastExportedData(data);
          setIsExportPicking(false);
          setActiveToolId('export-element');
        }}
        onCancel={() => {
          setIsExportPicking(false);
        }}
      />
    </>
  );
};
