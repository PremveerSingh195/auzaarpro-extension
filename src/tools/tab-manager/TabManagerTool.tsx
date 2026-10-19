import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Pin,
  X,
  Search,
  RotateCw,
  Plus,
  Copy,
  ChevronDown,
  ExternalLink,
  Trash2,
  Globe,
  Volume2,
  VolumeX,
  CopyPlus,
  Check,
  AlertCircle,
  Layers,
  FolderKanban,
  MoreHorizontal,
} from 'lucide-react';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { TabManagerIcon } from './TabManagerIcon';
import {
  TabItem,
  TabFilterOptions,
  TabSortOption,
  WindowScope,
  CopyFormat,
} from './types';
import {
  extractDomain,
  filterTabs,
  sortTabs,
  identifyDuplicateUrls,
  groupTabsByDomain,
  formatTabExport,
  calculateTabStats,
  getFaviconUrl,
} from './tabManagerEngine';

interface TabManagerToolProps {
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const TabManagerTool: React.FC<TabManagerToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [tabs, setTabs] = useState<TabItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [windowScope, setWindowScope] = useState<WindowScope>('all');
  const [pinnedOnly, setPinnedOnly] = useState<boolean>(false);
  const [audibleOnly, setAudibleOnly] = useState<boolean>(false);
  const [dedupeUrls, setDedupeUrls] = useState<boolean>(false);
  const [sortOption, setSortOption] = useState<TabSortOption>('tab-order');
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Copy dropdown menu state & feedback toast
  const [isCopyDropdownOpen, setIsCopyDropdownOpen] = useState<boolean>(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // Bulk delete confirmation state
  const [confirmDeleteCount, setConfirmDeleteCount] = useState<number | null>(null);

  // Fallback image error tracker per tab
  const [failedFavicons, setFailedFavicons] = useState<Set<number>>(new Set());

  // More menu state
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState<boolean>(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const copyMenuRef = useRef<HTMLDivElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // Load tabs from background service worker
  const fetchTabs = useCallback(() => {
    setLoading(true);
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage(
        { type: 'GET_ALL_TABS', windowScope },
        (res) => {
          if (chrome.runtime.lastError) {
            console.warn('[Auzaar Pro] Failed to load tabs:', chrome.runtime.lastError.message);
            setLoading(false);
            return;
          }
          if (res?.tabs) {
            const mappedTabs: TabItem[] = res.tabs.map((t: any) => ({
              ...t,
              domain: t.domain || extractDomain(t.url),
            }));
            setTabs(mappedTabs);
          }
          setLoading(false);
        }
      );
    } else {
      // Mock development fallback
      const mockTabs: TabItem[] = [
        {
          id: 1,
          windowId: 1,
          index: 0,
          title: 'The Hindu: Latest News today from India and the World, Breaking news, Top Headlines and Trending News Videos. | The Hindu',
          url: 'https://www.thehindu.com/',
          domain: 'thehindu.com',
          favIconUrl: 'https://www.thehindu.com/favicon.ico',
          active: false,
          pinned: false,
          isCurrentWindow: true,
        },
        {
          id: 2,
          windowId: 1,
          index: 1,
          title: 'Remove Chrome Extension Data',
          url: 'https://chatgpt.com/c/6ac5db60-8b6c-83ee-99ae-3ec34fcaa24c?src=history_search',
          domain: 'chatgpt.com',
          favIconUrl: 'https://chatgpt.com/favicon.ico',
          active: true,
          pinned: false,
          isCurrentWindow: true,
        },
        {
          id: 3,
          windowId: 1,
          index: 2,
          title: 'Extensions',
          url: 'chrome://extensions/',
          domain: 'extensions',
          active: false,
          pinned: false,
          isCurrentWindow: true,
        },
        {
          id: 4,
          windowId: 1,
          index: 3,
          title: 'Your Repositories',
          url: 'https://github.com/callsmasterofficial?tab=repositories',
          domain: 'github.com',
          favIconUrl: 'https://github.com/favicon.ico',
          active: false,
          pinned: false,
          isCurrentWindow: true,
        },
        {
          id: 5,
          windowId: 1,
          index: 4,
          title: 'morluto/rea: Reverse engineer anything with agents, from app behavior down to native binaries.',
          url: 'https://github.com/morluto/rea',
          domain: 'github.com',
          favIconUrl: 'https://github.com/favicon.ico',
          active: false,
          pinned: false,
          isCurrentWindow: true,
        },
      ];
      setTabs(mockTabs);
      setLoading(false);
    }
  }, [windowScope]);

  // Initial load and real-time tab event listener
  useEffect(() => {
    fetchTabs();

    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      const listener = (msg: any) => {
        if (msg?.type === 'TABS_CHANGED') {
          fetchTabs();
        }
      };
      chrome.runtime.onMessage.addListener(listener);
      return () => {
        chrome.runtime.onMessage.removeListener(listener);
      };
    }
  }, [fetchTabs]);

