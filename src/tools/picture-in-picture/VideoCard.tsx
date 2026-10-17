import React from 'react';
import {
  PictureInPicture2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  ExternalLink,
  Check,
} from 'lucide-react';
import { VideoItem } from './types';
import { toggleVideoPip, formatTime } from './pipEngine';

interface VideoCardProps {
  video: VideoItem;
  onRefresh: () => void;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, onRefresh }) => {
  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (video.element.paused) {
      video.element.play().catch(() => {});
    } else {
      video.element.pause();
    }
    onRefresh();
  };

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    video.element.muted = !video.element.muted;
    onRefresh();
  };

  const handleSetSpeed = (e: React.MouseEvent, speed: number) => {
    e.stopPropagation();
    video.element.playbackRate = speed;
    onRefresh();
  };

  const handleTogglePip = async () => {
    try {
      await toggleVideoPip(video.element);
      onRefresh();
    } catch (err: any) {
      alert(`PiP error: ${err.message || 'Could not enter Picture-in-Picture'}`);
    }
  };

  const progress =
    video.duration > 0 ? Math.min(100, (video.currentTime / video.duration) * 100) : 0;

  return (
    <div
      style={{
        background: '#16171e',
        border: video.isPip
          ? '1.5px solid rgba(59, 130, 246, 0.5)'
          : '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: 14,
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
        boxShadow: video.isPip ? '0 4px 16px rgba(59, 130, 246, 0.15)' : 'none',
        transition: 'all 0.15s ease',
      }}
    >
      {/* Title & Playing Status */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: video.paused ? '#64748b' : '#22c55e',
              boxShadow: video.paused ? 'none' : '0 0 8px #22c55e',
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: '#ffffff',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={video.title}
          >
            {video.title}
          </span>
        </div>

        {video.isPip && (
          <span
            style={{
              background: 'rgba(59, 130, 246, 0.15)',
              border: '1px solid rgba(59, 130, 246, 0.3)',
              color: '#60a5fa',
              borderRadius: 6,
              padding: '2px 7px',
              fontSize: 10.5,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              flexShrink: 0,
            }}
          >
            Active PiP
          </span>
        )}
      </div>

      {/* Progress Bar & Timestamp */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div
          style={{
            height: 3,
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progress}%`,
              background: '#3b82f6',
              transition: 'width 0.2s linear',
            }}
          />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8' }}>
          <span>{formatTime(video.currentTime)}</span>
          <span>{video.duration > 0 ? formatTime(video.duration) : 'Live'}</span>
        </div>
      </div>

      {/* Playback Controls & Speed */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Play / Pause */}
          <button
            onClick={handleTogglePlay}
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {video.paused ? <Play size={13} fill="#ffffff" /> : <Pause size={13} fill="#ffffff" />}
          </button>

          {/* Mute / Unmute */}
          <button
            onClick={handleToggleMute}
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: video.muted ? '#f87171' : '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            {video.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
          </button>
        </div>

        {/* Speed Selector */}
        <div style={{ display: 'flex', gap: 4 }}>
          {[1, 1.25, 1.5, 2].map((spd) => {
            const isCurrent = Math.abs(video.playbackRate - spd) < 0.05;
            return (
              <button
                key={spd}
                onClick={(e) => handleSetSpeed(e, spd)}
                style={{
                  background: isCurrent ? '#232530' : 'transparent',
                  border: isCurrent ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid transparent',
                  borderRadius: 6,
                  padding: '2px 6px',
                  color: isCurrent ? '#ffffff' : '#94a3b8',
                  fontSize: 10.5,
                  fontWeight: isCurrent ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {spd}x
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary PiP Action Button */}
      <button
        onClick={handleTogglePip}
        style={{
          width: '100%',
          background: video.isPip ? 'rgba(239, 68, 68, 0.15)' : '#2563eb',
          border: video.isPip ? '1px solid rgba(239, 68, 68, 0.35)' : 'none',
          color: video.isPip ? '#f87171' : '#ffffff',
          borderRadius: 10,
          padding: '10px 14px',
          fontSize: 13,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 7,
          cursor: 'pointer',
          transition: 'all 0.15s ease',
        }}
        onMouseEnter={(e) => {
          if (!video.isPip) e.currentTarget.style.background = '#1d4ed8';
        }}
        onMouseLeave={(e) => {
          if (!video.isPip) e.currentTarget.style.background = '#2563eb';
        }}
      >
        <PictureInPicture2 size={15} strokeWidth={2.2} />
        <span>{video.isPip ? 'Exit Picture-in-Picture' : 'Pop out in PiP'}</span>
      </button>
    </div>
  );
};
