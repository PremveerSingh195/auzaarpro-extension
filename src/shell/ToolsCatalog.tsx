import React, { useState } from 'react';
import { Search, Sparkles, Camera, Eye, Ruler, Type, Palette, HardDrive, Cpu, Video, CheckCircle2, Gauge, Layers } from 'lucide-react';
import { TOOLBOX_TOOLS } from '../tools/registry';
import { ToolBoxTool, ToolCategory } from '../tools/types';
import { ListFontsIcon } from '../tools/list-fonts';
import { RulerMeasureIcon } from '../tools/ruler-measure';
import { UrlOpenerIcon } from '../tools/url-opener';
import { CookieEditorIcon } from '../tools/cookie-editor';
import { ColorPaletteIcon } from '../tools/color-palette';
import { ExportElementIcon } from '../tools/export-element';
import { SiteStackIcon } from '../tools/site-stack';
import { PageSpeedIcon } from '../tools/page-speed';
import { WebScrapeIcon } from '../tools/web-scrape';
import { CssInspectorIcon } from '../tools/css-inspector';
import { LayoutToolsIcon } from '../tools/layout-tools';
import { AccessibilityIcon } from '../tools/accessibility';
import { AiAssistantIcon } from '../tools/ai-assistant';
import { FontChangerIcon } from '../tools/font-changer';
import { PatternBackgroundIcon } from '../tools/pattern-background';
import { DarkModeIcon } from '../tools/dark-mode';
import { CodeInjectionIcon } from '../tools/code-injection';
import { LiveTextEditorIcon } from '../tools/live-text-editor';

interface ToolsCatalogProps {
  activeToolId: string;
  onSelectTool: (toolId: string) => void;
  onClose: () => void;
}

export const ToolsCatalog: React.FC<ToolsCatalogProps> = ({
  activeToolId,
  onSelectTool,
  onClose,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Capture', 'Design', 'Inspect', 'Productivity'];

  const filteredTools = TOOLBOX_TOOLS.filter((t) => {
    const matchesCat = selectedCategory === 'All' || t.category === selectedCategory;
    const matchesQuery =
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const getToolIcon = (id: string) => {
    switch (id) {
      case 'live-text-editor':
        return LiveTextEditorIcon;
      case 'code-injection':
        return CodeInjectionIcon;
      case 'dark-mode':
        return DarkModeIcon;
      case 'pattern-background':
        return PatternBackgroundIcon;
      case 'font-changer':
        return FontChangerIcon;
      case 'cookie-editor':
        return CookieEditorIcon;
      case 'url-opener':
        return UrlOpenerIcon;
      case 'ruler-measure':
        return RulerMeasureIcon;
      case 'list-fonts':
        return ListFontsIcon;
      case 'color-palette':
        return ColorPaletteIcon;
      case 'export-element':
        return ExportElementIcon;
      case 'site-stack':
      case 'tech-stack':
        return SiteStackIcon;
      case 'page-speed':
        return PageSpeedIcon;
      case 'web-scrape':
        return WebScrapeIcon;
      case 'screenshot':
        return Camera;
      case 'screen-recorder':
        return Video;
      case 'color-picker':
        return Palette;
      case 'font-inspector':
        return Type;
      case 'ai-assistant':
        return AiAssistantIcon;
      case 'accessibility':
        return AccessibilityIcon;
      case 'layout-tools':
        return LayoutToolsIcon;
      case 'css-inspector':
        return CssInspectorIcon;
      case 'page-ruler':
        return Ruler;
      case 'element-exporter':
        return Sparkles;
      case 'storage-editor':
        return HardDrive;
      case 'seo-meta':
        return Search;
      case 'speed-test':
        return Gauge;
      default:
        return Sparkles;
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Search Input */}
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Search
          size={14}
          color="#64748b"
          style={{ position: 'absolute', left: 12, pointerEvents: 'none' }}
        />
        <input
          type="text"
          placeholder="Search all developer tools (⌘K)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: '100%',
            background: 'rgba(0, 0, 0, 0.35)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 8,
            padding: '8px 12px 8px 34px',
            color: '#f8fafc',
            fontSize: 12,
            outline: 'none',
          }}
        />
      </div>

      {/* Categories Filter Tabs */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            style={{
              background: selectedCategory === cat ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255,255,255,0.03)',
              border: selectedCategory === cat ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.06)',
              color: selectedCategory === cat ? '#c7d2fe' : '#94a3b8',
              padding: '4px 10px',
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Tools Grid */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filteredTools.map((tool) => {
          const IconComp = getToolIcon(tool.id);
          const isActive = tool.id === activeToolId;
          const isEnabled = tool.status === 'active';

          return (
            <div
              key={tool.id}
              onClick={() => {
                if (isEnabled) {
                  onSelectTool(tool.id);
                  onClose();
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '12px 14px',
                background: isActive
                  ? 'rgba(99, 102, 241, 0.12)'
                  : 'rgba(255, 255, 255, 0.03)',
                border: isActive
                  ? '1px solid rgba(99, 102, 241, 0.4)'
                  : '1px solid rgba(255, 255, 255, 0.06)',
                borderRadius: 12,
                cursor: isEnabled ? 'pointer' : 'default',
                transition: 'all 0.15s ease',
                opacity: isEnabled ? 1 : 0.75,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: `${tool.accentColor}1a`,
                  border: `1px solid ${tool.accentColor}33`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: tool.accentColor,
                  flexShrink: 0,
                }}
              >
                <IconComp size={18} strokeWidth={1.85} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <span style={{ fontWeight: 600, fontSize: 13, color: '#f8fafc' }}>
                    {tool.name}
                  </span>
                  {isEnabled ? (
                    <span
                      style={{
                        background: 'rgba(16, 185, 129, 0.15)',
                        color: '#34d399',
                        border: '1px solid rgba(16, 185, 129, 0.3)',
                        fontSize: 10,
                        fontWeight: 600,
                        padding: '1px 6px',
                        borderRadius: 4,
                      }}
                    >
                      Active
                    </span>
                  ) : (
                    <span
                      style={{
                        background: 'rgba(255, 255, 255, 0.06)',
                        color: '#94a3b8',
                        fontSize: 10,
                        padding: '1px 6px',
                        borderRadius: 4,
                      }}
                    >
                      Soon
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

              {isActive && (
                <CheckCircle2 size={16} color="#6366f1" style={{ flexShrink: 0 }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
