import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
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
  Pin,
  LayoutGrid,
} from 'lucide-react';
import { usePreferences } from '../licensing/preferencesManager';
import { ScreenshotTool } from '../tools/screenshot/ScreenshotTool';
import { ResponsiveViewer } from '../tools/responsive/ResponsiveViewer';
import { ExtractImagesTool } from '../tools/extract-images/ExtractImagesTool';
import { ColorPickerTool } from '../tools/color-picker/ColorPickerTool';
import { WorldClockTool } from '../tools/world-clock';
import { QrCodeTool } from '../tools/qr-code';
import { PictureInPictureTool } from '../tools/picture-in-picture';
import { JsonFormatterTool } from '../tools/json-formatter';
import { PageSpeedTool } from '../tools/page-speed';
import { WebScrapeTool } from '../tools/web-scrape';
import { SeoMetaTool } from '../tools/seo-meta';
import { SpeedTestTool } from '../tools/speed-test';
import { SiteStackTool } from '../tools/site-stack';
import {
  ExportElementTool,
  ExportHighlightOverlay,
  ExtractedElementData,
} from '../tools/export-element';
import { ColorPaletteTool } from '../tools/color-palette';
import { ListFontsTool } from '../tools/list-fonts';
import { RulerMeasureTool } from '../tools/ruler-measure';
import { UrlOpenerTool } from '../tools/url-opener';
import { CookieEditorTool } from '../tools/cookie-editor';
import { CssInspectorTool } from '../tools/css-inspector';
import { LayoutToolsTool } from '../tools/layout-tools';
import { AccessibilityTool } from '../tools/accessibility';
import { AiAssistantTool } from '../tools/ai-assistant';
import { FontChangerTool } from '../tools/font-changer';
import { PatternBackgroundTool } from '../tools/pattern-background';
import { DarkModeTool } from '../tools/dark-mode';
import { CodeInjectionTool } from '../tools/code-injection';
import { LiveTextEditorTool } from '../tools/live-text-editor';
import { ImageReplacerTool } from '../tools/image-replacer';
import { MoveElementTool } from '../tools/move-element';
import { DeleteElementTool } from '../tools/delete-element';
import { PageOutlinerTool } from '../tools/page-outliner';
import { ReaderModeTool } from '../tools/reader-mode';
import { SavePdfTool } from '../tools/save-pdf';
import { TableCaptureTool } from '../tools/table-capture';
import { ApiTesterTool } from '../tools/api-tester';
import { BrokenLinkCheckerTool } from '../tools/broken-link-checker';
import { WebpageMarkdownTool } from '../tools/webpage-markdown';
import { TodoTool } from '../tools/todo';
import { StickyNotesTool } from '../tools/sticky-notes';
import { TabManagerTool } from '../tools/tab-manager';
import { ClearBrowsingDataTool } from '../tools/clear-browsing-data';
import { EmailFinderTool } from '../tools/email-finder';
import { EncoderDecoderTool } from '../tools/encoder-decoder';
import { SubredditInsightsTool } from '../tools/subreddit-insights';
import { RedditUserAnalyzerTool } from '../tools/reddit-user-analyzer';
import { CrossPostFinderTool } from '../tools/cross-post-finder';
import { SettingsPanel } from './SettingsPanel';
import { TOOLBOX_TOOLS, USE_CASE_CATEGORIES } from '../tools/registry';
import { UseCaseCategory } from '../tools/types';
import { getToolIcon } from '../tools/toolIcons';
import {
  getPinnedToolsSync,
  togglePinTool,
  subscribeToPinnedTools,
  DEFAULT_PINNED_TOOLS,
} from '../tools/pinManager';
import { ToolsCatalog } from './ToolsCatalog';
import { SponsorButton } from './SponsorButton';

export interface SidebarProps {
  isOpen: boolean;
  initialToolId?: string | null;
  onClose: () => void;
  onSetTransientHide: (hide: boolean) => void;
  targetRedditUser?: string;
}

export interface ToolDef {
  id: string;
  name: string;
  icon: React.ComponentType<any>;
  section: 'pinned' | 'inspect';
  useCaseCategory?: UseCaseCategory;
}

const SIDEBAR_TOOLS: ToolDef[] = [
  ...TOOLBOX_TOOLS.map((t) => ({
    id: t.id,
    name: t.name,
    icon: getToolIcon(t.id),
    section: 'pinned' as const,
    useCaseCategory: t.useCaseCategory,
  })),
  { id: 'settings', name: 'Settings', icon: Settings, section: 'inspect' as const },
];

