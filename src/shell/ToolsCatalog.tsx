import React, { useState, useEffect, useMemo } from 'react';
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
} from 'lucide-react';
import { TOOLBOX_TOOLS, USE_CASE_CATEGORIES } from '../tools/registry';
import { ToolBoxTool, UseCaseCategory } from '../tools/types';
import { getToolIcon } from '../tools/toolIcons';
import {
  getPinnedToolsSync,
  togglePinTool,
  subscribeToPinnedTools,
} from '../tools/pinManager';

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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* 1. Search Bar */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Search
          size={14}
          color="#94a3b8"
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
            background: 'rgba(0, 0, 0, 0.35)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: 8,
            padding: '8px 32px 8px 34px',
            color: '#f8fafc',
            fontSize: 12,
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
              color: '#94a3b8',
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
          gap: 6,
          overflowX: 'auto',
          paddingBottom: 4,
          scrollbarWidth: 'none',
        }}
      >
        {/* All Tab */}
        <button
          onClick={() => setSelectedCategory('All')}
          style={{
            background: selectedCategory === 'All' ? 'rgba(99, 102, 241, 0.22)' : 'rgba(255,255,255,0.04)',
            border: selectedCategory === 'All' ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.06)',
            color: selectedCategory === 'All' ? '#c7d2fe' : '#94a3b8',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 500,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'all 0.12s ease',
          }}
        >
          All ({TOOLBOX_TOOLS.length})
        </button>

        {/* Pinned Tab */}
        <button
          onClick={() => setSelectedCategory('📌 Pinned')}
          style={{
            background: selectedCategory === '📌 Pinned' ? 'rgba(99, 102, 241, 0.22)' : 'rgba(255,255,255,0.04)',
            border: selectedCategory === '📌 Pinned' ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.06)',
            color: selectedCategory === '📌 Pinned' ? '#c7d2fe' : '#94a3b8',
            padding: '4px 10px',
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 500,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            display: 'flex',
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
                background: isSelected ? 'rgba(99, 102, 241, 0.22)' : 'rgba(255,255,255,0.04)',
                border: isSelected ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.06)',
                color: isSelected ? '#c7d2fe' : '#94a3b8',
                padding: '4px 10px',
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.12s ease',
              }}
            >
              {cat} ({count})
            </button>
          );
        })}
      </div>

      {/* 3. Pinned Tools Dedicated Section (Visible on 'All' or '📌 Pinned' view) */}
      {(selectedCategory === 'All' || selectedCategory === '📌 Pinned') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '4px 2px',
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              color: '#818cf8',
              letterSpacing: '0.06em',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Pin size={12} style={{ transform: 'rotate(45deg)' }} />
              <span>Pinned Tools</span>
              <span
                style={{
                  fontSize: 10,
                  background: 'rgba(99, 102, 241, 0.2)',
                  color: '#a5b4fc',
                  padding: '1px 5px',
                  borderRadius: 4,
                  fontWeight: 600,
                }}
              >
                {matchingPinnedTools.length}
              </span>
            </div>
            {pinnedToolIds.length > 0 && selectedCategory === 'All' && (
              <span style={{ fontSize: 10, color: '#64748b', textTransform: 'none', fontWeight: 400 }}>
                Quick Access
              </span>
            )}
          </div>

          {matchingPinnedTools.length === 0 ? (
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.02)',
                border: '1px dashed rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                padding: '14px 12px',
                textAlign: 'center',
                color: '#64748b',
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
                background: 'rgba(255, 255, 255, 0.08)',
                margin: '8px 0',
              }}
            />
          )}
        </div>
      )}

      {/* 4. Categorized Tools Sections (Visible when viewing 'All' or specific categories) */}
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
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid rgba(255, 255, 255, 0.04)',
                    color: '#cbd5e1',
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.12s ease',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <CategoryIcon size={13} color="#94a3b8" />
                    <span>{cat}</span>
                    <span
                      style={{
                        fontSize: 10,
                        background: 'rgba(255, 255, 255, 0.06)',
                        color: '#94a3b8',
                        padding: '1px 6px',
                        borderRadius: 4,
                        fontWeight: 500,
                      }}
                    >
                      {tools.length}
                    </span>
                  </div>
                  {isCollapsed ? (
                    <ChevronRight size={13} color="#64748b" />
                  ) : (
                    <ChevronDown size={13} color="#64748b" />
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

      {/* 5. Empty Search State */}
      {filteredTools.length === 0 && (
        <div
          style={{
            padding: '36px 16px',
            textAlign: 'center',
            color: '#64748b',
            fontSize: 12,
            background: 'rgba(255, 255, 255, 0.02)',
            borderRadius: 12,
            border: '1px dashed rgba(255, 255, 255, 0.08)',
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
                background: 'rgba(99, 102, 241, 0.15)',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                color: '#818cf8',
                borderRadius: 6,
                padding: '4px 10px',
                fontSize: 11,
                cursor: 'pointer',
              }}
            >
              Clear filter
            </button>
          </div>
        </div>
      )}
    </div>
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
          ? 'rgba(99, 102, 241, 0.14)'
          : isHovered
          ? 'rgba(255, 255, 255, 0.05)'
          : 'rgba(255, 255, 255, 0.025)',
        border: isActive
          ? '1px solid rgba(99, 102, 241, 0.45)'
          : isHovered
          ? '1px solid rgba(255, 255, 255, 0.12)'
          : '1px solid rgba(255, 255, 255, 0.06)',
        borderRadius: 10,
        cursor: isEnabled ? 'pointer' : 'default',
        transition: 'all 0.14s ease',
        position: 'relative',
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
          <span style={{ fontWeight: 600, fontSize: 12.5, color: '#f8fafc' }}>
            {tool.name}
          </span>
          {tool.badge && (
            <span
              style={{
                background: 'rgba(99, 102, 241, 0.18)',
                color: '#a5b4fc',
                border: '1px solid rgba(99, 102, 241, 0.3)',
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
                color: '#64748b',
                fontFamily: 'monospace',
                background: 'rgba(255, 255, 255, 0.04)',
                padding: '1px 5px',
                borderRadius: 4,
                border: '1px solid rgba(255, 255, 255, 0.06)',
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
            color: '#94a3b8',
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
              ? 'rgba(99, 102, 241, 0.2)'
              : isHovered
              ? 'rgba(255, 255, 255, 0.08)'
              : 'transparent',
            border: isPinned ? '1px solid rgba(99, 102, 241, 0.4)' : 'none',
            borderRadius: 6,
            width: 26,
            height: 26,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isPinned ? '#818cf8' : '#64748b',
            cursor: 'pointer',
            transition: 'all 0.12s ease',
            opacity: isPinned || isHovered ? 1 : 0.3,
          }}
        >
          <Pin
            size={13}
            fill={isPinned ? '#818cf8' : 'none'}
            style={{ transform: 'rotate(45deg)' }}
          />
        </button>

        {isActive && (
          <CheckCircle2 size={16} color="#6366f1" style={{ flexShrink: 0 }} />
        )}
      </div>
    </div>
  );
};
