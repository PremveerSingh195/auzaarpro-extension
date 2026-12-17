import React, { useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Layers,
  Search,
  Pin,
  X,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { TOOLBOX_TOOLS, USE_CASE_CATEGORIES } from '../tools/registry';
import { ToolBoxTool } from '../tools/types';
import { getToolIcon } from '../tools/toolIcons';
import {
  getPinnedToolsSync,
  togglePinTool,
  subscribeToPinnedTools,
} from '../tools/pinManager';
import { SponsorButton } from '../shell/SponsorButton';
import './popup.css';

export const Popup: React.FC = () => {
  const [currentTabDomain, setCurrentTabDomain] = useState<string>('');
  const [currentTabUrl, setCurrentTabUrl] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [pinnedToolIds, setPinnedToolIds] = useState<string[]>(getPinnedToolsSync);

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab?.url) {
        setCurrentTabUrl(activeTab.url);
        try {
          const url = new URL(activeTab.url);
          setCurrentTabDomain(url.hostname);
        } catch {
          setCurrentTabDomain('Active Tab');
        }
      }
    });

    return subscribeToPinnedTools((updated) => {
      setPinnedToolIds(updated);
    });
  }, []);

  // Send message to toggle sidebar toolbar on page
  const handleToggleSidebar = () => {
    chrome.runtime.sendMessage({ type: 'TOGGLE_SHELL_ACTIVE_TAB' });
    window.close();
  };

  // Launch a specific tool in the current tab
  const handleLaunchTool = (toolId: string) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (tab?.id) {
        chrome.tabs.sendMessage(tab.id, {
          type: 'OPEN_TOOL',
          toolId,
          url: currentTabUrl || tab.url,
        });
      }
    });
    window.close();
  };

  // Toggle pinning
  const handleTogglePin = async (e: React.MouseEvent, toolId: string) => {
    e.stopPropagation();
    const updated = await togglePinTool(toolId);
    setPinnedToolIds(updated);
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
        toolCat.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory, pinnedToolIds]);

  // Pinned tools matching search query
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
    <div className="popup-container" style={{ width: 340, maxHeight: 560, display: 'flex', flexDirection: 'column' }}>
      {/* 1. Header */}
      <div className="popup-header">
        <div className="popup-logo-wrap">
          <img className="popup-logo" src="icons/icon48.png" alt="Auzaar Pro" />
          <div className="popup-brand">
            Auzaar Pro
            <span className="popup-badge">100% Free</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <SponsorButton
            variant="compact-pill"
            isDark={true}
            onAfterClick={() => window.close()}
          />
          <span style={{ fontSize: 11, color: '#64748b' }}>v1.2.4</span>
        </div>
      </div>

      {/* 2. Top Action & Search */}
      <div style={{ padding: '12px 14px 6px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Toggle Toolbar Button */}
        <button className="toggle-btn" onClick={handleToggleSidebar}>
          <Layers size={15} /> Open Toolbar on Page
        </button>

        {/* Search Input */}
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={13} color="#94a3b8" style={{ position: 'absolute', left: 10, pointerEvents: 'none' }} />
          <input
            type="text"
            placeholder="Search all 47 tools (⌘K)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 8,
              padding: '7px 28px 7px 30px',
              color: '#f8fafc',
              fontSize: 11.5,
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: 8,
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                padding: 2,
              }}
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div
          style={{
            display: 'flex',
            gap: 5,
            overflowX: 'auto',
            paddingBottom: 4,
            scrollbarWidth: 'none',
          }}
        >
          <button
            onClick={() => setSelectedCategory('All')}
            style={{
              background: selectedCategory === 'All' ? 'rgba(99, 102, 241, 0.25)' : 'rgba(255, 255, 255, 0.04)',
              border: selectedCategory === 'All' ? '1px solid #6366f1' : '1px solid rgba(255, 255, 255, 0.07)',
              color: selectedCategory === 'All' ? '#c7d2fe' : '#94a3b8',
              padding: '3px 8px',
              borderRadius: 6,
              fontSize: 10.5,
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            All ({TOOLBOX_TOOLS.length})
          </button>

          <button
            onClick={() => setSelectedCategory('📌 Pinned')}
            style={{
              background: selectedCategory === '📌 Pinned' ? 'rgba(99, 102, 241, 0.25)' : 'rgba(255, 255, 255, 0.04)',
              border: selectedCategory === '📌 Pinned' ? '1px solid #6366f1' : '1px solid rgba(255, 255, 255, 0.07)',
              color: selectedCategory === '📌 Pinned' ? '#c7d2fe' : '#94a3b8',
              padding: '3px 8px',
              borderRadius: 6,
              fontSize: 10.5,
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Pin size={10} style={{ transform: 'rotate(45deg)' }} />
            Pinned ({pinnedToolIds.length})
          </button>

          {USE_CASE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              style={{
                background: selectedCategory === cat ? 'rgba(99, 102, 241, 0.25)' : 'rgba(255, 255, 255, 0.04)',
                border: selectedCategory === cat ? '1px solid #6366f1' : '1px solid rgba(255, 255, 255, 0.07)',
                color: selectedCategory === cat ? '#c7d2fe' : '#94a3b8',
                padding: '3px 8px',
                borderRadius: 6,
                fontSize: 10.5,
                fontWeight: 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Main Scrollable Body */}
      <div
        className="popup-body"
        style={{
          flex: 1,
          overflowY: 'auto',
          maxHeight: 380,
          padding: '4px 14px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Dedicated Pinned Tools Section */}
        {(selectedCategory === 'All' || selectedCategory === '📌 Pinned') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 10.5,
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#818cf8',
                letterSpacing: '0.04em',
                padding: '2px 0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Pin size={11} style={{ transform: 'rotate(45deg)' }} />
                <span>Pinned Tools</span>
                <span style={{ fontSize: 9.5, background: 'rgba(99, 102, 241, 0.2)', padding: '0 4px', borderRadius: 4 }}>
                  {matchingPinnedTools.length}
                </span>
              </div>
              {selectedCategory === 'All' && (
                <span style={{ fontSize: 10, color: '#64748b', textTransform: 'none', fontWeight: 400 }}>
                  Quick Launch
                </span>
              )}
            </div>

            {matchingPinnedTools.length === 0 ? (
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px dashed rgba(255, 255, 255, 0.07)',
                  borderRadius: 8,
                  padding: '10px 8px',
                  textAlign: 'center',
                  color: '#64748b',
                  fontSize: 11,
                }}
              >
                No pinned tools yet. Click the pin icon on any tool card for quick access.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {matchingPinnedTools.map((tool) => (
                  <PopupToolCard
                    key={`pinned-${tool.id}`}
                    tool={tool}
                    isPinned={true}
                    onLaunch={() => handleLaunchTool(tool.id)}
                    onTogglePin={(e) => handleTogglePin(e, tool.id)}
                  />
                ))}
              </div>
            )}

            {selectedCategory === 'All' && (
              <div style={{ height: 1, background: 'rgba(255, 255, 255, 0.06)', margin: '4px 0' }} />
            )}
          </div>
        )}

        {/* All Other Tools List */}
        {selectedCategory !== '📌 Pinned' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#64748b',
                letterSpacing: '0.04em',
                padding: '2px 0',
              }}
            >
              {selectedCategory === 'All' ? 'All Tools' : selectedCategory} ({filteredTools.length})
            </div>

            {filteredTools.length === 0 ? (
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px dashed rgba(255, 255, 255, 0.07)',
                  borderRadius: 8,
                  padding: '16px 8px',
                  textAlign: 'center',
                  color: '#64748b',
                  fontSize: 11,
                }}
              >
                No tools found for "{searchQuery}".
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {filteredTools.map((tool) => (
                  <PopupToolCard
                    key={tool.id}
                    tool={tool}
                    isPinned={pinnedToolIds.includes(tool.id)}
                    onLaunch={() => handleLaunchTool(tool.id)}
                    onTogglePin={(e) => handleTogglePin(e, tool.id)}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. Footer */}
      <div className="popup-footer">
        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200 }}>
          {currentTabDomain || 'Active Browser Tab'}
        </div>
        <div>⌘+Shift+A</div>
      </div>
    </div>
  );
};

interface PopupToolCardProps {
  tool: ToolBoxTool;
  isPinned: boolean;
  onLaunch: () => void;
  onTogglePin: (e: React.MouseEvent) => void;
}

const PopupToolCard: React.FC<PopupToolCardProps> = ({
  tool,
  isPinned,
  onLaunch,
  onTogglePin,
}) => {
  const IconComp = getToolIcon(tool.id);
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onClick={onLaunch}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="quick-action-card"
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        padding: '8px 9px',
        cursor: 'pointer',
      }}
    >
      <div className="quick-action-title" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: 6,
              backgroundColor: `${tool.accentColor}18`,
              border: `1px solid ${tool.accentColor}33`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: tool.accentColor,
              flexShrink: 0,
            }}
          >
            <IconComp size={12} strokeWidth={1.9} color={tool.accentColor} />
          </div>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {tool.name}
          </span>
        </div>

        {/* Pin Button */}
        <button
          onClick={onTogglePin}
          title={isPinned ? 'Unpin tool' : 'Pin tool'}
          style={{
            background: 'transparent',
            border: 'none',
            padding: '1px 3px',
            color: isPinned ? '#818cf8' : '#64748b',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            opacity: isPinned || isHovered ? 1 : 0.2,
            transition: 'all 0.12s ease',
          }}
        >
          <Pin
            size={11}
            fill={isPinned ? '#818cf8' : 'none'}
            style={{ transform: 'rotate(45deg)' }}
          />
        </button>
      </div>

      <div
        className="quick-action-desc"
        style={{
          fontSize: 10,
          color: '#94a3b8',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          paddingTop: 1,
        }}
      >
        {tool.description}
      </div>
    </div>
  );
};

const root = document.getElementById('popup-root');
if (root) {
  createRoot(root).render(<Popup />);
}
