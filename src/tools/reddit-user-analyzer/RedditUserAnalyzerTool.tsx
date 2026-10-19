import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Pin,
  X,
  Search,
  RotateCw,
  ExternalLink,
  AlertCircle,
  FileText,
  MessageSquare,
} from 'lucide-react';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { RedditUserAnalyzerIcon } from './RedditUserAnalyzerIcon';
import { RedditUserAnalysis } from './types';
import {
  cleanUsername,
  fetchRedditUserAnalysis,
  detectActiveTabRedditUsername,
  extractUsernameFromUrl,
} from './redditUserEngine';

interface RedditUserAnalyzerToolProps {
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  initialUsername?: string;
}

export const RedditUserAnalyzerTool: React.FC<RedditUserAnalyzerToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
  initialUsername,
}) => {
  // 1. Detect from active tab if no prop provided
  const detectedFromTab = typeof window !== 'undefined' ? detectActiveTabRedditUsername() : null;
  const resolvedInitial = initialUsername ? cleanUsername(initialUsername) : (detectedFromTab || '');

  const [searchInput, setSearchInput] = useState<string>(resolvedInitial);
  const [activeUser, setActiveUser] = useState<string>(resolvedInitial);
  const [data, setData] = useState<RedditUserAnalysis | null>(null);
  const [loading, setLoading] = useState<boolean>(!!resolvedInitial);
  const [error, setError] = useState<string | null>(null);
  const [isFromActiveTab, setIsFromActiveTab] = useState<boolean>(
    !!detectedFromTab && detectedFromTab.toLowerCase() === resolvedInitial.toLowerCase()
  );

  const activeUserRef = React.useRef(activeUser);
  useEffect(() => {
    activeUserRef.current = activeUser;
  }, [activeUser]);

  // Load user analysis data
  const loadAnalysis = useCallback(async (usernameInput: string, force: boolean = false) => {
    const clean = cleanUsername(usernameInput);
    if (!clean) {
      setError('Please enter a valid Reddit username or profile URL.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetchRedditUserAnalysis(clean, force);
      // Strictly verify data belongs to requested username
      if (res.profile.username.toLowerCase() !== clean.toLowerCase()) {
        throw new Error(
          `Profile data mismatch: expected "${clean}", received "${res.profile.username}".`
        );
      }
      setData(res);
      setActiveUser(clean);
      setSearchInput(clean);
    } catch (err: any) {
      setError(err?.message || 'Failed to load user analysis.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load if activeUser is set
  useEffect(() => {
    if (activeUser) {
      loadAnalysis(activeUser);
    }
  }, [activeUser, loadAnalysis]);

  // React to prop updates from outside (e.g. user clicks another profile button)
  useEffect(() => {
    if (initialUsername) {
      const clean = cleanUsername(initialUsername);
      if (clean && clean.toLowerCase() !== activeUserRef.current.toLowerCase()) {
        setData(null);
        setError(null);
        setActiveUser(clean);
        setSearchInput(clean);
        const currentTabUser = detectActiveTabRedditUsername();
        setIsFromActiveTab(!!currentTabUser && currentTabUser.toLowerCase() === clean.toLowerCase());
        loadAnalysis(clean);
      }
    }
  }, [initialUsername, loadAnalysis]);

  // Listen to browser navigation changes (SPA routing on Reddit)
  useEffect(() => {
    let lastUrl = typeof window !== 'undefined' ? window.location.href : '';

    const handleUrlCheck = () => {
      if (typeof window === 'undefined') return;
      const currentUrl = window.location.href;
      if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        const newDetected = extractUsernameFromUrl(currentUrl);
        if (newDetected && newDetected.toLowerCase() !== activeUserRef.current.toLowerCase()) {
          // Navigated to a new Reddit user profile!
          setData(null);
          setError(null);
          setActiveUser(newDetected);
          setSearchInput(newDetected);
          setIsFromActiveTab(true);
          loadAnalysis(newDetected);
        }
      }
    };

    const interval = setInterval(handleUrlCheck, 500);
    window.addEventListener('popstate', handleUrlCheck);

    return () => {
      clearInterval(interval);
      window.removeEventListener('popstate', handleUrlCheck);
    };
  }, [loadAnalysis]);

  // Handle Search submit
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    const clean = cleanUsername(searchInput);
    if (clean) {
      setData(null);
      setError(null);
      setActiveUser(clean);
      const currentTabUser = detectActiveTabRedditUsername();
      setIsFromActiveTab(!!currentTabUser && currentTabUser.toLowerCase() === clean.toLowerCase());
      loadAnalysis(clean);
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
      {/* Modal Dialog Window Container matching Screenshot 2 */}
      <div
        style={{
          width: 'min(1140px, calc(100vw - 48px))',
          height: 'min(740px, calc(100vh - 56px))',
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
          {/* Left: Icon & Title matching Screenshot 1 & 2 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: 'rgba(234, 88, 12, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <RedditUserAnalyzerIcon size={15} stroke="#ea580c" />
            </div>
            <span
              style={{
                fontSize: 13.5,
                fontWeight: 600,
                color: '#f4f4f5',
                letterSpacing: '-0.01em',
              }}
            >
              Reddit User Analyzer
            </span>
            {isFromActiveTab && activeUser && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: '#4ade80',
                  background: 'rgba(74, 222, 128, 0.1)',
                  border: '1px solid rgba(74, 222, 128, 0.25)',
                  borderRadius: 12,
                  padding: '2px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: '#4ade80',
                  }}
                />
                Active Tab: u/{activeUser}
              </span>
            )}
          </div>

          {/* Center: Search Username Input */}
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 20,
              padding: '3px 12px',
              width: 280,
              gap: 8,
            }}
          >
            <Search size={13} color="#71717a" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search user or profile URL..."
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

          {/* Right: Refresh, Pin & Close Actions matching Screenshot 2 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => {
                if (activeUser) {
                  loadAnalysis(activeUser, true);
                }
              }}
              disabled={loading || !activeUser}
              title="Refresh analysis"
              style={{
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: activeUser ? '#e4e4e7' : '#71717a',
                borderRadius: 16,
                padding: '4px 12px',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12,
                fontWeight: 500,
                cursor: loading || !activeUser ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!loading && activeUser) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                  e.currentTarget.style.color = '#fff';
                }
              }}
              onMouseLeave={(e) => {
                if (!loading && activeUser) {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  e.currentTarget.style.color = '#e4e4e7';
                }
              }}
            >
              <RotateCw size={12} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
              <span>Refresh</span>
            </button>

            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin' : 'Pin'}
                style={{
                  background: isPinned ? 'rgba(234, 88, 12, 0.15)' : 'transparent',
                  border: isPinned ? '1px solid rgba(234, 88, 12, 0.35)' : 'none',
                  color: isPinned ? '#ea580c' : '#a1a1aa',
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
          {!activeUser ? (
            // No Reddit profile detected in active tab empty state
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: 380,
                gap: 16,
                textAlign: 'center',
                maxWidth: 480,
                margin: '20px auto',
                padding: '0 20px',
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: 'rgba(234, 88, 12, 0.12)',
                  border: '1px solid rgba(234, 88, 12, 0.25)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <RedditUserAnalyzerIcon size={28} stroke="#ea580c" />
              </div>

              <div>
                <div style={{ fontSize: 16, fontWeight: 600, color: '#f4f4f5', marginBottom: 6 }}>
                  No Reddit Profile Detected in Active Tab
                </div>
                <div style={{ fontSize: 13, color: '#a1a1aa', lineHeight: 1.5 }}>
                  Open any Reddit user profile in your browser (e.g.{' '}
                  <span style={{ color: '#ea580c', fontWeight: 500 }}>
                    reddit.com/user/Ordinary-Stuff9826/
                  </span>
                  ), or enter a Reddit username or profile URL below to analyze.
                </div>
              </div>

              <form
                onSubmit={handleSearchSubmit}
                style={{
                  display: 'flex',
                  width: '100%',
                  gap: 8,
                  marginTop: 8,
                }}
              >
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: 8,
                    padding: '8px 12px',
                    gap: 8,
                  }}
                >
                  <Search size={14} color="#71717a" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Enter username or URL (e.g. u/Ordinary-Stuff9826)..."
                    autoFocus
                    style={{
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: '#fff',
                      fontSize: 13,
                      width: '100%',
                    }}
                  />
                </div>
                <button
                  type="submit"
                  style={{
                    background: '#ea580c',
                    border: 'none',
                    borderRadius: 8,
                    color: '#ffffff',
                    padding: '8px 18px',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#c2410c';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#ea580c';
                  }}
                >
                  Analyze User
                </button>
              </form>
            </div>
          ) : loading && !data ? (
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
              <span style={{ fontSize: 13 }}>Analyzing user u/{activeUser}...</span>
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
              <div style={{ fontWeight: 600, fontSize: 14 }}>Could not analyze user</div>
              <div style={{ fontSize: 12, color: '#f87171' }}>{error}</div>
              <button
                onClick={() => loadAnalysis(activeUser, true)}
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
              {/* PROFILE HEADER CARD matching Screenshot 2 */}
              <div
                style={{
                  background: '#19191d',
                  border: '1px solid rgba(255, 255, 255, 0.05)',
                  borderRadius: 12,
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                {/* Circular Avatar */}
                {data.profile.avatarUrl ? (
                  <img
                    src={data.profile.avatarUrl}
                    alt={data.profile.username}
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
                      background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#fff',
                      fontWeight: 700,
                      fontSize: 16,
                    }}
                  >
                    u/
                  </div>
                )}

                {/* Name and Age/Joined Subtitle matching Screenshot 2 */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontSize: 16, fontWeight: 700, color: '#ffffff' }}>
                      {data.profile.prefixedUsername}
                    </span>
                    <a
                      href={data.profile.profileUrl}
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
                  <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 2 }}>
                    {data.profile.accountAgeFormatted} · joined {data.profile.joinedDateFormatted}
                  </div>
                </div>
              </div>

              {/* 4 METRIC CARDS ROW matching Screenshot 2 */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 12,
                }}
              >
                {/* 1. Total karma */}
                <div
                  style={{
                    background: '#19191d',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: 10,
                    padding: '14px 18px',
                  }}
                >
                  <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em' }}>
                    {data.profile.totalKarma.toLocaleString()}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 4 }}>
                    Total karma
                  </div>
                </div>

                {/* 2. Post karma */}
                <div
                  style={{
                    background: '#19191d',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: 10,
                    padding: '14px 18px',
                  }}
                >
                  <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em' }}>
                    {data.profile.postKarma.toLocaleString()}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 4 }}>
                    Post karma
                  </div>
                </div>

                {/* 3. Comment karma */}
                <div
                  style={{
                    background: '#19191d',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: 10,
                    padding: '14px 18px',
                  }}
                >
                  <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em' }}>
                    {data.profile.commentKarma.toLocaleString()}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 4 }}>
                    Comment karma
                  </div>
                </div>

                {/* 4. Cadence */}
                <div
                  style={{
                    background: '#19191d',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    borderRadius: 10,
                    padding: '14px 18px',
                  }}
                >
                  <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em' }}>
                    {data.profile.cadenceFormatted}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 4 }}>
                    Cadence
                  </div>
                </div>
              </div>

              {/* 2-COLUMN SPLIT ACTIVITY DASHBOARD matching Screenshot 2 */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1.6fr',
                  gap: 16,
                  alignItems: 'start',
                }}
              >
                {/* ================= LEFT CARD: ACTIONS & MOST ACTIVE SUBS ================= */}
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
                  {/* Title & Stats matching Screenshot 2 */}
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
                      Last {data.totalActions} actions
                    </div>
                    <div style={{ fontSize: 11.5, color: '#71717a', marginTop: 3 }}>
                      {data.postCount} posts · {data.commentCount} comments · avg {data.avgScore} score
                    </div>
                  </div>

                  {/* Section: Most active in */}
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 500, color: '#94a3b8', marginBottom: 12 }}>
                      Most active in
                    </div>

                    {data.mostActiveSubreddits.length === 0 ? (
                      <div style={{ fontSize: 11.5, color: '#71717a' }}>No subreddit activity found.</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {data.mostActiveSubreddits.map((sub) => (
                          <div key={sub.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                            {/* Subreddit Name & Count Row */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <a
                                href={`https://www.reddit.com/r/${sub.name}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  fontSize: 12,
                                  color: '#e4e4e7',
                                  textDecoration: 'none',
                                  fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                                }}
                                onMouseEnter={(e) => {
                                  e.currentTarget.style.textDecoration = 'underline';
                                }}
                                onMouseLeave={(e) => {
                                  e.currentTarget.style.textDecoration = 'none';
                                }}
                              >
                                {sub.prefixedName}
                              </a>
                              <span style={{ fontSize: 11.5, color: '#71717a' }}>{sub.count}</span>
                            </div>

                            {/* Progress bar matching Screenshot 2 */}
                            <div
                              style={{
                                width: '100%',
                                height: 3.5,
                                background: '#27272a',
                                borderRadius: 2,
                                overflow: 'hidden',
                              }}
                            >
                              <div
                                style={{
                                  width: `${sub.percentage}%`,
                                  height: '100%',
                                  background: '#3b82f6', // Blue fill matching Screenshot 2
                                  borderRadius: 2,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* ================= RIGHT CARD: RECENT ACTIVITY ================= */}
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
                  <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f4f4f5' }}>
                    Recent activity
                  </div>

                  {data.actions.length === 0 ? (
                    <div style={{ fontSize: 12, color: '#71717a' }}>No recent public activity available.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {data.actions.map((action) => (
                        <div
                          key={action.id}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 12,
                            padding: '8px 10px',
                            background: 'rgba(255, 255, 255, 0.015)',
                            borderRadius: 8,
                            transition: 'background 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.015)';
                          }}
                        >
                          {/* Activity Kind Icon matching Screenshot 2 */}
                          <div
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: 6,
                              background: 'rgba(59, 130, 246, 0.1)',
                              border: '1px solid rgba(59, 130, 246, 0.2)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              marginTop: 1,
                              color: '#60a5fa',
                            }}
                          >
                            {action.kind === 'comment' ? (
                              <MessageSquare size={12} />
                            ) : (
                              <FileText size={12} />
                            )}
                          </div>

                          {/* Action Title / Content & Subtitle matching Screenshot 2 */}
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1 }}>
                            <a
                              href={action.permalink}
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
                              {action.title}
                            </a>

                            <div style={{ fontSize: 11, color: '#71717a' }}>
                              {action.prefixedSubreddit} · {action.score} score · {action.timeAgo}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
