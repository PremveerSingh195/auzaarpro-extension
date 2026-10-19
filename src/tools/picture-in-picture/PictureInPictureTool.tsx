import React, { useState, useEffect, useRef } from 'react';
import {
  PictureInPicture2,
  Wand2,
  Pin,
  X,
  Play,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Tv,
  Video,
  Layers,
} from 'lucide-react';
import { VideoItem, PipSettings } from './types';
import {
  scanPageVideos,
  toggleVideoPip,
  exitPip,
  unlockAllPageVideos,
} from './pipEngine';
import { VideoCard } from './VideoCard';

interface PictureInPictureToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

const SETTINGS_KEY = 'auzaar_pip_settings';

export const PictureInPictureTool: React.FC<PictureInPictureToolProps> = ({
  onClose,
  onSwitchTool,
  isPinned = false,
  onTogglePin,
}) => {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [autoPip, setAutoPip] = useState<boolean>(false);
  const [bypassRestrictions, setBypassRestrictions] = useState<boolean>(true);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Scan and refresh video states
  const refreshVideos = () => {
    const list = scanPageVideos();
    setVideos(list);
  };

  // Initial scan and live polling while panel is open
  useEffect(() => {
    refreshVideos();
    const interval = setInterval(() => {
      refreshVideos();
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Load saved preferences from chrome.storage.local
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.get([SETTINGS_KEY], (res) => {
        if (res?.[SETTINGS_KEY]) {
          const s = res[SETTINGS_KEY] as PipSettings;
          if (typeof s.autoPipOnTabSwitch === 'boolean') setAutoPip(s.autoPipOnTabSwitch);
          if (typeof s.bypassRestrictions === 'boolean') setBypassRestrictions(s.bypassRestrictions);
        }
      });
    }
  }, []);

  // Save preferences
  const savePreferences = (newAutoPip: boolean, newBypass: boolean) => {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.set({
        [SETTINGS_KEY]: {
          autoPipOnTabSwitch: newAutoPip,
          bypassRestrictions: newBypass,
          playbackSpeed: 1,
        },
      }).catch(() => {});
    }
  };

  // Auto-PiP on Tab Switch listener
  useEffect(() => {
    if (!autoPip) return;

    let autoPiPVideo: HTMLVideoElement | null = null;

    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'hidden') {
        // Tab hidden: pop out the first playing video
        const currentVideos = scanPageVideos();
        const playing = currentVideos.find((v) => !v.paused && !v.isPip);
        if (playing) {
          try {
            await playing.element.requestPictureInPicture();
            autoPiPVideo = playing.element;
          } catch {
            // Ignore error
          }
        }
      } else if (document.visibilityState === 'visible') {
        // Tab visible: if we auto-popped this video, exit PiP
        if (autoPiPVideo && document.pictureInPictureElement === autoPiPVideo) {
          try {
            await document.exitPictureInPicture();
          } catch {
            // Ignore error
          }
          autoPiPVideo = null;
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [autoPip]);

  // Unlock restrictions on mount if enabled
  useEffect(() => {
    if (bypassRestrictions) {
      unlockAllPageVideos();
    }
  }, [bypassRestrictions]);

  // Pop out primary video (the playing one or the first one)
  const handlePrimaryPip = async () => {
    if (videos.length === 0) return;
    const playing = videos.find((v) => !v.paused) || videos[0];
    try {
      await toggleVideoPip(playing.element);
      refreshVideos();
    } catch (err: any) {
      setFeedbackMsg(err.message || 'Error triggering PiP');
      setTimeout(() => setFeedbackMsg(null), 2500);
    }
  };

  // Unlock all videos with feedback
  const handleUnlock = () => {
    const count = unlockAllPageVideos();
    setFeedbackMsg(`Unlocked restrictions on ${count} video(s)`);
    setTimeout(() => setFeedbackMsg(null), 2500);
    refreshVideos();
  };

  // Esc key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const activePipVideo = videos.find((v) => v.isPip);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        background: '#121318',
        color: '#e2e8f0',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        userSelect: 'none',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* ================= 1. HEADER ================= */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          height: 48,
          padding: '0 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          flexShrink: 0,
          background: '#14151b',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        {/* Left: Icon + Title + Status dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: '#1c1d25',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <PictureInPicture2 size={16} strokeWidth={2.2} />
          </div>

          <span style={{ fontWeight: 700, fontSize: 14, color: '#ffffff', letterSpacing: '-0.01em' }}>
            Picture-in-Picture
          </span>

          {/* Glowing Green Dot */}
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 8px #22c55e',
              display: 'inline-block',
            }}
          />
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Wand / Refresh button */}
          <button
            onClick={() => {
              refreshVideos();
              setFeedbackMsg('Page scanned for videos');
              setTimeout(() => setFeedbackMsg(null), 1500);
            }}
            title={feedbackMsg || 'Rescan page for videos'}
            style={{
              background: feedbackMsg ? 'rgba(34, 197, 94, 0.2)' : 'transparent',
              border: feedbackMsg ? '1px solid rgba(34, 197, 94, 0.4)' : 'none',
              color: feedbackMsg ? '#4ade80' : '#94a3b8',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (!feedbackMsg) e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              if (!feedbackMsg) e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <Wand2 size={16} strokeWidth={1.8} />
          </button>

          {/* Pin */}
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin panel' : 'Pin panel open'}
              style={{
                background: isPinned ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                border: 'none',
                color: isPinned ? '#60a5fa' : '#94a3b8',
                cursor: 'pointer',
                padding: 6,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                if (!isPinned) e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                if (!isPinned) e.currentTarget.style.color = '#94a3b8';
              }}
            >
              <Pin size={16} strokeWidth={1.8} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
            </button>
          )}

          {/* Close */}
          <button
            onClick={onClose}
            title="Close (Esc)"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* ================= 2. SCROLLABLE MAIN BODY ================= */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* HERO BANNER CARD */}
        <div
          style={{
            background: '#16171e',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 14,
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: activePipVideo ? 'rgba(34, 197, 94, 0.15)' : '#1f212a',
                  border: activePipVideo ? '1px solid rgba(34, 197, 94, 0.3)' : '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: activePipVideo ? '#4ade80' : '#cbd5e1',
                }}
              >
                <Tv size={18} strokeWidth={2} />
              </div>

              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#ffffff' }}>
                  {activePipVideo ? 'Playing in PiP' : `${videos.length} Video${videos.length === 1 ? '' : 's'} Found`}
                </div>
                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>
                  {activePipVideo
                    ? 'Float window is currently active'
                    : videos.length > 0
                    ? 'Ready to float on top of other windows'
                    : 'No HTML5 videos detected on this page'}
                </div>
              </div>
            </div>
          </div>

          {videos.length > 0 && (
            <button
              onClick={handlePrimaryPip}
              style={{
                width: '100%',
                background: activePipVideo ? 'rgba(239, 68, 68, 0.15)' : '#2563eb',
                border: activePipVideo ? '1px solid rgba(239, 68, 68, 0.35)' : 'none',
                color: activePipVideo ? '#f87171' : '#ffffff',
                borderRadius: 10,
                padding: '10px 14px',
                fontSize: 13,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                cursor: 'pointer',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                if (!activePipVideo) e.currentTarget.style.background = '#1d4ed8';
              }}
              onMouseLeave={(e) => {
                if (!activePipVideo) e.currentTarget.style.background = '#2563eb';
              }}
            >
              <PictureInPicture2 size={16} strokeWidth={2.2} />
              <span>{activePipVideo ? 'Exit Picture-in-Picture' : 'Pop out video'}</span>
            </button>
          )}
        </div>

        {/* Feedback message banner if any */}
        {feedbackMsg && (
          <div
            style={{
              padding: '7px 12px',
              borderRadius: 8,
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              color: '#4ade80',
              fontSize: 11.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'auzaar-fade-in 0.15s ease',
            }}
          >
            {feedbackMsg}
          </div>
        )}

        {/* SETTINGS & TOGGLES CARD */}
        <div
          style={{
            background: '#16171e',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 14,
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: '#64748b',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            PREFERENCES
          </div>

          {/* Auto-PiP on Tab Switch */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
            onClick={() => {
              const next = !autoPip;
              setAutoPip(next);
              savePreferences(next, bypassRestrictions);
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#ffffff' }}>
                Auto-PiP on Tab Switch
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>
                Pops out playing video when switching to other tabs
              </div>
            </div>

            <div style={{ color: autoPip ? '#3b82f6' : '#64748b', transition: 'color 0.15s ease' }}>
              {autoPip ? <ToggleRight size={26} /> : <ToggleLeft size={26} />}
            </div>
          </div>

          <div style={{ height: 1, background: 'rgba(255, 255, 255, 0.06)' }} />

          {/* Bypass Anti-PiP Restrictions */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer',
            }}
            onClick={() => {
              const next = !bypassRestrictions;
              setBypassRestrictions(next);
              savePreferences(autoPip, next);
              if (next) handleUnlock();
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#ffffff' }}>
                Unlock Anti-PiP Restrictions
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 1 }}>
                Removes site blocks preventing Picture-in-Picture
              </div>
            </div>

            <div style={{ color: bypassRestrictions ? '#3b82f6' : '#64748b', transition: 'color 0.15s ease' }}>
              {bypassRestrictions ? <ToggleRight size={26} /> : <ToggleLeft size={26} />}
            </div>
          </div>
        </div>

        {/* DETECTED VIDEOS LIST */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: '#64748b',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            PAGE VIDEOS ({videos.length})
          </div>

          {videos.map((v) => (
            <VideoCard key={v.id} video={v} onRefresh={refreshVideos} />
          ))}

          {videos.length === 0 && (
            <div
              style={{
                padding: '36px 16px',
                textAlign: 'center',
                color: '#64748b',
                background: '#16171e',
                borderRadius: 14,
                border: '1px dashed rgba(255, 255, 255, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Video size={28} color="#475569" />
              <div style={{ fontSize: 13, fontWeight: 500 }}>No videos detected on this page</div>
              <div style={{ fontSize: 11.5, color: '#94a3b8', maxWidth: 260 }}>
                Navigate to YouTube, Vimeo, Netflix or any page playing video, then click rescan.
              </div>
              <button
                onClick={refreshVideos}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#cbd5e1',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: 12,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: 4,
                }}
              >
                <RotateCcw size={12} />
                <span>Rescan page</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ================= 3. FOOTER ================= */}
      <div
        style={{
          height: 36,
          background: '#0e0f12',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          fontSize: 11,
          color: '#64748b',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <kbd
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 4,
                padding: '1px 5px',
                color: '#cbd5e1',
                fontSize: 10,
                fontFamily: 'inherit',
              }}
            >
              Esc
            </kbd>
            <span>close</span>
          </div>

          <div
            onClick={onSwitchTool}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              cursor: onSwitchTool ? 'pointer' : 'default',
            }}
          >
            <kbd
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 4,
                padding: '1px 5px',
                color: '#cbd5e1',
                fontSize: 10,
                fontFamily: 'inherit',
              }}
            >
              ⌘K
            </kbd>
            <span>switch tool</span>
          </div>
        </div>

        <div style={{ fontSize: 10.5, color: '#94a3b8' }}>
          <span>⌘+Shift+P</span>
        </div>
      </div>
    </div>
  );
};
