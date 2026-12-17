import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  CheckCircle2,
  Pin,
  ChevronDown,
  ChevronRight,
  X,
  Code2,
  Palette,
  Database,
  Globe,
  CheckSquare,
  Share2,
  FileDown,
  Settings2,
  Eye,
  Sparkles,
  Bookmark,
  LayoutGrid,
} from 'lucide-react';
import { TOOLBOX_TOOLS, USE_CASE_CATEGORIES } from '../tools/registry';
import { ToolBoxTool, UseCaseCategory } from '../tools/types';
import { getToolIcon } from '../tools/toolIcons';
import {
  getPinnedToolsSync,
  togglePinTool,
  subscribeToPinnedTools,
} from '../tools/pinManager';
import { usePreferences } from '../licensing/preferencesManager';
import { getShadowRootMount } from '../tools/screenshot/portalHelper';
import { SponsorButton } from './SponsorButton';

interface ToolsCatalogProps {
  activeToolId: string;
  onSelectTool: (toolId: string) => void;
  onClose: () => void;
}

// Map each category to an appropriate Lucide category icon
const CATEGORY_ICONS: Record<UseCaseCategory, React.ComponentType<{ size?: number; color?: string; style?: React.CSSProperties }>> = {
  'Developer Tools': Code2,
  'Design & Visual Tools': Palette,
  'Web Scraping & Data Extraction': Database,
  'SEO & Website Analysis': Globe,
  'Productivity & Organization': CheckSquare,
  'Reddit & Social Media': Share2,
  'Content & Export': FileDown,
  'Browser Utilities': Settings2,
  'Accessibility & Reading': Eye,
  'AI Tools': Sparkles,
};

