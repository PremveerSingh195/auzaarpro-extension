import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Pin,
  X,
  Search,
  RotateCw,
  ExternalLink,
  Users,
  Activity,
  Cake,
  MessageSquare,
  ArrowUp,
  AlertCircle,
  Clock,
  Sparkles,
} from 'lucide-react';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { SubredditInsightsIcon } from './SubredditInsightsIcon';
import {
  SubredditInsightsData,
  SubredditPost,
  SubredditRule,
} from './types';
import {
  cleanSubredditName,
  fetchSubredditInsights,
} from './subredditInsightsEngine';

interface SubredditInsightsToolProps {
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

// 4 Color levels for heatmap matching Screenshot 1
const HEATMAP_COLORS = [
  '#1e2025', // 0: low/none
  '#1e293b', // 1: subtle blue
  '#2563eb', // 2: medium bright blue
  '#38bdf8', // 3: peak sky blue
];

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const SubredditInsightsTool: React.FC<SubredditInsightsToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [searchInput, setSearchInput] = useState<string>('r/delhi');
  const [activeSubreddit, setActiveSubreddit] = useState<string>('delhi');
  const [data, setData] = useState<SubredditInsightsData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ day: number; hour: number } | null>(null);

  // Load subreddit insights data
  const loadInsights = useCallback(async (subName: string, force: boolean = false) => {
    const clean = cleanSubredditName(subName);
    if (!clean) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetchSubredditInsights(clean, force);
      setData(res);
      setActiveSubreddit(clean);
    } catch (err: any) {
      setError(err?.message || 'Failed to load subreddit insights.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadInsights(activeSubreddit);
  }, [activeSubreddit, loadInsights]);

  // Handle Search submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    const clean = cleanSubredditName(searchInput);
    if (clean) {
      loadInsights(clean);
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

  // Current local time string for "Now 14:41"
  const currentTimeLabel = useMemo(() => {
    const now = new Date();
    const hrs = now.getHours().toString().padStart(2, '0');
    const mins = now.getMinutes().toString().padStart(2, '0');
    return `Now ${hrs}:${mins}`;
  }, []);

  // Calculate horizontal percentage position for "Now" marker in the 24h strip
  const nowMarkerLeftPercent = useMemo(() => {
    const now = new Date();
    const decimalHour = now.getHours() + now.getMinutes() / 60;
    return Math.min(98, Math.max(2, (decimalHour / 24) * 100));
  }, []);

  const modalContent = (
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
      {/* Modal Dialog Window Container matching Screenshot 1 */}
      <div
        style={{
          width: 'min(1180px, calc(100vw - 48px))',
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
          {/* Left: Icon & Title matching Screenshot 1 & 4 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: 'rgba(244, 63, 94, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <SubredditInsightsIcon size={15} stroke="#f43f5e" />
            </div>
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 600,
                color: '#f4f4f5',
                letterSpacing: '-0.01em',
              }}
            >
              Subreddit Insights
            </span>
          </div>

          {/* Center: Search Subreddit Input */}
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 20,
              padding: '3px 12px',
              width: 240,
              gap: 8,
            }}
          >
            <Search size={13} color="#71717a" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search subreddit (e.g. r/webdev)..."
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#ffffff',
                fontSize: 12,
                width: '100%',
              }}
            />
          </form>

          {/* Right: Refresh, Pin & Close Actions matching Screenshot 1 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => loadInsights(activeSubreddit, true)}
              disabled={loading}
              title="Refresh insights"
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#e4e4e7',
                borderRadius: 16,
                padding: '4px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 500,
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!loading) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                  e.currentTarget.style.color = '#fff';
                }
              }}
              onMouseLeave={(e) => {
                if (!loading) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.color = '#e4e4e7';
                }
              }}
            >
              <RotateCw size={12} className={loading ? 'animate-spin' : ''} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
              <span>Refresh</span>
            </button>

            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin' : 'Pin'}
                style={{
                  background: isPinned ? 'rgba(244, 63, 94, 0.15)' : 'transparent',
                  border: isPinned ? '1px solid rgba(244, 63, 94, 0.35)' : 'none',
                  color: isPinned ? '#f43f5e' : '#a1a1aa',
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

        {/* ================= 2. MAIN SCROLLABLE CONTENT ================= */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 16,
            background: '#121214',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {loading && !data ? (
            // Skeleton Loading State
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
              <RotateCw size={24} style={{ animation: 'spin 1s linear infinite' }} />
              <span style={{ fontSize: 13 }}>Fetching insights for r/{activeSubreddit}...</span>
            </div>
          ) : error && !data ? (
            // Error State
            <div
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: 10,
                padding: 20,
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
              <div style={{ fontWeight: 600, fontSize: 14 }}>Could not load subreddit</div>
              <div style={{ fontSize: 12, color: '#f87171' }}>{error}</div>
              <button
                onClick={() => loadInsights(activeSubreddit, true)}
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
          ) : data ? (
            <>
              {/* SUBREDDIT BANNER & 4 METRIC CARDS matching Screenshot 1 */}
              <div
                style={{
                  background: '#19191d',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  borderRadius: 12,
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                }}
              >
                {/* Community Title Row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {/* Community Avatar / Icon */}
                  {data.info.iconUrl ? (
                    <img
                      src={data.info.iconUrl}
                      alt={data.info.name}
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        objectFit: 'cover',
                        background: '#27272a',
                      }}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: 16,
                      }}
                    >
                      r/
                    </div>
                  )}

                  {/* Name and Subtitle */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontSize: 16, fontWeight: 700, color: '#ffffff' }}>
                        {data.info.prefixedName}
                      </span>
                      <a
                        href={data.info.url}
                        target="_blank"
                        rel="noreferrer"
                        title="Open on Reddit"
                        style={{
                          color: '#71717a',
                          display: 'inline-flex',
                          alignItems: 'center',
                          textDecoration: 'none',
                        }}
                      >
                        <ExternalLink size={13} />
                      </a>
                    </div>
                    <div style={{ fontSize: 12, color: '#71717a', marginTop: 2 }}>
                      {data.info.title}
                    </div>
                  </div>
                </div>

                {/* 4 Top Metric Cards Grid matching Screenshot 1 */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 12,
                  }}
                >
                  {/* Metric 1: Subscribers */}
                  <div
                    style={{
                      background: '#202025',
                      border: '1px solid rgba(255, 255, 255, 0.04)',
                      borderRadius: 10,
                      padding: '14px 16px',
                    }}
                  >
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em' }}>
                      {data.info.subscribers.toLocaleString()}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                      <Users size={12} />
                      <span>Subscribers</span>
                    </div>
                  </div>

                  {/* Metric 2: Online now */}
                  <div
                    style={{
                      background: '#202025',
                      border: '1px solid rgba(255, 255, 255, 0.04)',
                      borderRadius: 10,
                      padding: '14px 16px',
                    }}
                  >
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em' }}>
                      {data.info.activeUsers ? data.info.activeUsers.toLocaleString() : '—'}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                      <Activity size={12} />
                      <span>Online now</span>
                    </div>
                  </div>

                  {/* Metric 3: Age */}
                  <div
                    style={{
                      background: '#202025',
                      border: '1px solid rgba(255, 255, 255, 0.04)',
                      borderRadius: 10,
                      padding: '14px 16px',
                    }}
                  >
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em' }}>
                      {data.info.ageFormatted}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                      <Cake size={12} />
                      <span>Age</span>
                    </div>
                  </div>

                  {/* Metric 4: Avg top post score */}
                  <div
                    style={{
                      background: '#202025',
                      border: '1px solid rgba(255, 255, 255, 0.04)',
                      borderRadius: 10,
                      padding: '14px 16px',
                    }}
                  >
                    <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em', display: 'flex', alignItems: 'baseline', gap: 4 }}>
                      <span>{data.avgPostScore.toLocaleString()}</span>
                      <span style={{ fontSize: 12, fontWeight: 400, color: '#71717a' }}>score</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}>
                      <MessageSquare size={12} />
                      <span>Avg top post · {data.avgPostComments} comments</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2-COLUMN SPLIT DASHBOARD matching Screenshot 1, 2, 3 */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.6fr 1.1fr',
                  gap: 16,
                  alignItems: 'start',
                }}
              >
                {/* ================= LEFT COLUMN ================= */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* 1. BEST TIME TO POST CARD matching Screenshot 1 */}
                  <div
                    style={{
                      background: '#19191d',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 12,
                      padding: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 16,
                    }}
                  >
                    {/* Header with Title and Legend */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#f4f4f5' }}>
                          Best time to post
                        </div>
                        <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 2 }}>
                          {data.heatmap.peakSummaryLabel}
                        </div>
                      </div>

                      {/* Legend: Fewer [ ■ ■ ■ ■ ] More */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#71717a' }}>
                        <span>Fewer</span>
                        <div style={{ display: 'flex', gap: 3 }}>
                          {HEATMAP_COLORS.map((color, idx) => (
                            <div
                              key={idx}
                              style={{
                                width: 10,
                                height: 10,
                                borderRadius: 2,
                                background: color,
                              }}
                            />
                          ))}
                        </div>
                        <span>More</span>
                      </div>
                    </div>

                    {/* Today Hourly Strip Section matching Screenshot 1 */}
                    <div
                      style={{
                        background: '#141416',
                        border: '1px solid rgba(255, 255, 255, 0.04)',
                        borderRadius: 10,
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      {/* Sub-header: Today · Mon (left) and Status badge (right) */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: '#e4e4e7' }}>
                          Today · {data.heatmap.peakDayName}
                        </span>
                        {data.heatmap.peakStatusBadge && (
                          <span
                            style={{
                              fontSize: 10.5,
                              color: '#94a3b8',
                              background: 'rgba(255, 255, 255, 0.05)',
                              border: '1px solid rgba(255, 255, 255, 0.08)',
                              padding: '2px 8px',
                              borderRadius: 12,
                            }}
                          >
                            {data.heatmap.peakStatusBadge}
                          </span>
                        )}
                      </div>

                      {/* 24-Hour Block Strip with "Now 14:41" indicator */}
                      <div style={{ position: 'relative', paddingTop: 18 }}>
                        {/* Vertical "Now" Marker Badge */}
                        <div
                          style={{
                            position: 'absolute',
                            left: `${nowMarkerLeftPercent}%`,
                            top: 0,
                            transform: 'translateX(-50%)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            zIndex: 2,
                            pointerEvents: 'none',
                          }}
                        >
                          <div
                            style={{
                              background: '#10b981',
                              color: '#ffffff',
                              fontSize: 9.5,
                              fontWeight: 600,
                              padding: '1px 6px',
                              borderRadius: 8,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {currentTimeLabel}
                          </div>
                          <div
                            style={{
                              width: 1.5,
                              height: 22,
                              background: '#10b981',
                            }}
                          />
                        </div>

                        {/* 24 Hourly Blocks */}
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(24, 1fr)',
                            gap: 3,
                            height: 20,
                          }}
                        >
                          {data.heatmap.todaySlots.map((slot) => {
                            const isPeak = slot.level === 3;
                            return (
                              <div
                                key={slot.hour}
                                title={`${slot.hour}:00 - Level ${slot.level} (${slot.count} posts)`}
                                style={{
                                  background: HEATMAP_COLORS[slot.level],
                                  borderRadius: 3,
                                  border: isPeak ? '1px solid #60a5fa' : 'none',
                                  boxSizing: 'border-box',
                                }}
                              />
                            );
                          })}
                        </div>
                      </div>

                      {/* Hour Axis Labels */}
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: 10,
                          color: '#52525b',
                          padding: '0 2px',
                        }}
                      >
                        <span>00</span>
                        <span>06</span>
                        <span>12</span>
                        <span>18</span>
                        <span>00</span>
                      </div>

                      {/* Peak window summary text */}
                      <div style={{ fontSize: 11, color: '#71717a' }}>
                        {data.heatmap.todayPeakLabel}
                      </div>
                    </div>

                    {/* 7-DAY x 24-HOUR HEATMAP GRID matching Screenshot 1 */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {/* Column hour header marks: 00, 03, 06, 09, 12, 15, 18, 21 */}
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '36px repeat(24, 1fr)',
                          gap: 3,
                          fontSize: 9.5,
                          color: '#52525b',
                          textAlign: 'center',
                        }}
                      >
                        <div />
                        {Array.from({ length: 24 }).map((_, h) => (
                          <div key={h}>
                            {h % 3 === 0 ? h.toString().padStart(2, '0') : ''}
                          </div>
                        ))}
                      </div>

                      {/* 7 Days Grid */}
                      {DAY_LABELS.map((dayName, dayIdx) => (
                        <div
                          key={dayName}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '36px repeat(24, 1fr)',
                            gap: 3,
                            alignItems: 'center',
                          }}
                        >
                          {/* Row day label: Mon, Tue... */}
                          <span style={{ fontSize: 10.5, color: '#71717a' }}>{dayName}</span>

                          {/* 24 Hour blocks */}
                          {Array.from({ length: 24 }).map((_, hourIdx) => {
                            const level = data.heatmap.grid[dayIdx]?.[hourIdx] || 0;
                            const isGlobalPeak =
                              dayName === data.heatmap.peakDayName &&
                              hourIdx === data.heatmap.peakHour;
                            const isHovered =
                              hoveredCell?.day === dayIdx && hoveredCell?.hour === hourIdx;

                            return (
                              <div
                                key={hourIdx}
                                onMouseEnter={() => setHoveredCell({ day: dayIdx, hour: hourIdx })}
                                onMouseLeave={() => setHoveredCell(null)}
                                title={`${dayName} ${hourIdx}:00 · Activity level ${level}/3`}
                                style={{
                                  height: 14,
                                  background: HEATMAP_COLORS[level],
                                  borderRadius: 2.5,
                                  border: isGlobalPeak
                                    ? '1.5px solid #38bdf8'
                                    : isHovered
                                    ? '1px solid #94a3b8'
                                    : 'none',
                                  boxSizing: 'border-box',
                                  cursor: 'pointer',
                                  transition: 'all 0.1s ease',
                                }}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. TOP POSTS THIS WEEK CARD matching Screenshot 2 & 3 */}
                  <div
                    style={{
                      background: '#19191d',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 12,
                      padding: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 14,
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#f4f4f5' }}>
                      Top posts this week
                    </div>

                    {/* Posts List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {data.topPosts.slice(0, 25).map((post) => (
                        <div
                          key={post.id}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            padding: '10px 12px',
                            background: 'rgba(255, 255, 255, 0.02)',
                            borderRadius: 8,
                            gap: 12,
                            transition: 'background 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.02)';
                          }}
                        >
                          {/* Left: Rank badge + Content */}
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                            {/* Rank Badge */}
                            <div
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: 5,
                                background: '#27272a',
                                color: '#71717a',
                                fontSize: 11,
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                marginTop: 1,
                              }}
                            >
                              {post.rank}
                            </div>

                            {/* Post Title & Metadata */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              <a
                                href={post.permalink}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  fontSize: 12.5,
                                  fontWeight: 500,
                                  color: '#f4f4f5',
                                  textDecoration: 'none',
                                  lineHeight: 1.4,
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.textDecoration = 'underline';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.textDecoration = 'none';
                                }}
                              >
                                {post.title}
                              </a>

                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#71717a' }}>
                                <span>u/{post.author}</span>
                                <span>·</span>
                                <span>{post.timeAgo}</span>
                                {post.flairText && (
                                  <>
                                    <span>·</span>
                                    <span
                                      style={{
                                        background: 'rgba(255, 255, 255, 0.06)',
                                        color: '#cbd5e1',
                                        padding: '1px 6px',
                                        borderRadius: 4,
                                        fontSize: 10,
                                      }}
                                    >
                                      {post.flairText}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Right: Score & Comments Count */}
                          <div
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'flex-end',
                              gap: 2,
                              flexShrink: 0,
                            }}
                          >
                            <span style={{ fontSize: 12, fontWeight: 600, color: '#60a5fa', display: 'flex', alignItems: 'center', gap: 2 }}>
                              <ArrowUp size={11} strokeWidth={2.5} />
                              {post.score.toLocaleString()}
                            </span>
                            <span style={{ fontSize: 11, color: '#71717a', display: 'flex', alignItems: 'center', gap: 3 }}>
                              <MessageSquare size={10} />
                              {post.numComments.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ================= RIGHT COLUMN ================= */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* 1. ABOUT CARD matching Screenshot 1 */}
                  <div
                    style={{
                      background: '#19191d',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 12,
                      padding: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#f4f4f5' }}>
                      About
                    </div>
                    <div
                      style={{
                        fontSize: 12.5,
                        lineHeight: 1.6,
                        color: '#94a3b8',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {data.info.publicDescription}
                    </div>
                  </div>

                  {/* 2. POSTING RULES CARD matching Screenshot 1, 2, 3 */}
                  <div
                    style={{
                      background: '#19191d',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      borderRadius: 12,
                      padding: 18,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 14,
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#f4f4f5' }}>
                      Posting rules
                    </div>

                    {data.rules.length === 0 ? (
                      <div style={{ fontSize: 12, color: '#71717a' }}>
                        No specific posting rules published for this subreddit.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {data.rules.map((rule) => (
                          <div
                            key={rule.number}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: 10,
                            }}
                          >
                            {/* Rule Number Circle matching Screenshot 1 */}
                            <div
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: '50%',
                                background: '#27272a',
                                color: '#a1a1aa',
                                fontSize: 11,
                                fontWeight: 600,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                                marginTop: 1,
                              }}
                            >
                              {rule.number}
                            </div>

                            {/* Title & Description */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                              <div style={{ fontSize: 13, fontWeight: 600, color: '#f4f4f5' }}>
                                {rule.title}
                              </div>
                              <div
                                style={{
                                  fontSize: 11.5,
                                  lineHeight: 1.5,
                                  color: '#71717a',
                                  whiteSpace: 'pre-wrap',
                                }}
                              >
                                {rule.description}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, getShadowRootMount());
};
