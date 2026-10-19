import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Pin,
  X,
  Search,
  RotateCw,
  ExternalLink,
  Send,
  AlertCircle,
} from 'lucide-react';
import { CrossPostFinderIcon } from './CrossPostFinderIcon';
import {
  TimeFilter,
  SortFilter,
  CrossPostSearchResult,
} from './types';
import {
  searchCrossPosts,
  detectActiveTabRedditPost,
} from './crossPostEngine';

interface CrossPostFinderToolProps {
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  initialQuery?: string;
}

export const CrossPostFinderTool: React.FC<CrossPostFinderToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
  initialQuery,
}) => {
  // Check if current tab is viewing a Reddit post
  const detectedPost = typeof window !== 'undefined' ? detectActiveTabRedditPost() : null;
  const defaultQuery = initialQuery || (detectedPost ? detectedPost.url : '');

  const [searchInput, setSearchInput] = useState<string>(defaultQuery);
  const [activeQuery, setActiveQuery] = useState<string>(defaultQuery);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('30d');
  const [sortFilter, setSortFilter] = useState<SortFilter>('most_posts');
  const [data, setData] = useState<CrossPostSearchResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const activeQueryRef = useRef(activeQuery);
  useEffect(() => {
    activeQueryRef.current = activeQuery;
  }, [activeQuery]);

  // Execute search
  const runSearch = useCallback(
    async (
      queryToSearch: string,
      time: TimeFilter = timeFilter,
      sort: SortFilter = sortFilter,
      forceRefresh: boolean = false
    ) => {
      const trimmed = queryToSearch.trim();
      if (!trimmed) {
        setError('Please enter a search topic, keyword, or Reddit post URL.');
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const res = await searchCrossPosts(trimmed, time, sort, forceRefresh);
        setData(res);
        setActiveQuery(trimmed);
        setSearchInput(trimmed);
      } catch (err: any) {
        setError(err?.message || 'Failed to search cross-posts.');
      } finally {
        setLoading(false);
      }
    },
    [timeFilter, sortFilter]
  );

  // Initial load if query is provided on open
  useEffect(() => {
    if (activeQuery) {
      runSearch(activeQuery, timeFilter, sortFilter);
    }
  }, []);

  // Handle Search submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    runSearch(searchInput, timeFilter, sortFilter);
  };

  // Handle Time Filter Change
  const handleTimeChange = (time: TimeFilter) => {
    setTimeFilter(time);
    if (activeQuery) {
      runSearch(activeQuery, time, sortFilter);
    }
  };

  // Handle Sort Filter Change
  const handleSortChange = (sort: SortFilter) => {
    setSortFilter(sort);
    if (activeQuery) {
      runSearch(activeQuery, timeFilter, sort);
    }
  };

  // Keyboard shortcut: Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPinned) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isPinned]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 16px',
        boxSizing: 'border-box',
        animation: 'auzaar-fade-in 0.16s ease-out',
      }}
      onClick={(e) => {
        if (!isPinned && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      {/* Modal Dialog Window Container matching Screenshots 1 & 2 */}
      <div
        style={{
          width: 'min(1140px, calc(100vw - 48px))',
          height: 'min(760px, calc(100vh - 56px))',
          background: '#161618',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 14,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.06)',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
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
            background: '#161618',
          }}
        >
          {/* Left: Icon & Title matching Screenshots 1, 2, 3 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: 'rgba(192, 132, 252, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CrossPostFinderIcon size={15} stroke="#c084fc" />
            </div>
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 600,
                color: '#f4f4f5',
                letterSpacing: '-0.01em',
              }}
            >
              Cross-Post Finder
            </span>
          </div>

          {/* Right: Pin & Close Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin' : 'Pin'}
                style={{
                  background: isPinned ? 'rgba(192, 132, 252, 0.15)' : 'transparent',
                  border: isPinned ? '1px solid rgba(192, 132, 252, 0.35)' : 'none',
                  color: isPinned ? '#c084fc' : '#a1a1aa',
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
                <Pin size={13} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
              </button>
            )}

            <button
              onClick={onClose}
              title="Close (Esc)"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#a1a1aa',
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
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                e.currentTarget.style.color = '#fff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#a1a1aa';
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* ================= 2. CONTROLS BAR (SEARCH & FILTERS) ================= */}
        <div
          style={{
            padding: '16px 20px 12px 20px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            background: '#161618',
            flexShrink: 0,
          }}
        >
          {/* Search Row matching Screenshot 1 & 2 */}
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              width: '100%',
            }}
          >
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 22,
                padding: '0 16px',
                height: 42,
                gap: 10,
              }}
            >
              <Search size={15} color="#71717a" style={{ flexShrink: 0 }} />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Paste a URL or type keywords / a title..."
                style={{
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: '#ffffff',
                  fontSize: 13,
                  width: '100%',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !searchInput.trim()}
              style={{
                height: 42,
                padding: '0 24px',
                borderRadius: 22,
                background: '#ffffff',
                color: '#18181b',
                border: 'none',
                fontSize: 13,
                fontWeight: 600,
                cursor: loading || !searchInput.trim() ? 'not-allowed' : 'pointer',
                opacity: loading || !searchInput.trim() ? 0.6 : 1,
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
                fontFamily: 'inherit',
              }}
              onMouseEnter={(e) => {
                if (!loading && searchInput.trim()) {
                  e.currentTarget.style.background = '#e4e4e7';
                }
              }}
              onMouseLeave={(e) => {
                if (!loading && searchInput.trim()) {
                  e.currentTarget.style.background = '#ffffff';
                }
              }}
            >
              Find subs
            </button>
          </form>

          {/* Filters Row matching Screenshot 1 & 2 */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              flexWrap: 'wrap',
            }}
          >
            {/* Last Range Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#71717a', fontWeight: 500, marginRight: 2 }}>
                Last
              </span>
              {(['7d', '30d', '1y'] as TimeFilter[]).map((time) => {
                const isActive = timeFilter === time;
                return (
                  <button
                    key={time}
                    onClick={() => handleTimeChange(time)}
                    style={{
                      background: isActive ? '#27272a' : 'rgba(255, 255, 255, 0.03)',
                      border: isActive
                        ? '1px solid rgba(255, 255, 255, 0.15)'
                        : '1px solid transparent',
                      color: isActive ? '#ffffff' : '#a1a1aa',
                      borderRadius: 14,
                      padding: '4px 10px',
                      fontSize: 12,
                      fontWeight: isActive ? 600 : 400,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      fontFamily: 'inherit',
                    }}
                  >
                    {time}
                  </button>
                );
              })}
            </div>

            {/* Sort Selector */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, color: '#71717a', fontWeight: 500, marginRight: 2 }}>
                Sort
              </span>
              {[
                { id: 'top_score', label: 'Top score' },
                { id: 'avg_score', label: 'Avg score' },
                { id: 'most_posts', label: 'Most posts' },
                { id: 'most_recent', label: 'Most recent' },
              ].map((s) => {
                const isActive = sortFilter === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => handleSortChange(s.id as SortFilter)}
                    style={{
                      background: isActive ? '#27272a' : 'rgba(255, 255, 255, 0.03)',
                      border: isActive
                        ? '1px solid rgba(255, 255, 255, 0.15)'
                        : '1px solid transparent',
                      color: isActive ? '#ffffff' : '#a1a1aa',
                      borderRadius: 14,
                      padding: '4px 10px',
                      fontSize: 12,
                      fontWeight: isActive ? 600 : 400,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      fontFamily: 'inherit',
                    }}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ================= 3. SCROLLABLE RESULTS / CONTENT ================= */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 20px',
            background: '#121214',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {loading && !data ? (
            // Loading State
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: 360,
                gap: 12,
                color: '#71717a',
              }}
            >
              <RotateCw size={26} color="#c084fc" style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: 13, color: '#a1a1aa' }}>
                Searching Reddit communities & cross-posts...
              </span>
            </div>
          ) : error && !data ? (
            // Error State
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: 10,
                padding: 24,
                color: '#fca5a5',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                textAlign: 'center',
                margin: '40px auto',
                maxWidth: 480,
              }}
            >
              <AlertCircle size={28} color="#ef4444" />
              <div style={{ fontWeight: 600, fontSize: 14 }}>Could not find cross-posts</div>
              <div style={{ fontSize: 12, color: '#f87171' }}>{error}</div>
              <button
                onClick={() => {
                  if (activeQuery) {
                    runSearch(activeQuery, timeFilter, sortFilter, true);
                  }
                }}
                style={{
                  background: '#ef4444',
                  border: 'none',
                  color: '#fff',
                  borderRadius: 6,
                  padding: '6px 16px',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  marginTop: 6,
                }}
              >
                Try Again
              </button>
            </div>
          ) : !data ? (
            // Empty State Box matching Screenshot 2
            <div
              style={{
                height: 380,
                border: '1px solid rgba(255, 255, 255, 0.06)',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: 12,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 14,
                color: '#a1a1aa',
                margin: '8px 0',
              }}
            >
              <CrossPostFinderIcon size={32} stroke="#c084fc" />
              <span style={{ fontSize: 14, fontWeight: 500, color: '#a1a1aa' }}>
                Search a URL or topic to find subreddits
              </span>
            </div>
          ) : data.subreddits.length === 0 ? (
            // No Results Found State
            <div
              style={{
                height: 300,
                border: '1px solid rgba(255, 255, 255, 0.06)',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: 12,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                color: '#71717a',
                margin: '8px 0',
              }}
            >
              <CrossPostFinderIcon size={28} stroke="#71717a" />
              <span style={{ fontSize: 14, color: '#a1a1aa' }}>
                No matching subreddits found for "{data.query}" in this time range.
              </span>
              <span style={{ fontSize: 12, color: '#71717a' }}>
                Try switching the time range to '1y' or searching for broader keywords.
              </span>
            </div>
          ) : (
            // Results View matching Screenshot 1
            <>
              {/* Stats Counters Header matching Screenshot 1 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: 36,
                  padding: '4px 0 16px 0',
                }}
              >
                {/* Stat 1: Subreddits Count */}
                <div>
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 600,
                      color: '#f4f4f5',
                      letterSpacing: '-0.02em',
                      lineHeight: 1.1,
                    }}
                  >
                    {data.totalSubreddits}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 4 }}>
                    Subreddits
                  </div>
                </div>

                {/* Stat 2: Matching Posts Count */}
                <div>
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 600,
                      color: '#f4f4f5',
                      letterSpacing: '-0.02em',
                      lineHeight: 1.1,
                    }}
                  >
                    {data.totalMatchingPosts}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 4 }}>
                    Matching posts
                  </div>
                </div>
              </div>

              {/* Subreddit Cards Grid matching Screenshot 1 */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 16,
                  paddingBottom: 20,
                }}
              >
                {data.subreddits.map((subGroup) => (
                  <div
                    key={subGroup.subreddit}
                    style={{
                      background: '#1a1a1d',
                      border: '1px solid rgba(255, 255, 255, 0.07)',
                      borderRadius: 12,
                      padding: '16px 18px',
                      display: 'flex',
                      flexDirection: 'column',
                      boxSizing: 'border-box',
                      transition: 'border-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.14)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.07)';
                    }}
                  >
                    {/* Card Header: Rank, Subreddit Name, Submit Action */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                        <span style={{ fontSize: 13, fontWeight: 500, color: '#71717a' }}>
                          #{subGroup.rank}
                        </span>
                        <a
                          href={subGroup.subredditUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open ${subGroup.prefixedSubreddit} on Reddit`}
                          style={{
                            fontSize: 14,
                            fontWeight: 600,
                            color: '#ffffff',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.color = '#38bdf8';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.color = '#ffffff';
                          }}
                        >
                          {subGroup.prefixedSubreddit}
                          <ExternalLink size={12} color="#71717a" style={{ flexShrink: 0 }} />
                        </a>
                      </div>

                      {/* Submit Action Pill Button */}
                      <a
                        href={subGroup.submitUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Cross-post to ${subGroup.prefixedSubreddit}`}
                        style={{
                          background: 'rgba(255, 255, 255, 0.06)',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          color: '#e4e4e7',
                          borderRadius: 14,
                          padding: '3px 12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 11.5,
                          fontWeight: 500,
                          textDecoration: 'none',
                          flexShrink: 0,
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                          e.currentTarget.style.color = '#ffffff';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                          e.currentTarget.style.color = '#e4e4e7';
                        }}
                      >
                        <Send size={11} color="#a1a1aa" />
                        <span>Submit</span>
                      </a>
                    </div>

                    {/* Card Subtitle Metrics matching Screenshot 1 */}
                    <div
                      style={{
                        fontSize: 11.5,
                        color: '#a1a1aa',
                        margin: '6px 0 12px 0',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {subGroup.formattedTotalScore} · {subGroup.totalPosts} posts ·{' '}
                      {subGroup.formattedAvgScore} · {subGroup.lastActiveTimeAgo}
                    </div>

                    {/* Posts List inside Subreddit Card */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {subGroup.posts.slice(0, 5).map((post) => (
                        <div
                          key={post.id}
                          style={{
                            display: 'flex',
                            alignItems: 'baseline',
                            gap: 10,
                            minWidth: 0,
                          }}
                        >
                          {/* Score Badge matching Screenshot 1 (e.g. ↑11,474 in cyan/sky blue) */}
                          <span
                            style={{
                              fontSize: 12,
                              fontWeight: 600,
                              color: '#38bdf8',
                              fontVariantNumeric: 'tabular-nums',
                              minWidth: 62,
                              flexShrink: 0,
                            }}
                          >
                            {post.formattedScore}
                          </span>

                          {/* Post Title */}
                          <a
                            href={post.permalink}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={post.title}
                            style={{
                              flex: 1,
                              fontSize: 12.5,
                              color: '#d4d4d8',
                              textDecoration: 'none',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              transition: 'color 0.15s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.color = '#ffffff';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.color = '#d4d4d8';
                            }}
                          >
                            {post.title}
                          </a>

                          {/* Relative Date matching Screenshot 1 (e.g. 22d ago) */}
                          <span
                            style={{
                              fontSize: 11.5,
                              color: '#71717a',
                              flexShrink: 0,
                            }}
                          >
                            {post.timeAgo}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
