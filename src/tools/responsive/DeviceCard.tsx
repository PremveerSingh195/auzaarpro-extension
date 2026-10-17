import React, { useState, useRef } from 'react';
import {
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  RotateCw,
  RotateCcw,
  X,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';
import { ActiveDevice, DeviceCategory } from './types';

interface DeviceCardProps {
  device: ActiveDevice;
  url: string;
  showLabels: boolean;
  scale: number;
  onRotate: (instanceId: string) => void;
  onReload: (instanceId: string) => void;
  onRemove: (instanceId: string) => void;
  style?: React.CSSProperties;
}

export const DeviceCard: React.FC<DeviceCardProps> = ({
  device,
  url,
  showLabels,
  scale,
  onRotate,
  onReload,
  onRemove,
  style,
}) => {
  const [iframeError, setIframeError] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Effective dimensions based on orientation
  const effW = device.isLandscape ? device.height : device.width;
  const effH = device.isLandscape ? device.width : device.height;

  // Scaled dimensions on screen
  const scaledW = Math.round(effW * scale);
  const scaledH = Math.round(effH * scale);

  // Category Icon helper
  const getCategoryIcon = (cat: DeviceCategory) => {
    switch (cat) {
      case 'mobile':
        return <Smartphone size={13} strokeWidth={2} style={{ color: '#94a3b8' }} />;
      case 'tablet':
        return <Tablet size={13} strokeWidth={2} style={{ color: '#94a3b8' }} />;
      case 'laptop':
        return <Laptop size={13} strokeWidth={2} style={{ color: '#94a3b8' }} />;
      case 'desktop':
        return <Monitor size={13} strokeWidth={2} style={{ color: '#94a3b8' }} />;
    }
  };

  const handleIframeLoad = () => {
    setIsLoading(false);
    setIframeError(false);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        flexShrink: 0,
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        ...style,
      }}
    >
      {/* 1. Device Header Bar (Device name, dimensions, scale %, rotate, reload, remove) */}
      {showLabels && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: scaledW,
            minWidth: 160,
            padding: '2px 4px',
            fontSize: 11.5,
            color: '#94a3b8',
          }}
        >
          {/* Left: Icon, Name, Dimensions, Zoom % */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
            {getCategoryIcon(device.category)}
            <span
              style={{
                color: '#e2e8f0',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {device.name}
            </span>
            <span style={{ color: '#64748b', fontSize: 11, fontVariantNumeric: 'tabular-nums' }}>
              {effW} × {effH}
            </span>
            <span style={{ color: '#64748b', fontSize: 11 }}>
              · {Math.round(scale * 100)}%
            </span>
          </div>

          {/* Right: Actions (Rotate, Reload, Close) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
            {/* Rotate */}
            <button
              onClick={() => onRotate(device.instanceId)}
              title={device.isLandscape ? 'Switch to Portrait' : 'Switch to Landscape'}
              style={{
                background: device.isLandscape ? 'rgba(37, 99, 235, 0.2)' : 'transparent',
                border: 'none',
                color: device.isLandscape ? '#60a5fa' : '#94a3b8',
                borderRadius: 5,
                width: 22,
                height: 22,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = device.isLandscape ? '#60a5fa' : '#94a3b8')}
            >
              <RotateCcw size={12} strokeWidth={2} />
            </button>

            {/* Reload */}
            <button
              onClick={() => {
                setIsLoading(true);
                onReload(device.instanceId);
              }}
              title="Reload frame"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                borderRadius: 5,
                width: 22,
                height: 22,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
            >
              <RotateCw size={12} strokeWidth={2} />
            </button>

            {/* Remove */}
            <button
              onClick={() => onRemove(device.instanceId)}
              title="Remove device"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                borderRadius: 5,
                width: 22,
                height: 22,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ef4444';
                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <X size={12} strokeWidth={2} />
            </button>
          </div>
        </div>
      )}

      {/* 2. Scaled Frame Screen Container */}
      <div
        style={{
          width: scaledW,
          height: scaledH,
          borderRadius: device.category === 'mobile' ? 14 : device.category === 'tablet' ? 10 : 6,
          overflow: 'hidden',
          background: '#ffffff',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.08)',
          position: 'relative',
        }}
      >
        {/* Loading Spinner / Indicator */}
        {isLoading && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: '#0e1017',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              zIndex: 10,
              color: '#94a3b8',
              fontSize: 11.5,
            }}
          >
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: '50%',
                border: '2px solid rgba(255, 255, 255, 0.1)',
                borderTopColor: '#3b82f6',
                animation: 'spin 0.7s linear infinite',
              }}
            />
            <span>Loading view…</span>
          </div>
        )}

        {/* Scaled Wrapper containing the exact-resolution iframe */}
        <div
          style={{
            width: effW,
            height: effH,
            transform: `scale(${scale})`,
            transformOrigin: '0 0',
            position: 'absolute',
            top: 0,
            left: 0,
          }}
        >
          <iframe
            ref={iframeRef}
            key={`${device.instanceId}-${device.reloadKey}`}
            src={url}
            title={`${device.name} Viewport`}
            allow="camera; microphone; geolocation; clipboard-read; clipboard-write; display-capture; autoplay"
            onLoad={handleIframeLoad}
            onError={() => {
              setIsLoading(false);
              setIframeError(true);
            }}
            style={{
              width: '100%',
              height: '100%',
              border: 'none',
              background: '#ffffff',
              display: 'block',
            }}
          />
        </div>
      </div>
    </div>
  );
};