// Persist tools list scroll position across sidebar toggle and tool lifecycle
let persistentSidebarScrollTop = 0;

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  initialToolId = null,
  onClose,
  onSetTransientHide,
  targetRedditUser,
}) => {
  const { preferences, tokens } = usePreferences();
  const isRight = tokens.sidebarPosition === 'right';
  const isLeft = tokens.sidebarPosition === 'left';
  const isTop = tokens.sidebarPosition === 'top';
  const isBottom = tokens.sidebarPosition === 'bottom';
  const isVertical = isRight || isLeft;
  const isHorizontal = isTop || isBottom;
  const { dockSize, btnSize, iconPixels, itemHeight, itemIconSize } = tokens.dimensions;
  const CollapseIcon = isLeft ? ChevronLeft : isTop ? ChevronUp : isBottom ? ChevronDown : ChevronRight;

  // When activeToolId is non-null (e.g. 'screenshot' or 'settings'), dock is compact (52px) and tool panel is open.
  // When activeToolId is null, sidebar extends to 214px with search and tool list.
  const [activeToolId, setActiveToolId] = useState<string | null>(initialToolId);
  const [lastUsedToolId, setLastUsedToolId] = useState<string | null>(null);
  const [isOverlayActive, setIsOverlayActive] = useState<boolean>(false);
  const [hoveredToolId, setHoveredToolId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const selectedItemRef = useRef<HTMLButtonElement | null>(null);
  const searchListRef = useRef<HTMLDivElement | null>(null);
  const isNavigatingKeyboardRef = useRef<boolean>(false);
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

  const [pinnedToolIds, setPinnedToolIds] = useState<string[]>(getPinnedToolsSync);

  useEffect(() => {
    return subscribeToPinnedTools((updated) => {
      setPinnedToolIds(updated);
    });
  }, []);

  const isPinned = Boolean(activeToolId && pinnedToolIds.includes(activeToolId));

  const handleTogglePin = (toolIdOrEvent?: string | React.MouseEvent, e?: React.MouseEvent) => {
    if (typeof toolIdOrEvent !== 'string' && toolIdOrEvent && 'stopPropagation' in toolIdOrEvent) {
      toolIdOrEvent.stopPropagation();
      toolIdOrEvent.preventDefault();
      if (activeToolId) {
        togglePinTool(activeToolId);
      }
      return;
    }
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    const targetId = typeof toolIdOrEvent === 'string' ? toolIdOrEvent : activeToolId;
    if (targetId) {
      togglePinTool(targetId);
    }
  };

  // Live search filtering across available tools (by name or category)
  const query = searchQuery.trim().toLowerCase();
  const filteredTools = useMemo(() => {
    if (!query) return SIDEBAR_TOOLS;
    return SIDEBAR_TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(query) ||
        (t.useCaseCategory && t.useCaseCategory.toLowerCase().includes(query))
    );
  }, [query]);

  // Tools to display in compact dock: user-pinned tools (or default 6)
  const dockTools = useMemo(() => {
    const list = pinnedToolIds.length > 0 ? pinnedToolIds : DEFAULT_PINNED_TOOLS;
    const tools: ToolDef[] = [];
    list.forEach((id) => {
      const t = SIDEBAR_TOOLS.find((tool) => tool.id === id);
      if (t && !tools.some((existing) => existing.id === t.id)) {
        tools.push(t);
      }
    });
    return tools;
  }, [pinnedToolIds]);

  // Reset or initialize selectedIndex when query changes
  useEffect(() => {
    if (query && filteredTools.length > 0) {
      setSelectedIndex(0);
    } else {
      setSelectedIndex(-1);
    }
  }, [query, filteredTools.length]);

  const isExtended = activeToolId === null;

  // Preserve tools list scroll position across sidebar toggle and tool lifecycle
  useEffect(() => {
    if (isExtended && searchListRef.current && !query) {
      searchListRef.current.scrollTop = persistentSidebarScrollTop;
    }
  }, [isExtended, query]);

  // Scroll selected item into view strictly within the sidebar list when navigating via keyboard
  useEffect(() => {
    if (isNavigatingKeyboardRef.current && selectedItemRef.current && searchListRef.current) {
      const container = searchListRef.current;
      const item = selectedItemRef.current;
      const itemTop = item.offsetTop - container.offsetTop;
      const itemBottom = itemTop + item.offsetHeight;
      const containerTop = container.scrollTop;
      const containerBottom = containerTop + container.clientHeight;

      if (itemTop < containerTop) {
        container.scrollTo({ top: itemTop, behavior: 'smooth' });
      } else if (itemBottom > containerBottom) {
        container.scrollTo({ top: itemBottom - container.clientHeight, behavior: 'smooth' });
      }
    }
    isNavigatingKeyboardRef.current = false;
  }, [selectedIndex]);

  if (!isOpen) return null;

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
      isNavigatingKeyboardRef.current = true;
      setSelectedIndex((prev) => {
        if (prev === -1) return 0;
        return (prev + 1) % filteredTools.length;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredTools.length === 0) return;
      isNavigatingKeyboardRef.current = true;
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

  const renderToolRow = (tool: ToolDef, isPinnedSection: boolean = false) => {
    const IconComp = tool.icon;
    const isHovered = hoveredToolId === (isPinnedSection ? `pinned-${tool.id}` : tool.id);
    const isLastUsed = lastUsedToolId === tool.id;
    const isActive = activeToolId === tool.id;
    const filteredIndex = filteredTools.findIndex((t) => t.id === tool.id);
    const isSelected = selectedIndex === filteredIndex;
    const isCurrentlyPinned = pinnedToolIds.includes(tool.id);

    return (
      <button
        key={isPinnedSection ? `pinned-${tool.id}` : tool.id}
        id={`tool-option-${isPinnedSection ? 'pinned-' : ''}${tool.id}`}
        role="option"
        aria-selected={isSelected}
        ref={isSelected ? selectedItemRef : null}
        title={isLastUsed ? `${tool.name} · last used` : tool.name}
        onClick={() => handleToolClick(tool.id)}
        onMouseEnter={() => {
          setHoveredToolId(isPinnedSection ? `pinned-${tool.id}` : tool.id);
        }}
        onMouseLeave={() => setHoveredToolId(null)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          height: itemHeight,
          padding: '0 8px',
          borderRadius: 8,
          border: isSelected
            ? `1px solid ${tokens.accentAlpha(0.45)}`
            : '1px solid transparent',
          background: isActive
            ? tokens.accentAlpha(0.22)
            : isSelected
            ? tokens.accentAlpha(0.16)
            : isHovered
            ? tokens.colors.hoverBg
            : 'transparent',
          color: isActive || isSelected ? tokens.colors.textPrimary : isHovered ? tokens.colors.textPrimary : tokens.colors.textSecondary,
          cursor: 'pointer',
          textAlign: 'left',
          transition: 'background 0.12s ease, color 0.12s ease, border-color 0.12s ease',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <IconComp
            size={itemIconSize}
            strokeWidth={1.8}
            color={isActive || isSelected ? tokens.accentHex : isHovered ? tokens.colors.textPrimary : tokens.colors.textMuted}
            style={{
              flexShrink: 0,
              color: isActive || isSelected ? tokens.accentHex : isHovered ? tokens.colors.textPrimary : tokens.colors.textMuted,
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
                color: tokens.accentHex,
                fontFamily: 'monospace',
                padding: '1px 5px',
                borderRadius: 4,
                background: tokens.accentAlpha(0.18),
                border: `1px solid ${tokens.accentAlpha(0.3)}`,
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
                background: tokens.accentHex,
                flexShrink: 0,
                marginRight: 2,
              }}
            />
          )}
          <span
            role="button"
            tabIndex={-1}
            onClick={(e) => handleTogglePin(tool.id, e)}
            title={isCurrentlyPinned ? 'Unpin tool' : 'Pin tool'}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 20,
              height: 20,
              borderRadius: 4,
              border: 'none',
              background: isCurrentlyPinned ? tokens.accentAlpha(0.22) : 'transparent',
              color: isCurrentlyPinned ? tokens.accentHex : tokens.colors.textMuted,
              cursor: 'pointer',
              opacity: isCurrentlyPinned || isHovered || isSelected ? 1 : 0,
              transition: 'opacity 0.15s ease, background 0.15s ease, color 0.15s ease',
            }}
          >
            <Pin
              size={11}
              style={{
                transform: isCurrentlyPinned ? 'none' : 'rotate(45deg)',
                fill: isCurrentlyPinned ? 'currentColor' : 'none',
              }}
            />
          </span>
        </div>
      </button>
    );
  };

  const isHiddenForPicker = isOverlayActive || isExportPicking;

  return (
    <>
      {/* 1. Main Sidebar (Transitions between Compact 52px and Extended 214px) */}
      <aside
        style={{
          position: 'fixed',
          top: isTop ? 12 : isBottom ? 'auto' : 12,
          bottom: isBottom ? 12 : 'auto',
          right: isRight ? 12 : 'auto',
          left: isLeft ? 12 : isHorizontal ? '50%' : 'auto',
          transform: isHorizontal ? 'translateX(-50%)' : 'none',
          width: isExtended ? (isHorizontal ? 240 : 214) : isHorizontal ? 'auto' : dockSize,
          maxWidth: isHorizontal && !isExtended ? 'calc(100vw - 24px)' : undefined,
          height: isHorizontal && !isExtended ? dockSize : isHorizontal && isExtended ? 'min(580px, calc(100vh - 24px))' : 'calc(100vh - 24px)',
          maxHeight: 'calc(100vh - 24px)',
          zIndex: 2147483645,
          background: tokens.colors.bgDock,
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: 16,
          boxShadow: tokens.colors.shadow,
          padding: isExtended ? '10px 8px' : isHorizontal ? '6px 10px' : '10px 6px',
          display: 'flex',
          flexDirection: isHorizontal && !isExtended ? 'row' : 'column',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          color: tokens.colors.textPrimary,
          userSelect: 'none',
          boxSizing: 'border-box',
          transition: 'width 0.22s cubic-bezier(0.16, 1, 0.3, 1), height 0.22s cubic-bezier(0.16, 1, 0.3, 1), padding 0.2s ease',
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
                    color: tokens.colors.textPrimary,
                    fontWeight: 700,
                    fontSize: 14,
                    letterSpacing: '-0.02em',
                  }}
                >
                  Auzaar Pro
                </span>
                <span
                  style={{
                    fontSize: 9.5,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: '#34d399',
                    background: 'rgba(16, 185, 129, 0.14)',
                    border: '1px solid rgba(16, 185, 129, 0.32)',
                    padding: '1px 6px',
                    borderRadius: 9999,
                    lineHeight: 1.3,
                  }}
                >
                  Free
                </span>
              </div>

              {/* Collapse Chevron Button */}
              <button
                onClick={onClose}
                title="Collapse sidebar · ⌘+Shift+A"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: tokens.colors.textSecondary,
                  cursor: 'pointer',
                  padding: 4,
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.15s ease, color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = tokens.colors.hoverBg;
                  e.currentTarget.style.color = tokens.colors.textPrimary;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = tokens.colors.textSecondary;
                }}
              >
                <CollapseIcon size={iconPixels} strokeWidth={1.9} />
              </button>
            </div>

            {/* Search Input Feature */}
            <div
              style={{
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                background: tokens.colors.searchBg,
                border: `1px solid ${tokens.colors.border}`,
                borderRadius: 8,
                height: 30,
                padding: '0 8px',
                gap: 6,
                marginBottom: 2,
                flexShrink: 0,
              }}
            >
              <Search size={13} color={tokens.colors.textMuted} style={{ flexShrink: 0 }} />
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
                  color: tokens.colors.textPrimary,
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
                    searchInputRef.current?.focus({ preventScroll: true });
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: tokens.colors.textSecondary,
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
              ref={searchListRef}
              id="auzaar-pro-search-list"
              role="listbox"
              aria-label="Tool suggestions"
              className="auzaar-custom-scrollbar"
              onScroll={(e) => {
                if (!query) {
                  persistentSidebarScrollTop = e.currentTarget.scrollTop;
                }
              }}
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
              {/* DEDICATED PINNED TOOLS SECTION */}
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: tokens.colors.textMuted,
                  letterSpacing: '0.06em',
                  padding: '6px 8px 3px 8px',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Pin size={10} style={{ color: tokens.accentHex, fill: tokens.accentHex }} />
                  PINNED TOOLS
                </span>
                {pinnedToolIds.length > 0 && (
                  <span style={{ fontSize: 9.5, color: '#475569', fontWeight: 600 }}>
                    {pinnedToolIds.length}
                  </span>
                )}
              </div>

              {/* Pinned tools: matching search or full pinned list */}
              {(() => {
                const pinnedMatching = pinnedToolIds
                  .map((id) => SIDEBAR_TOOLS.find((t) => t.id === id))
                  .filter((t): t is ToolDef => {
                    if (!t) return false;
                    if (!query) return true;
                    return Boolean(
                      t.name.toLowerCase().includes(query) ||
                      (t.useCaseCategory && t.useCaseCategory.toLowerCase().includes(query))
                    );
                  });

                if (pinnedMatching.length > 0) {
                  return pinnedMatching.map((tool) => renderToolRow(tool, true));
                }

                if (!query) {
                  return (
                    <div
                      style={{
                        padding: '8px 10px',
                        fontSize: 11,
                        color: '#64748b',
                        fontStyle: 'italic',
                        textAlign: 'center',
                        borderRadius: 6,
                        background: 'rgba(255, 255, 255, 0.02)',
                        border: '1px dashed rgba(255, 255, 255, 0.08)',
                        margin: '2px 4px 6px 4px',
                      }}
                    >
                      No pinned tools. Pin any tool below for quick access.
                    </div>
                  );
                }

                return null;
              })()}

              {/* USE-CASE CATEGORIES */}
              {USE_CASE_CATEGORIES.map((category) => {
                const categoryTools = filteredTools.filter(
                  (t) => t.section === 'pinned' && t.useCaseCategory === category
                );
                if (categoryTools.length === 0) return null;

                return (
                  <div key={category} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: '#64748b',
                        letterSpacing: '0.06em',
                        padding: '10px 8px 3px 8px',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{category}</span>
                      <span style={{ fontSize: 9.5, color: '#475569', fontWeight: 600 }}>
                        {categoryTools.length}
                      </span>
                    </div>

                    {categoryTools.map((tool) => renderToolRow(tool, false))}
                  </div>
                );
              })}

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

            {/* Fixed Bottom Section: Settings & Sponsor */}
            <div
              style={{
                flexShrink: 0,
                marginTop: 'auto',
                paddingTop: 6,
                borderTop: `1px solid ${tokens.colors.border}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {filteredTools.some((t) => t.section === 'inspect') && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      color: tokens.colors.textMuted,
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
                          }}
                          onMouseLeave={() => setHoveredToolId(null)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            width: '100%',
                            height: itemHeight,
                            padding: '0 8px',
                            borderRadius: 8,
                            border: isSelected
                              ? `1px solid ${tokens.accentAlpha(0.45)}`
                              : '1px solid transparent',
                            background: isActive
                              ? tokens.accentAlpha(0.22)
                              : isSelected
                              ? tokens.accentAlpha(0.16)
                              : isHovered
                              ? tokens.colors.hoverBg
                              : 'transparent',
                            color: isActive || isSelected ? tokens.colors.textPrimary : isHovered ? tokens.colors.textPrimary : tokens.colors.textSecondary,
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background 0.12s ease, color 0.12s ease, border-color 0.12s ease',
                            flexShrink: 0,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                            <IconComp
                              size={itemIconSize}
                              strokeWidth={1.8}
                              color={isActive || isSelected ? tokens.accentHex : isHovered ? tokens.colors.textPrimary : tokens.colors.textMuted}
                              style={{
                                flexShrink: 0,
                                color: isActive || isSelected ? tokens.accentHex : isHovered ? tokens.colors.textPrimary : tokens.colors.textMuted,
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
                                color: tokens.accentHex,
                                fontFamily: 'monospace',
                                padding: '1px 5px',
                                borderRadius: 4,
                                background: tokens.accentAlpha(0.18),
                                border: `1px solid ${tokens.accentAlpha(0.3)}`,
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

              <SponsorButton
                variant="row"
                isDark={tokens.isDark}
                itemHeight={itemHeight}
                itemIconSize={itemIconSize}
                label="Sponsor"
              />
            </div>
          </div>
        ) : (
          /* ================= COMPACT DOCK MODE ================= */
          isVertical ? (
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
                {/* Collapse Button */}
                <button
                  onClick={onClose}
                  title="Collapse toolbar · ⌘+Shift+A"
                  style={{
                    width: btnSize,
                    height: btnSize,
                    borderRadius: 10,
                    background: hoveredToolId === 'collapse' ? tokens.colors.hoverBg : 'transparent',
                    border: 'none',
                    color: hoveredToolId === 'collapse' ? tokens.colors.textPrimary : tokens.colors.textSecondary,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={() => setHoveredToolId('collapse')}
                  onMouseLeave={() => setHoveredToolId(null)}
                >
                  <CollapseIcon size={iconPixels} strokeWidth={1.9} />
                </button>

                {/* Divider */}
                <div
                  style={{
                    width: 24,
                    height: 1,
                    background: tokens.colors.border,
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
                {dockTools.map((tool) => {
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
                        width: btnSize,
                        height: btnSize,
                        borderRadius: 10,
                        background: isActive
                          ? tokens.accentAlpha(0.22)
                          : isHovered
                          ? tokens.colors.hoverBg
                          : 'transparent',
                        border: isActive
                          ? `1px solid ${tokens.accentAlpha(0.4)}`
                          : '1px solid transparent',
                        color: isActive ? tokens.accentHex : isHovered ? tokens.colors.textPrimary : tokens.colors.textSecondary,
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
                        size={iconPixels}
                        strokeWidth={1.85}
                        color={isActive ? tokens.accentHex : isHovered ? tokens.colors.textPrimary : tokens.colors.textSecondary}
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
                            background: tokens.accentHex,
                          }}
                        />
                      )}
                    </button>
                  );
                })}

                {/* All Tools Catalog Button */}
                <button
                  onClick={() => setActiveToolId((prev) => (prev === 'tools-catalog' ? null : 'tools-catalog'))}
                  title="Browse All Tools Catalog"
                  onMouseEnter={() => setHoveredToolId('tools-catalog')}
                  onMouseLeave={() => setHoveredToolId(null)}
                  style={{
                    width: btnSize,
                    height: btnSize,
                    borderRadius: 10,
                    background:
                      activeToolId === 'tools-catalog'
                        ? tokens.accentAlpha(0.22)
                        : hoveredToolId === 'tools-catalog'
                        ? tokens.colors.hoverBg
                        : 'transparent',
                    border:
                      activeToolId === 'tools-catalog'
                        ? `1px solid ${tokens.accentAlpha(0.45)}`
                        : '1px solid transparent',
                    color:
                      activeToolId === 'tools-catalog'
                        ? tokens.accentHex
                        : hoveredToolId === 'tools-catalog'
                        ? tokens.colors.textPrimary
                        : tokens.colors.textSecondary,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                  }}
                >
                  <LayoutGrid size={iconPixels} strokeWidth={1.85} />
                </button>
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
                    background: tokens.colors.border,
                    margin: '2px 0',
                  }}
                />

                {/* Sponsor Button */}
                <SponsorButton
                  variant="icon"
                  isDark={tokens.isDark}
                  size={btnSize}
                  iconSize={iconPixels}
                />

                {/* Settings Button */}
                <button
                  onClick={() => setActiveToolId((prev) => (prev === 'settings' ? null : 'settings'))}
                  title="Settings"
                  onMouseEnter={() => setHoveredToolId('settings')}
                  onMouseLeave={() => setHoveredToolId(null)}
                  style={{
                    width: btnSize,
                    height: btnSize,
                    borderRadius: 10,
                    background:
                      activeToolId === 'settings'
                        ? tokens.accentAlpha(0.22)
                        : hoveredToolId === 'settings'
                        ? tokens.colors.hoverBg
                        : 'transparent',
                    border:
                      activeToolId === 'settings'
                        ? `1px solid ${tokens.accentAlpha(0.4)}`
                        : '1px solid transparent',
                    color:
                      activeToolId === 'settings'
                        ? tokens.accentHex
                        : hoveredToolId === 'settings'
                        ? tokens.colors.textPrimary
                        : tokens.colors.textSecondary,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                  }}
                >
                  <Settings
                    size={iconPixels}
                    strokeWidth={1.85}
                    color={
                      activeToolId === 'settings'
                        ? tokens.accentHex
                        : hoveredToolId === 'settings'
                        ? tokens.colors.textPrimary
                        : tokens.colors.textSecondary
                    }
                  />
                </button>

                {/* Auzaar Pro Brand Button (Extend sidebar) */}
                <button
                  onClick={() => setActiveToolId(null)}
                  title="Auzaar Pro (Extend sidebar)"
                  style={{
                    width: btnSize,
                    height: btnSize,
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
                    style={{ width: Math.max(20, btnSize - 4), height: Math.max(20, btnSize - 4), borderRadius: 9, objectFit: 'contain' }}
                  />
                </button>
              </div>
            </div>
          ) : (
            /* Horizontal Dock Mode (Top / Bottom) */
            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                height: '100%',
                width: '100%',
                gap: 6,
                overflow: 'hidden',
              }}
            >
              {/* Brand Button */}
              <button
                onClick={() => setActiveToolId(null)}
                title="Auzaar Pro (Extend sidebar)"
                style={{
                  width: btnSize,
                  height: btnSize,
                  borderRadius: 11,
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                <img
                  src={chrome.runtime.getURL('icons/icon48.png')}
                  alt="Auzaar Pro"
                  style={{ width: Math.max(20, btnSize - 4), height: Math.max(20, btnSize - 4), borderRadius: 9, objectFit: 'contain' }}
                />
              </button>

              <div
                style={{
                  width: 1,
                  height: 24,
                  background: tokens.colors.border,
                  margin: '0 2px',
                  flexShrink: 0,
                }}
              />

              {/* Horizontally Scrollable Tool Icons */}
              <div
                className="auzaar-custom-scrollbar"
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: '100%',
                  overflowX: 'auto',
                  overflowY: 'hidden',
                  overscrollBehavior: 'contain',
                  scrollbarWidth: 'none',
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  padding: '0 2px',
                }}
              >
                {dockTools.map((tool) => {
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
                        width: btnSize,
                        height: btnSize,
                        borderRadius: 10,
                        background: isActive
                          ? tokens.accentAlpha(0.22)
                          : isHovered
                          ? tokens.colors.hoverBg
                          : 'transparent',
                        border: isActive
                          ? `1px solid ${tokens.accentAlpha(0.4)}`
                          : '1px solid transparent',
                        color: isActive ? tokens.accentHex : isHovered ? tokens.colors.textPrimary : tokens.colors.textSecondary,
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
                        size={iconPixels}
                        strokeWidth={1.85}
                        color={isActive ? tokens.accentHex : isHovered ? tokens.colors.textPrimary : tokens.colors.textSecondary}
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
                            background: tokens.accentHex,
                          }}
                        />
                      )}
                    </button>
                  );
                })}

                {/* All Tools Catalog Button */}
                <button
                  onClick={() => setActiveToolId((prev) => (prev === 'tools-catalog' ? null : 'tools-catalog'))}
                  title="Browse All Tools Catalog"
                  onMouseEnter={() => setHoveredToolId('tools-catalog')}
                  onMouseLeave={() => setHoveredToolId(null)}
                  style={{
                    width: btnSize,
                    height: btnSize,
                    borderRadius: 10,
                    background:
                      activeToolId === 'tools-catalog'
                        ? tokens.accentAlpha(0.22)
                        : hoveredToolId === 'tools-catalog'
                        ? tokens.colors.hoverBg
                        : 'transparent',
                    border:
                      activeToolId === 'tools-catalog'
                        ? `1px solid ${tokens.accentAlpha(0.45)}`
                        : '1px solid transparent',
                    color:
                      activeToolId === 'tools-catalog'
                        ? tokens.accentHex
                        : hoveredToolId === 'tools-catalog'
                        ? tokens.colors.textPrimary
                        : tokens.colors.textSecondary,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                  }}
                >
                  <LayoutGrid size={iconPixels} strokeWidth={1.85} />
                </button>
              </div>

              <div
                style={{
                  width: 1,
                  height: 24,
                  background: tokens.colors.border,
                  margin: '0 2px',
                  flexShrink: 0,
                }}
              />

              {/* Sponsor Button */}
              <SponsorButton
                variant="icon"
                isDark={tokens.isDark}
                size={btnSize}
                iconSize={iconPixels}
              />

              {/* Settings Button */}
              <button
                onClick={() => setActiveToolId((prev) => (prev === 'settings' ? null : 'settings'))}
                title="Settings"
                onMouseEnter={() => setHoveredToolId('settings')}
                onMouseLeave={() => setHoveredToolId(null)}
                style={{
                  width: btnSize,
                  height: btnSize,
                  borderRadius: 10,
                  background:
                    activeToolId === 'settings'
                      ? tokens.accentAlpha(0.22)
                      : hoveredToolId === 'settings'
                      ? tokens.colors.hoverBg
                      : 'transparent',
                  border:
                    activeToolId === 'settings'
                      ? `1px solid ${tokens.accentAlpha(0.4)}`
                      : '1px solid transparent',
                  color:
                    activeToolId === 'settings'
                      ? tokens.accentHex
                      : hoveredToolId === 'settings'
                      ? tokens.colors.textPrimary
                      : tokens.colors.textSecondary,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                  flexShrink: 0,
                }}
              >
                <Settings
                  size={iconPixels}
                  strokeWidth={1.85}
                  color={
                    activeToolId === 'settings'
                      ? tokens.accentHex
                      : hoveredToolId === 'settings'
                      ? tokens.colors.textPrimary
                      : tokens.colors.textSecondary
                  }
                />
              </button>

              {/* Collapse Button */}
              <button
                onClick={onClose}
                title="Collapse toolbar · ⌘+Shift+A"
                style={{
                  width: btnSize,
                  height: btnSize,
                  borderRadius: 10,
                  background: hoveredToolId === 'collapse' ? tokens.colors.hoverBg : 'transparent',
                  border: 'none',
                  color: hoveredToolId === 'collapse' ? tokens.colors.textPrimary : tokens.colors.textSecondary,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                  flexShrink: 0,
                }}
                onMouseEnter={() => setHoveredToolId('collapse')}
                onMouseLeave={() => setHoveredToolId(null)}
              >
                <CollapseIcon size={iconPixels} strokeWidth={1.9} />
              </button>
            </div>
          )
        )}
      </aside>

      {/* 2. Tool Panel (Attached directly adjacent to the dock when a panel tool is active) */}
      {!isExtended && activeToolId && activeToolId !== 'responsive-viewer' && activeToolId !== 'web-scrape' && activeToolId !== 'reader-mode' && activeToolId !== 'save-pdf' && activeToolId !== 'webpage-markdown' && activeToolId !== 'tab-manager' && activeToolId !== 'encoder-decoder' && activeToolId !== 'subreddit-insights' && activeToolId !== 'reddit-user-analyzer' && activeToolId !== 'cross-post-finder' && activeToolId !== 'settings' && activeToolId !== 'tools-catalog' && (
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
              : isTop
              ? `${dockSize + 24}px`
              : 12,
            right: panelPosition
              ? 'auto'
              : activeToolId === 'json-formatter'
              ? isJsonFullScreen
                ? 0
                : isRight ? (dockSize + 24) : 'auto'
              : isRight
              ? `${dockSize + 24}px`
              : 'auto',
            bottom: activeToolId === 'json-formatter' && isJsonFullScreen
              ? 0
              : isBottom
              ? `${dockSize + 24}px`
              : undefined,
            left: panelPosition
              ? `${panelPosition.x}px`
              : activeToolId === 'json-formatter'
              ? isJsonFullScreen
                ? 0
                : isLeft ? (dockSize + 24) : 14
              : isLeft
              ? `${dockSize + 24}px`
              : isHorizontal
              ? '50%'
              : undefined,
            transform: isHorizontal && !panelPosition && !(activeToolId === 'json-formatter' && isJsonFullScreen)
              ? 'translateX(-50%)'
              : 'none',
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
                  activeToolId === 'sticky-notes' ||
                  activeToolId === 'clear-browsing-data' ||
                  activeToolId === 'email-finder'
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
            background: tokens.colors.bgPanel,
            border:
              activeToolId === 'json-formatter' && isJsonFullScreen
                ? 'none'
                : isDraggingPanel
                ? `1px solid ${tokens.accentAlpha(0.55)}`
                : `1px solid ${tokens.colors.border}`,
            borderRadius:
              activeToolId === 'json-formatter' && isJsonFullScreen
                ? 0
                : 16,
            boxShadow: isDraggingPanel
              ? `0 25px 65px rgba(0, 0, 0, 0.85), 0 0 0 1px ${tokens.accentAlpha(0.35)}`
              : tokens.colors.shadow,
            display: 'flex',
            flexDirection: 'column',
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            color: tokens.colors.textPrimary,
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
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'accessibility' && (
            <AccessibilityTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'layout-tools' && (
            <LayoutToolsTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'css-inspector' && (
            <CssInspectorTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'cookie-editor' && (
            <CookieEditorTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'url-opener' && (
            <UrlOpenerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'ruler-measure' && (
            <RulerMeasureTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'live-text-editor' && (
            <LiveTextEditorTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'code-injection' && (
            <CodeInjectionTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'dark-mode' && (
            <DarkModeTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'pattern-background' && (
            <PatternBackgroundTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'font-changer' && (
            <FontChangerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'list-fonts' && (
            <ListFontsTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'color-palette' && (
            <ColorPaletteTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'export-element' && (
            <ExportElementTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
              onStartPicker={() => setIsExportPicking(true)}
              lastExported={lastExportedData}
            />
          )}

          {activeToolId === 'site-stack' && (
            <SiteStackTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'speed-test' && (
            <SpeedTestTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'page-speed' && (
            <PageSpeedTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'seo-meta' && (
            <SeoMetaTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'json-formatter' && (
            <JsonFormatterTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
              isFullScreen={isJsonFullScreen}
              onToggleFullScreen={() => setIsJsonFullScreen((prev) => !prev)}
            />
          )}

          {activeToolId === 'picture-in-picture' && (
            <PictureInPictureTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'qr-code' && (
            <QrCodeTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'world-clock' && (
            <WorldClockTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'color-picker' && (
            <ColorPickerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'extract-images' && (
            <ExtractImagesTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'image-replacer' && (
            <ImageReplacerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'move-element' && (
            <MoveElementTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'delete-element' && (
            <DeleteElementTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'page-outliner' && (
            <PageOutlinerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'table-capture' && (
            <TableCaptureTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'api-tester' && (
            <ApiTesterTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'broken-link-checker' && (
            <BrokenLinkCheckerTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'todo' && (
            <TodoTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'sticky-notes' && (
            <StickyNotesTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'clear-browsing-data' && (
            <ClearBrowsingDataTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'email-finder' && (
            <EmailFinderTool
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
            />
          )}

          {activeToolId === 'screenshot' && (
            <ScreenshotTool
              onSetTransientHide={onSetTransientHide}
              onClose={() => setActiveToolId(null)}
              onSwitchTool={() => setActiveToolId('settings')}
              isPinned={isPinned}
              onTogglePin={handleTogglePin}
              onSetOverlayActive={setIsOverlayActive}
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
          onTogglePin={handleTogglePin}
        />
      )}

      {/* Save as PDF Tool (Clean PDF Preview and Export Modal) */}
      {activeToolId === 'save-pdf' && (
        <SavePdfTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
        />
      )}

      {/* Webpage to Markdown Tool (Split/Preview Modal) */}
      {activeToolId === 'webpage-markdown' && (
        <WebpageMarkdownTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
        />
      )}

      {/* Tab Manager Tool (Comprehensive Tab Manager Workspace) */}
      {activeToolId === 'tab-manager' && (
        <TabManagerTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
        />
      )}

      {/* Encoder / Decoder Tool (Screenshots 1 & 2) */}
      {activeToolId === 'encoder-decoder' && (
        <EncoderDecoderTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
        />
      )}

      {/* Subreddit Insights Tool (Screenshots 1, 2, 3) */}
      {activeToolId === 'subreddit-insights' && (
        <SubredditInsightsTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
        />
      )}

      {/* Reddit User Analyzer Tool (Screenshots 1 & 2) */}
      {activeToolId === 'reddit-user-analyzer' && (
        <RedditUserAnalyzerTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
          initialUsername={targetRedditUser}
        />
      )}

      {/* Cross-Post Finder Tool (Screenshots 1, 2 & 3) */}
      {activeToolId === 'cross-post-finder' && (
        <CrossPostFinderTool
          onClose={() => setActiveToolId(null)}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
        />
      )}

      {/* 4. Web Scrape Tool (Floating Widget + Table Modal) */}
      {activeToolId === 'web-scrape' && (
        <WebScrapeTool
          onClose={() => setActiveToolId(null)}
          onSwitchTool={() => setActiveToolId('settings')}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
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

      {/* 6. Settings Modal Window Dialog (Screenshots 1, 2, 3) */}
      {activeToolId === 'settings' && (
        <SettingsPanel
          onClose={() => setActiveToolId(null)}
          onSelectTool={(toolId) => handleToolClick(toolId)}
          isPinned={isPinned}
          onTogglePin={handleTogglePin}
        />
      )}



      {/* 8. Tools Catalog Modal Window */}
      {activeToolId === 'tools-catalog' && (
        <ToolsCatalog
          activeToolId={activeToolId}
          onSelectTool={(toolId) => handleToolClick(toolId)}
          onClose={() => setActiveToolId(null)}
        />
      )}
    </>
  );
};