  // Auto focus search input on mount
  useEffect(() => {
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  }, []);

  // Keyboard escape listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteCount !== null) {
          setConfirmDeleteCount(null);
          return;
        }
        if (isCopyDropdownOpen) {
          setIsCopyDropdownOpen(false);
          return;
        }
        if (isMoreMenuOpen) {
          setIsMoreMenuOpen(false);
          return;
        }
        if (searchQuery) {
          setSearchQuery('');
          return;
        }
        if (selectedIds.size > 0) {
          setSelectedIds(new Set());
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmDeleteCount, isCopyDropdownOpen, isMoreMenuOpen, searchQuery, selectedIds.size, onClose]);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        copyMenuRef.current &&
        !copyMenuRef.current.contains(e.target as Node)
      ) {
        setIsCopyDropdownOpen(false);
      }
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target as Node)
      ) {
        setIsMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter & Sort
  const duplicateUrls = useMemo(() => identifyDuplicateUrls(tabs), [tabs]);

  const filterOptions: TabFilterOptions = useMemo(
    () => ({
      searchQuery,
      pinnedOnly,
      audibleOnly,
      dedupeUrls,
      windowScope,
    }),
    [searchQuery, pinnedOnly, audibleOnly, dedupeUrls, windowScope]
  );

  const filteredTabs = useMemo(() => {
    const filtered = filterTabs(tabs, filterOptions, duplicateUrls);
    return sortTabs(filtered, sortOption);
  }, [tabs, filterOptions, duplicateUrls, sortOption]);

  const stats = useMemo(
    () => calculateTabStats(tabs, filteredTabs, selectedIds),
    [tabs, filteredTabs, selectedIds]
  );

  // Grouped tabs when Domain sort is chosen
  const groupedTabs = useMemo(() => {
    if (sortOption === 'domain') {
      return groupTabsByDomain(filteredTabs);
    }
    return null;
  }, [filteredTabs, sortOption]);

  // Actions
  const handleSwitchTab = (tab: TabItem) => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({
        type: 'SWITCH_TAB',
        tabId: tab.id,
        windowId: tab.windowId,
      });
      // Optionally close tool after switching
      onClose();
    }
  };

  const handleCloseSingleTab = (e: React.MouseEvent, tabId: number) => {
    e.stopPropagation();
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'CLOSE_TABS', tabIds: [tabId] }, () => {
        setTabs((prev) => prev.filter((t) => t.id !== tabId));
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(tabId);
          return next;
        });
      });
    } else {
      setTabs((prev) => prev.filter((t) => t.id !== tabId));
    }
  };

  const handleDuplicateTab = (e: React.MouseEvent, tabId: number) => {
    e.stopPropagation();
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'DUPLICATE_TAB', tabId }, () => {
        fetchTabs();
      });
    }
  };

  const handleTogglePinTab = (e: React.MouseEvent, tab: TabItem) => {
    e.stopPropagation();
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage(
        { type: 'PIN_TAB', tabId: tab.id, pinned: !tab.pinned },
        () => {
          setTabs((prev) =>
            prev.map((t) => (t.id === tab.id ? { ...t, pinned: !t.pinned } : t))
          );
        }
      );
    } else {
      setTabs((prev) =>
        prev.map((t) => (t.id === tab.id ? { ...t, pinned: !t.pinned } : t))
      );
    }
  };

  const handleOpenNewTab = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'OPEN_TAB', url: 'chrome://newtab' }, () => {
        fetchTabs();
      });
    }
  };

  // Selection toggles
  const handleToggleSelectTab = (e: React.MouseEvent, tabId: number) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(tabId)) {
        next.delete(tabId);
      } else {
        next.add(tabId);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredTabs.length && filteredTabs.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredTabs.map((t) => t.id)));
    }
  };

  const handleInvertSelection = () => {
    setSelectedIds((prev) => {
      const next = new Set<number>();
      for (const t of filteredTabs) {
        if (!prev.has(t.id)) {
          next.add(t.id);
        }
      }
      return next;
    });
  };

  const handleClearSelection = () => {
    setSelectedIds(new Set());
  };

  const handleSelectDomain = (domainTabs: TabItem[]) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      const allSelected = domainTabs.every((t) => next.has(t.id));
      if (allSelected) {
        domainTabs.forEach((t) => next.delete(t.id));
      } else {
        domainTabs.forEach((t) => next.add(t.id));
      }
      return next;
    });
  };

  // Bulk actions
  const getTabsToActOn = (): TabItem[] => {
    if (selectedIds.size > 0) {
      return filteredTabs.filter((t) => selectedIds.has(t.id));
    }
    return filteredTabs;
  };

  const handleCopy = (format: CopyFormat) => {
    const targetTabs = getTabsToActOn();
    if (targetTabs.length === 0) return;

    const text = formatTabExport(targetTabs, format);
    navigator.clipboard.writeText(text);

    const formatLabels: Record<CopyFormat, string> = {
      markdown: 'Markdown',
      urls: 'URLs',
      titles: 'Titles',
      'title-url': 'Titles & URLs',
      json: 'JSON',
      html: 'HTML Links',
    };

    setCopyFeedback(`Copied ${targetTabs.length} tabs as ${formatLabels[format]}!`);
    setIsCopyDropdownOpen(false);
    setTimeout(() => setCopyFeedback(null), 2400);
  };

  const handleMoveToNewWindow = () => {
    const targetTabs = getTabsToActOn();
    if (targetTabs.length === 0) return;

    const ids = targetTabs.map((t) => t.id);
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'MOVE_TABS_TO_NEW_WINDOW', tabIds: ids }, () => {
        fetchTabs();
        setSelectedIds(new Set());
      });
    }
  };

  const handleRequestDelete = () => {
    const targetTabs = getTabsToActOn();
    if (targetTabs.length === 0) return;

    if (targetTabs.length === 1) {
      handleConfirmDelete([targetTabs[0].id]);
    } else {
      setConfirmDeleteCount(targetTabs.length);
    }
  };

  const handleConfirmDelete = (specificIds?: number[]) => {
    const ids = specificIds || getTabsToActOn().map((t) => t.id);
    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage({ type: 'CLOSE_TABS', tabIds: ids }, () => {
        setTabs((prev) => prev.filter((t) => !ids.includes(t.id)));
        setSelectedIds((prev) => {
          const next = new Set(prev);
          ids.forEach((id) => next.delete(id));
          return next;
        });
        setConfirmDeleteCount(null);
      });
    } else {
      setTabs((prev) => prev.filter((t) => !ids.includes(t.id)));
      setConfirmDeleteCount(null);
    }
  };

  const handleCloseOtherTabs = () => {
    const activeTab = tabs.find((t) => t.active) || tabs[0];
    if (!activeTab) return;

    if (typeof chrome !== 'undefined' && chrome.runtime?.sendMessage) {
      chrome.runtime.sendMessage(
        {
          type: 'CLOSE_OTHER_TABS',
          keepTabId: activeTab.id,
          windowScope,
        },
        () => {
          fetchTabs();
          setIsMoreMenuOpen(false);
        }
      );
    }
  };

  const handleSelectDuplicates = () => {
    const dupes = identifyDuplicateUrls(tabs);
    const seen = new Set<string>();
    const idsToSelect = new Set<number>();

    for (const tab of tabs) {
      const norm = tab.url ? tab.url.toLowerCase() : '';
      if (dupes.has(norm)) {
        if (seen.has(norm)) {
          idsToSelect.add(tab.id); // duplicate copies
        } else {
          seen.add(norm); // first copy
        }
      }
    }

    setSelectedIds(idsToSelect);
    setCopyFeedback(`Selected ${idsToSelect.size} duplicate copies!`);
    setTimeout(() => setCopyFeedback(null), 2500);
  };

  // Checkbox status for "Select all"
  const isAllSelected =
    filteredTabs.length > 0 && selectedIds.size === filteredTabs.length;
  const isPartiallySelected =
    selectedIds.size > 0 && selectedIds.size < filteredTabs.length;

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
      }}
      onClick={(e) => {
        if (!isPinned && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Modal Dialog Window Container */}
      <div
        style={{
          width: '95%',
          maxWidth: 1200,
          height: 'min(760px, calc(100vh - 48px))',
          background: '#141518',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 25px 65px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          boxSizing: 'border-box',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= 1. TOP HEADER BAR ================= */}
        <div
          style={{
            height: 48,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            flexShrink: 0,
            background: '#141518',
          }}
        >
          {/* Left: Tab Manager Icon & Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <TabManagerIcon size={18} stroke="#38bdf8" />
            <span
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: '#f8fafc',
                letterSpacing: '-0.01em',
              }}
            >
              Tab Manager
            </span>
          </div>

          {/* Right: Pin & Close Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin' : 'Pin'}
                style={{
                  background: isPinned ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                  border: isPinned ? '1px solid rgba(56, 189, 248, 0.35)' : 'none',
                  color: isPinned ? '#38bdf8' : '#94a3b8',
                  borderRadius: 6,
                  width: 28,
                  height: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Pin size={14} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
              </button>
            )}

            <button
              onClick={onClose}
              title="Close (Esc)"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                borderRadius: 6,
                width: 28,
                height: 28,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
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

        {/* ================= 2. CONTROLS HEADER AREA ================= */}
        <div
          style={{
            padding: '14px 18px 12px 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            background: '#16171b',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            flexShrink: 0,
          }}
        >
          {/* Row 1: Search Bar + Window Scope Toggle + Refresh + New Tab */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {/* Search Input Box */}
            <div
              style={{
                flex: 1,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <Search
                size={14}
                color="#64748b"
                style={{ position: 'absolute', left: 14, pointerEvents: 'none' }}
              />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search title, URL, or domain..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: '100%',
                  height: 38,
                  padding: '0 36px 0 38px',
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 20,
                  color: '#f8fafc',
                  fontSize: 13,
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.15s ease',
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.5)')}
                onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)')}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  title="Clear search"
                  style={{
                    position: 'absolute',
                    right: 12,
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 4,
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Window Scope Segmented Control: All windows | Current */}
            <div
              style={{
                display: 'flex',
                background: '#1c1d22',
                borderRadius: 20,
                padding: 3,
                border: '1px solid rgba(255, 255, 255, 0.06)',
                flexShrink: 0,
              }}
            >
              <button
                onClick={() => setWindowScope('all')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 16,
                  border: 'none',
                  background: windowScope === 'all' ? '#2c2d33' : 'transparent',
                  color: windowScope === 'all' ? '#ffffff' : '#94a3b8',
                  fontSize: 12,
                  fontWeight: windowScope === 'all' ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: windowScope === 'all' ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
                }}
              >
                All windows
              </button>

              <button
                onClick={() => setWindowScope('current')}
                style={{
                  padding: '6px 14px',
                  borderRadius: 16,
                  border: 'none',
                  background: windowScope === 'current' ? '#2c2d33' : 'transparent',
                  color: windowScope === 'current' ? '#ffffff' : '#94a3b8',
                  fontSize: 12,
                  fontWeight: windowScope === 'current' ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: windowScope === 'current' ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
                }}
              >
                Current
              </button>
            </div>

            {/* Refresh Button */}
            <button
              onClick={fetchTabs}
              title="Refresh tab list"
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = '#25272e';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = '#1c1d22';
              }}
            >
              <RotateCw size={14} className={loading ? 'auzaar-spin' : ''} />
            </button>

            {/* New Tab Button */}
            <button
              onClick={handleOpenNewTab}
              title="Open a new tab"
              style={{
                width: 36,
                height: 36,
                borderRadius: '50%',
                background: '#1c1d22',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#38bdf8';
                e.currentTarget.style.background = '#25272e';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = '#1c1d22';
              }}
            >
              <Plus size={16} />
            </button>
          </div>

          {/* Row 2: Filter Pills (Left) & Sort Controls (Right) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            {/* Left Filter Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {/* Pinned only */}
              <button
                onClick={() => setPinnedOnly((prev) => !prev)}
                style={{
                  height: 28,
                  padding: '0 12px',
                  borderRadius: 14,
                  background: pinnedOnly ? 'rgba(56, 189, 248, 0.15)' : '#1c1d22',
                  border: pinnedOnly
                    ? '1px solid rgba(56, 189, 248, 0.45)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  color: pinnedOnly ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  transition: 'all 0.15s ease',
                }}
              >
                <span>Pinned only</span>
                {stats.pinnedCount > 0 && (
                  <span
                    style={{
                      fontSize: 10,
                      opacity: 0.7,
                      background: pinnedOnly ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.08)',
                      padding: '1px 5px',
                      borderRadius: 10,
                    }}
                  >
                    {stats.pinnedCount}
                  </span>
                )}
              </button>

              {/* Audible */}
              <button
                onClick={() => setAudibleOnly((prev) => !prev)}
                style={{
                  height: 28,
                  padding: '0 12px',
                  borderRadius: 14,
                  background: audibleOnly ? 'rgba(56, 189, 248, 0.15)' : '#1c1d22',
                  border: audibleOnly
                    ? '1px solid rgba(56, 189, 248, 0.45)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  color: audibleOnly ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  transition: 'all 0.15s ease',
                }}
              >
                <Volume2 size={12} color={audibleOnly ? '#38bdf8' : '#64748b'} />
                <span>Audible</span>
                {stats.audibleCount > 0 && (
                  <span
                    style={{
                      fontSize: 10,
                      opacity: 0.7,
                      background: audibleOnly ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.08)',
                      padding: '1px 5px',
                      borderRadius: 10,
                    }}
                  >
                    {stats.audibleCount}
                  </span>
                )}
              </button>

              {/* Dedupe URLs */}
              <button
                onClick={() => setDedupeUrls((prev) => !prev)}
                style={{
                  height: 28,
                  padding: '0 12px',
                  borderRadius: 14,
                  background: dedupeUrls ? 'rgba(56, 189, 248, 0.15)' : '#1c1d22',
                  border: dedupeUrls
                    ? '1px solid rgba(56, 189, 248, 0.45)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  color: dedupeUrls ? '#ffffff' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  transition: 'all 0.15s ease',
                }}
              >
                <span>Dedupe URLs</span>
                {stats.duplicateCount > 0 && (
                  <span
                    style={{
                      fontSize: 10,
                      opacity: 0.7,
                      background: dedupeUrls ? 'rgba(56, 189, 248, 0.25)' : 'rgba(255, 255, 255, 0.08)',
                      padding: '1px 5px',
                      borderRadius: 10,
                      color: stats.duplicateCount > 0 ? '#38bdf8' : 'inherit',
                    }}
                  >
                    {stats.duplicateCount}
                  </span>
                )}
              </button>

              {stats.duplicateCount > 0 && (
                <button
                  onClick={handleSelectDuplicates}
                  title="Select all duplicate tab copies keeping the first"
                  style={{
                    height: 28,
                    padding: '0 10px',
                    borderRadius: 14,
                    background: 'transparent',
                    border: '1px dashed rgba(56, 189, 248, 0.35)',
                    color: '#38bdf8',
                    fontSize: 11,
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <span>Select copies</span>
                </button>
              )}
            </div>

            {/* Right Sort Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>Sort</span>

              <div
                style={{
                  display: 'flex',
                  background: '#1c1d22',
                  borderRadius: 16,
                  padding: 2,
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                }}
              >
                <button
                  onClick={() => setSortOption('tab-order')}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 14,
                    border: 'none',
                    background: sortOption === 'tab-order' ? '#2c2d33' : 'transparent',
                    color: sortOption === 'tab-order' ? '#f8fafc' : '#94a3b8',
                    fontSize: 12,
                    fontWeight: sortOption === 'tab-order' ? 600 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Tab order
                </button>

                <button
                  onClick={() => setSortOption('domain')}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 14,
                    border: 'none',
                    background: sortOption === 'domain' ? '#2c2d33' : 'transparent',
                    color: sortOption === 'domain' ? '#f8fafc' : '#94a3b8',
                    fontSize: 12,
                    fontWeight: sortOption === 'domain' ? 600 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Domain
                </button>

                <button
                  onClick={() => setSortOption('title')}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 14,
                    border: 'none',
                    background: sortOption === 'title' ? '#2c2d33' : 'transparent',
                    color: sortOption === 'title' ? '#f8fafc' : '#94a3b8',
                    fontSize: 12,
                    fontWeight: sortOption === 'title' ? 600 : 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  Title
                </button>
              </div>
            </div>
          </div>

          {/* Row 3: Selection / Bulk Actions Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              paddingTop: 4,
            }}
          >
            {/* Left: Checkbox + Selection Status + Invert + Clear */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {/* Checkbox */}
              <div
                onClick={handleSelectAll}
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 4,
                  border: isAllSelected || isPartiallySelected
                    ? '1.5px solid #3b82f6'
                    : '1.5px solid rgba(255, 255, 255, 0.25)',
                  background: isAllSelected
                    ? '#3b82f6'
                    : isPartiallySelected
                    ? '#1d4ed8'
                    : 'rgba(255, 255, 255, 0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
              >
                {isAllSelected && <Check size={12} color="#ffffff" strokeWidth={3} />}
                {isPartiallySelected && (
                  <div style={{ width: 8, height: 2, background: '#ffffff', borderRadius: 1 }} />
                )}
              </div>

              {/* Label & Counts */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <span
                  style={{
                    fontWeight: selectedIds.size > 0 ? 600 : 500,
                    color: selectedIds.size > 0 ? '#f8fafc' : '#cbd5e1',
                  }}
                >
                  {selectedIds.size > 0
                    ? `${selectedIds.size} selected`
                    : 'Select all'}
                </span>

                <span style={{ color: '#64748b' }}>
                  {filteredTabs.length} / {tabs.length} tabs
                </span>

                <button
                  onClick={handleInvertSelection}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    fontSize: 12,
                    cursor: 'pointer',
                    padding: '0 4px',
                    transition: 'color 0.12s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#94a3b8')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                >
                  Invert
                </button>

                <button
                  onClick={handleClearSelection}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#64748b',
                    fontSize: 12,
                    cursor: 'pointer',
                    padding: '0 4px',
                    transition: 'color 0.12s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#94a3b8')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Right: Bulk Action Controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, position: 'relative' }}>
              {/* Copy Feedback Toast */}
              {copyFeedback && (
                <div
                  style={{
                    position: 'absolute',
                    right: '100%',
                    marginRight: 12,
                    whiteSpace: 'nowrap',
                    background: '#22c55e',
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 6,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    animation: 'auzaar-fade-in 0.15s ease',
                  }}
                >
                  <Check size={12} strokeWidth={3} />
                  <span>{copyFeedback}</span>
                </div>
              )}

              {/* Copy Markdown Split Button */}
              <div
                ref={copyMenuRef}
                style={{
                  position: 'relative',
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: '#1c1d22',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 16,
                  overflow: 'visible',
                }}
              >
                <button
                  onClick={() => handleCopy('markdown')}
                  title="Copy tabs as Markdown [Title](URL)"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 12px 5px 12px',
                    background: 'transparent',
                    border: 'none',
                    color: '#f8fafc',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#25272e')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <Copy size={13} color="#94a3b8" />
                  <span>Copy Markdown</span>
                </button>

                <div style={{ width: 1, height: 16, background: 'rgba(255, 255, 255, 0.1)' }} />

                <button
                  onClick={() => setIsCopyDropdownOpen((prev) => !prev)}
                  title="More copy formats"
                  style={{
                    padding: '5px 8px',
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#25272e')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <ChevronDown size={13} />
                </button>

                {/* Dropdown Menu */}
                {isCopyDropdownOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      right: 0,
                      width: 200,
                      background: '#1c1d22',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 10,
                      padding: 5,
                      boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                      zIndex: 100,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <button
                      onClick={() => handleCopy('markdown')}
                      style={{
                        padding: '7px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        color: '#f8fafc',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2b32')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      Markdown ([Title](URL))
                    </button>
                    <button
                      onClick={() => handleCopy('urls')}
                      style={{
                        padding: '7px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        color: '#f8fafc',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2b32')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      URLs only
                    </button>
                    <button
                      onClick={() => handleCopy('titles')}
                      style={{
                        padding: '7px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        color: '#f8fafc',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2b32')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      Titles only
                    </button>
                    <button
                      onClick={() => handleCopy('title-url')}
                      style={{
                        padding: '7px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        color: '#f8fafc',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2b32')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      Title + URL
                    </button>
                    <button
                      onClick={() => handleCopy('json')}
                      style={{
                        padding: '7px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        color: '#f8fafc',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2b32')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      JSON array
                    </button>
                    <button
                      onClick={() => handleCopy('html')}
                      style={{
                        padding: '7px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        color: '#f8fafc',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2b32')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      HTML links (&lt;a href&gt;)
                    </button>
                  </div>
                )}
              </div>

              {/* Move to new window button */}
              <button
                onClick={handleMoveToNewWindow}
                title="Move selected tabs to new window"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = '#25272e';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <ExternalLink size={15} />
              </button>

              {/* Trash / Close selected tabs button */}
              <button
                onClick={handleRequestDelete}
                title={
                  selectedIds.size > 0
                    ? `Close ${selectedIds.size} selected tabs`
                    : 'Close matching tabs'
                }
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ef4444';
                  e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <Trash2 size={15} />
              </button>

              {/* More options menu */}
              <div ref={moreMenuRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                  title="More actions"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.background = '#25272e';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <MoreHorizontal size={15} />
                </button>

                {isMoreMenuOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      right: 0,
                      width: 210,
                      background: '#1c1d22',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 10,
                      padding: 5,
                      boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
                      zIndex: 100,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                    }}
                  >
                    <button
                      onClick={handleCloseOtherTabs}
                      style={{
                        padding: '7px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        color: '#f8fafc',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2b32')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      Close other tabs
                    </button>

                    <button
                      onClick={() => {
                        handleSelectDuplicates();
                        setIsMoreMenuOpen(false);
                      }}
                      style={{
                        padding: '7px 10px',
                        background: 'transparent',
                        border: 'none',
                        borderRadius: 6,
                        color: '#f8fafc',
                        fontSize: 12,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2b32')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      Select duplicate tabs
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Confirmation Banner for Bulk Tab Deletion */}
          {confirmDeleteCount !== null && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: 8,
                color: '#fca5a5',
                fontSize: 12,
                animation: 'auzaar-fade-in 0.15s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle size={14} color="#ef4444" />
                <span>
                  Are you sure you want to close <strong>{confirmDeleteCount}</strong> tabs?
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  onClick={() => setConfirmDeleteCount(null)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#f8fafc',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleConfirmDelete()}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 6,
                    background: '#ef4444',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close Tabs
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ================= 3. TAB LIST BODY ================= */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '12px 18px 24px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          {filteredTabs.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '60px 20px',
                color: '#64748b',
                textAlign: 'center',
              }}
            >
              <TabManagerIcon size={36} stroke="#475569" style={{ marginBottom: 12 }} />
              <div style={{ fontSize: 14, fontWeight: 500, color: '#94a3b8', marginBottom: 4 }}>
                {searchQuery
                  ? `No tabs found matching "${searchQuery}"`
                  : 'No tabs match the active filters'}
              </div>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 14 }}>
                {searchQuery ? 'Try another keyword or URL query' : 'Try clearing your filters'}
              </div>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 8,
                    background: '#1c1d22',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#38bdf8',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Clear search
                </button>
              )}
            </div>
          ) : groupedTabs ? (
            // Grouped by Domain view
            Object.entries(groupedTabs).map(([domain, domainTabs]) => (
              <div key={domain} style={{ marginBottom: 12 }}>
                {/* Domain Group Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 8px',
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#94a3b8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>{domain}</span>
                    <span
                      style={{
                        background: 'rgba(255, 255, 255, 0.08)',
                        padding: '1px 6px',
                        borderRadius: 10,
                        fontSize: 10,
                        color: '#cbd5e1',
                      }}
                    >
                      {domainTabs.length}
                    </span>
                  </div>

                  <button
                    onClick={() => handleSelectDomain(domainTabs)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#38bdf8')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                  >
                    Select group
                  </button>
                </div>

                {/* Grouped Tab Rows */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {domainTabs.map((tab) => renderTabRow(tab))}
                </div>
              </div>
            ))
          ) : (
            // Standard Tab List
            filteredTabs.map((tab) => renderTabRow(tab))
          )}
        </div>
      </div>
    </div>,
    getShadowRootMount()
  );

  // Helper to render individual tab item row
  function renderTabRow(tab: TabItem) {
    const isSelected = selectedIds.has(tab.id);
    const faviconUrl = getFaviconUrl(tab);
    const isFaviconFailed = failedFavicons.has(tab.id);

    return (
      <div
        key={tab.id}
        onClick={() => handleSwitchTab(tab)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '10px 14px',
          borderRadius: 8,
          background: isSelected ? '#202228' : 'transparent',
          border: isSelected
            ? '1px solid rgba(255, 255, 255, 0.06)'
            : '1px solid transparent',
          cursor: 'pointer',
          transition: 'all 0.12s ease',
          userSelect: 'none',
          boxSizing: 'border-box',
        }}
        onMouseEnter={(e) => {
          if (!isSelected) {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
            e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.04)';
          }
        }}
        onMouseLeave={(e) => {
          if (!isSelected) {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.borderColor = 'transparent';
          }
        }}
      >
        {/* Checkbox */}
        <div
          onClick={(e) => handleToggleSelectTab(e, tab.id)}
          style={{
            width: 16,
            height: 16,
            borderRadius: 4,
            border: isSelected
              ? '1.5px solid #3b82f6'
              : '1.5px solid rgba(255, 255, 255, 0.22)',
            background: isSelected ? '#3b82f6' : 'rgba(255, 255, 255, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            cursor: 'pointer',
            transition: 'all 0.12s ease',
          }}
        >
          {isSelected && <Check size={12} color="#ffffff" strokeWidth={3} />}
        </div>

        {/* Favicon Box */}
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: 6,
            background: 'rgba(255, 255, 255, 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            overflow: 'hidden',
          }}
        >
          {faviconUrl && !isFaviconFailed ? (
            <img
              src={faviconUrl}
              alt=""
              style={{
                width: 16,
                height: 16,
                objectFit: 'contain',
              }}
              onError={() => {
                setFailedFavicons((prev) => new Set(prev).add(tab.id));
              }}
            />
          ) : (
            <Globe size={14} color="#64748b" />
          )}
        </div>

        {/* Tab Title & Domain / URL Info */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {/* Line 1: Title + Badges */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <span
              title={tab.title}
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: '#f8fafc',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {tab.title || 'Untitled Tab'}
            </span>

            {/* Active tab badge */}
            {tab.active && (
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: '#38bdf8',
                  background: 'rgba(56, 189, 248, 0.15)',
                  padding: '1px 6px',
                  borderRadius: 4,
                  flexShrink: 0,
                  letterSpacing: '0.02em',
                }}
              >
                ACTIVE
              </span>
            )}

            {/* Pinned badge */}
            {tab.pinned && (
              <span
                title="Pinned tab"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  color: '#94a3b8',
                  flexShrink: 0,
                }}
              >
                <Pin size={11} style={{ transform: 'rotate(45deg)' }} />
              </span>
            )}

            {/* Audible badge */}
            {tab.audible && (
              <span
                title="Playing audio"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  color: '#22c55e',
                  flexShrink: 0,
                }}
              >
                <Volume2 size={12} />
              </span>
            )}
          </div>

          {/* Line 2: Domain + Full URL */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            <span
              style={{
                color: '#94a3b8',
                fontWeight: 500,
                flexShrink: 0,
              }}
            >
              {tab.domain}
            </span>

            <span
              title={tab.url}
              style={{
                color: '#64748b',
                fontSize: 11,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {tab.url}
            </span>
          </div>
        </div>

        {/* Action Buttons on Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            opacity: 0.8,
            transition: 'opacity 0.15s ease',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Pin toggle */}
          <button
            onClick={(e) => handleTogglePinTab(e, tab)}
            title={tab.pinned ? 'Unpin tab' : 'Pin tab'}
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              background: 'transparent',
              border: 'none',
              color: tab.pinned ? '#38bdf8' : '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = tab.pinned ? '#38bdf8' : '#64748b';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <Pin size={12} style={{ transform: tab.pinned ? 'rotate(45deg)' : 'none' }} />
          </button>

          {/* Duplicate tab */}
          <button
            onClick={(e) => handleDuplicateTab(e, tab.id)}
            title="Duplicate tab"
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#64748b';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <CopyPlus size={12} />
          </button>

          {/* Close tab */}
          <button
            onClick={(e) => handleCloseSingleTab(e, tab.id)}
            title="Close tab"
            style={{
              width: 26,
              height: 26,
              borderRadius: 6,
              background: 'transparent',
              border: 'none',
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ef4444';
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#64748b';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <X size={13} />
          </button>
        </div>
      </div>
    );
  }
};