export const ToolsCatalog: React.FC<ToolsCatalogProps> = ({
  activeToolId,
  onSelectTool,
  onClose,
}) => {
  const { tokens } = usePreferences();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [pinnedToolIds, setPinnedToolIds] = useState<string[]>(getPinnedToolsSync);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  useEffect(() => {
    return subscribeToPinnedTools((updated) => {
      setPinnedToolIds(updated);
    });
  }, []);

  const handleTogglePin = async (e: React.MouseEvent, toolId: string) => {
    e.stopPropagation();
    const updated = await togglePinTool(toolId);
    setPinnedToolIds(updated);
  };

  const toggleCategoryCollapse = (cat: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  // Filter tools based on search and category
  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLBOX_TOOLS.filter((t) => {
      const toolCat = t.useCaseCategory || 'Developer Tools';
      const matchesCat =
        selectedCategory === 'All'
          ? true
          : selectedCategory === '📌 Pinned'
          ? pinnedToolIds.includes(t.id)
          : toolCat === selectedCategory;

      if (!matchesCat) return false;
      if (!q) return true;

      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        toolCat.toLowerCase().includes(q) ||
        (t.shortcut && t.shortcut.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedCategory, pinnedToolIds]);

  // Group tools by use-case category
  const toolsByCategory = useMemo(() => {
    const map = new Map<UseCaseCategory, ToolBoxTool[]>();
    for (const cat of USE_CASE_CATEGORIES) {
      map.set(cat, []);
    }
    for (const tool of filteredTools) {
      const cat = (tool.useCaseCategory || 'Developer Tools') as UseCaseCategory;
      if (!map.has(cat)) {
        map.set(cat, []);
      }
      map.get(cat)!.push(tool);
    }
    return map;
  }, [filteredTools]);

  // Pinned tools list matching search query
  const matchingPinnedTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLBOX_TOOLS.filter((t) => {
      if (!pinnedToolIds.includes(t.id)) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        (t.useCaseCategory && t.useCaseCategory.toLowerCase().includes(q))
      );
    });
  }, [pinnedToolIds, searchQuery]);

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483646,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        boxSizing: 'border-box',
        animation: 'auzaar-fade-in 0.18s ease-out',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 820,
          height: 640,
          maxHeight: 'calc(100vh - 32px)',
          background: tokens.colors.bgCard,
          border: `1px solid ${tokens.colors.border}`,
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: tokens.colors.shadow,
          color: tokens.colors.textPrimary,
          boxSizing: 'border-box',
          transition: 'background 0.2s ease, border-color 0.2s ease, color 0.2s ease',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div
          style={{
            height: 52,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 18px',
            borderBottom: `1px solid ${tokens.colors.borderSubtle}`,
            background: tokens.colors.bgCard,
            flexShrink: 0,
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: tokens.accentAlpha(0.2),
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: tokens.accentHex,
              }}
            >
              <LayoutGrid size={16} />
            </div>
            <div>
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: tokens.colors.textPrimary,
                  letterSpacing: '-0.01em',
                }}
              >
                Tools Catalog
              </span>
              <span
                style={{
                  fontSize: 11,
                  color: tokens.colors.textMuted,
                  marginLeft: 8,
                }}
              >
                All 47 utilities · 100% Free
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <SponsorButton variant="compact-pill" isDark={tokens.isDark} />

            <button
              onClick={onClose}
              title="Close"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: 'transparent',
                border: 'none',
                color: tokens.colors.textSecondary,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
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
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Top Pinned Filter Controls (Search + Category Filter Pills) */}
        <div
          style={{
            padding: '14px 20px 12px 20px',
            borderBottom: `1px solid ${tokens.colors.borderSubtle}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            flexShrink: 0,
            background: tokens.colors.bgCard,
          }}
        >
          {/* 1. Search Bar */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              width: '100%',
              flexShrink: 0,
            }}
          >
            <Search
              size={14}
              color={tokens.colors.textMuted}
              style={{ position: 'absolute', left: 12, pointerEvents: 'none' }}
            />
            <input
              type="text"
              placeholder="Search all 47 developer tools (⌘K)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              style={{
                width: '100%',
                background: tokens.colors.searchBg,
                border: `1px solid ${tokens.colors.border}`,
                borderRadius: 8,
                padding: '8px 32px 8px 34px',
                color: tokens.colors.textPrimary,
                fontSize: 12.5,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: 10,
                  background: 'transparent',
                  border: 'none',
                  color: tokens.colors.textSecondary,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: 2,
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* 2. Category Filter Pills */}
          <div
            className="auzaar-custom-scrollbar"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              overflowX: 'auto',
              overflowY: 'hidden',
              paddingBottom: 2,
              flexShrink: 0,
              minHeight: 32,
              scrollbarWidth: 'none',
            }}
          >
            {/* All Tab */}
            <button
              onClick={() => setSelectedCategory('All')}
              style={{
                background: selectedCategory === 'All' ? tokens.accentAlpha(0.22) : tokens.colors.hoverBg,
                border: selectedCategory === 'All' ? `1px solid ${tokens.accentHex}` : `1px solid ${tokens.colors.border}`,
                color: selectedCategory === 'All' ? tokens.accentHex : tokens.colors.textSecondary,
                padding: '5px 12px',
                borderRadius: 6,
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                height: 28,
                display: 'inline-flex',
                alignItems: 'center',
                transition: 'all 0.12s ease',
              }}
            >
              All ({TOOLBOX_TOOLS.length})
            </button>

            {/* Pinned Tab */}
            <button
              onClick={() => setSelectedCategory('📌 Pinned')}
              style={{
                background: selectedCategory === '📌 Pinned' ? tokens.accentAlpha(0.22) : tokens.colors.hoverBg,
                border: selectedCategory === '📌 Pinned' ? `1px solid ${tokens.accentHex}` : `1px solid ${tokens.colors.border}`,
                color: selectedCategory === '📌 Pinned' ? tokens.accentHex : tokens.colors.textSecondary,
                padding: '5px 12px',
                borderRadius: 6,
                fontSize: 11.5,
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                height: 28,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.12s ease',
              }}
            >
              <Pin size={11} style={{ transform: 'rotate(45deg)' }} />
              Pinned ({pinnedToolIds.length})
            </button>

            {/* Use-Case Categories */}
            {USE_CASE_CATEGORIES.map((cat) => {
              const isSelected = selectedCategory === cat;
              const count = TOOLBOX_TOOLS.filter((t) => (t.useCaseCategory || 'Developer Tools') === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    background: isSelected ? tokens.accentAlpha(0.22) : tokens.colors.hoverBg,
                    border: isSelected ? `1px solid ${tokens.accentHex}` : `1px solid ${tokens.colors.border}`,
                    color: isSelected ? tokens.accentHex : tokens.colors.textSecondary,
                    padding: '5px 12px',
                    borderRadius: 6,
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    height: 28,
                    display: 'inline-flex',
                    alignItems: 'center',
                    transition: 'all 0.12s ease',
                  }}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content (Tools List) */}
        <div
          className="auzaar-custom-scrollbar"
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* Pinned Tools Dedicated Section (Visible on 'All' or '📌 Pinned' view) */}
          {(selectedCategory === 'All' || selectedCategory === '📌 Pinned') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '4px 2px',
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: tokens.accentHex,
                  letterSpacing: '0.06em',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Pin size={12} style={{ transform: 'rotate(45deg)', color: tokens.accentHex }} />
                  <span>Pinned Tools</span>
                  <span
                    style={{
                      fontSize: 10,
                      background: tokens.accentAlpha(0.2),
                      color: tokens.accentHex,
                      padding: '1px 5px',
                      borderRadius: 4,
                      fontWeight: 600,
                    }}
                  >
                    {matchingPinnedTools.length}
                  </span>
                </div>
                {pinnedToolIds.length > 0 && selectedCategory === 'All' && (
                  <span style={{ fontSize: 10, color: tokens.colors.textMuted, textTransform: 'none', fontWeight: 400 }}>
                    Quick Access
                  </span>
                )}
              </div>

              {matchingPinnedTools.length === 0 ? (
                <div
                  style={{
                    background: tokens.colors.bgSubCard,
                    border: `1px dashed ${tokens.colors.border}`,
                    borderRadius: 10,
                    padding: '14px 12px',
                    textAlign: 'center',
                    color: tokens.colors.textMuted,
                    fontSize: 11.5,
                  }}
                >
                  {searchQuery
                    ? 'No pinned tools match your search.'
                    : 'No pinned tools yet. Click the pin icon on any tool card for quick access.'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {matchingPinnedTools.map((tool) => (
                    <ToolCard
                      key={`pinned-${tool.id}`}
                      tool={tool}
                      isActive={tool.id === activeToolId}
                      isPinned={true}
                      onSelectTool={() => {
                        onSelectTool(tool.id);
                        onClose();
                      }}
                      onTogglePin={(e) => handleTogglePin(e, tool.id)}
                    />
                  ))}
                </div>
              )}

              {/* Separator between Pinned Tools and All Categories */}
              {selectedCategory === 'All' && (
                <div
                  style={{
                    height: 1,
                    background: tokens.colors.borderSubtle,
                    margin: '8px 0',
                    flexShrink: 0,
                  }}
                />
              )}
            </div>
          )}

          {/* Categorized Tools Sections (Visible when viewing 'All' or specific categories) */}
          {selectedCategory !== '📌 Pinned' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {USE_CASE_CATEGORIES.map((cat) => {
                const tools = toolsByCategory.get(cat) || [];
                if (tools.length === 0) return null;
                const CategoryIcon = CATEGORY_ICONS[cat] || Bookmark;
                const isCollapsed = Boolean(collapsedCategories[cat]);

                return (
                  <div key={cat} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {/* Category Header with Collapse Toggle */}
                    <button
                      onClick={() => toggleCategoryCollapse(cat)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '6px 8px',
                        borderRadius: 8,
                        background: tokens.colors.hoverBg,
                        border: `1px solid ${tokens.colors.borderSubtle}`,
                        color: tokens.colors.textPrimary,
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.12s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <CategoryIcon size={13} color={tokens.colors.textSecondary} />
                        <span>{cat}</span>
                        <span
                          style={{
                            fontSize: 10,
                            background: tokens.accentAlpha(0.16),
                            color: tokens.accentHex,
                            padding: '1px 6px',
                            borderRadius: 4,
                            fontWeight: 600,
                          }}
                        >
                          {tools.length}
                        </span>
                      </div>
                      {isCollapsed ? (
                        <ChevronRight size={13} color={tokens.colors.textMuted} />
                      ) : (
                        <ChevronDown size={13} color={tokens.colors.textMuted} />
                      )}
                    </button>

                    {/* Category Tool Cards */}
                    {!isCollapsed && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {tools.map((tool) => (
                          <ToolCard
                            key={tool.id}
                            tool={tool}
                            isActive={tool.id === activeToolId}
                            isPinned={pinnedToolIds.includes(tool.id)}
                            onSelectTool={() => {
                              onSelectTool(tool.id);
                              onClose();
                            }}
                            onTogglePin={(e) => handleTogglePin(e, tool.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Empty Search State */}
          {filteredTools.length === 0 && (
            <div
              style={{
                padding: '36px 16px',
                textAlign: 'center',
                color: tokens.colors.textMuted,
                fontSize: 12,
                background: tokens.colors.bgSubCard,
                borderRadius: 12,
                border: `1px dashed ${tokens.colors.border}`,
              }}
            >
              No tools found matching "{searchQuery}".
              <div style={{ marginTop: 8 }}>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                  }}
                  style={{
                    background: tokens.accentAlpha(0.18),
                    border: `1px solid ${tokens.accentAlpha(0.35)}`,
                    color: tokens.accentHex,
                    borderRadius: 6,
                    padding: '4px 10px',
                    fontSize: 11,
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Clear filter
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    getShadowRootMount()
  );
};

interface ToolCardProps {
  tool: ToolBoxTool;
  isActive: boolean;
  isPinned: boolean;
  onSelectTool: () => void;
  onTogglePin: (e: React.MouseEvent) => void;
}

const ToolCard: React.FC<ToolCardProps> = ({
  tool,
  isActive,
  isPinned,
  onSelectTool,
  onTogglePin,
}) => {
  const { tokens } = usePreferences();
  const IconComp = getToolIcon(tool.id);
  const isEnabled = tool.status === 'active';
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onClick={() => {
        if (isEnabled) onSelectTool();
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 12px',
        background: isActive
          ? tokens.accentAlpha(0.18)
          : isHovered
          ? tokens.colors.hoverBg
          : tokens.colors.bgSubCard,
        border: isActive
          ? `1px solid ${tokens.accentAlpha(0.45)}`
          : isHovered
          ? `1px solid ${tokens.colors.border}`
          : `1px solid ${tokens.colors.borderSubtle}`,
        borderRadius: 10,
        cursor: isEnabled ? 'pointer' : 'default',
        transition: 'all 0.14s ease',
        position: 'relative',
        flexShrink: 0,
      }}
    >
      {/* Standardized Icon Container */}
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 9,
          backgroundColor: `${tool.accentColor}18`,
          border: `1px solid ${tool.accentColor}33`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: tool.accentColor,
          flexShrink: 0,
        }}
      >
        <IconComp size={17} strokeWidth={1.85} color={tool.accentColor} />
      </div>

      {/* Tool Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <span style={{ fontWeight: 600, fontSize: 12.5, color: tokens.colors.textPrimary }}>
            {tool.name}
          </span>
          {tool.badge && (
            <span
              style={{
                background: tokens.accentAlpha(0.18),
                color: tokens.accentHex,
                border: `1px solid ${tokens.accentAlpha(0.3)}`,
                fontSize: 9.5,
                fontWeight: 600,
                padding: '0 5px',
                borderRadius: 4,
              }}
            >
              {tool.badge}
            </span>
          )}
          {tool.shortcut && (
            <span
              style={{
                marginLeft: 'auto',
                fontSize: 10,
                color: tokens.colors.textMuted,
                fontFamily: 'monospace',
                background: tokens.colors.hoverBg,
                padding: '1px 5px',
                borderRadius: 4,
                border: `1px solid ${tokens.colors.borderSubtle}`,
                marginRight: 6,
              }}
            >
              {tool.shortcut}
            </span>
          )}
        </div>

        <div
          style={{
            fontSize: 11,
            color: tokens.colors.textSecondary,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {tool.description}
        </div>
      </div>

      {/* Pin Button & Active Indicator */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <button
          onClick={onTogglePin}
          title={isPinned ? 'Unpin tool' : 'Pin tool to top'}
          style={{
            background: isPinned
              ? tokens.accentAlpha(0.22)
              : isHovered
              ? tokens.colors.hoverBg
              : 'transparent',
            border: isPinned ? `1px solid ${tokens.accentAlpha(0.4)}` : 'none',
            borderRadius: 6,
            width: 26,
            height: 26,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isPinned ? tokens.accentHex : tokens.colors.textMuted,
            cursor: 'pointer',
            transition: 'all 0.12s ease',
            opacity: isPinned || isHovered ? 1 : 0.3,
          }}
        >
          <Pin
            size={13}
            fill={isPinned ? tokens.accentHex : 'none'}
            style={{ transform: 'rotate(45deg)' }}
          />
        </button>

        {isActive && (
          <CheckCircle2 size={16} color={tokens.accentHex} style={{ flexShrink: 0 }} />
        )}
      </div>
    </div>
  );
};
