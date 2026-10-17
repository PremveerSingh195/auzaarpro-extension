import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  Shield,
  Tag,
  LayoutGrid,
  Columns,
  Plus,
  X,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { PRESET_DEVICES, DEFAULT_WORKSPACE_DEVICE_IDS } from './devices';
import { DeviceDef, ActiveDevice } from './types';
import { DeviceCard } from './DeviceCard';
import { AddDeviceModal } from './AddDeviceModal';

// Multi-device and Single-device touch view icons matching Image 2
const MultiViewIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
    <line x1="12" y1="3.5" x2="12" y2="20.5" />
    <line x1="3.5" y1="12" x2="20.5" y2="12" />
  </svg>
);

const SingleViewIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {/* Diagonal double arrows at top-left: ↖ ↘ */}
    <path d="M4 8l3.5-3.5" />
    <path d="M4 4.5h3" />
    <path d="M4 4.5v3" />
    <path d="M7.5 7.5H4.8" />
    <path d="M7.5 7.5V4.8" />
    {/* Touch / hand gesture silhouette */}
    <path d="M12.5 10a1.6 1.6 0 0 1 1.6 1.6v2" />
    <path d="M10 11.5V7a1.4 1.4 0 0 1 2.8 0v4.5" />
    <path d="M8 12.8a1.5 1.5 0 0 0-1.8 1.4c0 3 2.5 5.8 5.8 5.8h1.8c2.8 0 4.2-2 4.2-5v-2a1.5 1.5 0 0 0-3 0" />
  </svg>
);

interface ResponsiveViewerProps {
  onClose: () => void;
}

export const ResponsiveViewer: React.FC<ResponsiveViewerProps> = ({
  onClose,
}) => {
  // Initial URL: current tab URL if http/https, else default
  const getInitialUrl = () => {
    try {
      const href = window.location.href;
      if (href.startsWith('http://') || href.startsWith('https://')) {
        return href;
      }
    } catch {
      // Fallback
    }
    return 'https://example.com';
  };

  const [inputUrl, setInputUrl] = useState<string>(getInitialUrl());
  const [currentUrl, setCurrentUrl] = useState<string>(getInitialUrl());

  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [layoutMode, setLayoutMode] = useState<'horizontal' | 'grid'>('horizontal');
  const [viewMode, setViewMode] = useState<'multi' | 'single'>('multi');
  const [singleDeviceIndex, setSingleDeviceIndex] = useState<number>(0);

  // Add Device Modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  // Custom Devices Catalog
  const [allDevices, setAllDevices] = useState<DeviceDef[]>(PRESET_DEVICES);

  // Active Devices in Workspace (Initialized with 3 devices: iPhone 14 Pro, iPad Pro 12.9", MacBook Air 13")
  const [activeDevices, setActiveDevices] = useState<ActiveDevice[]>(() => {
    return DEFAULT_WORKSPACE_DEVICE_IDS.map((id) => {
      const def = PRESET_DEVICES.find((d) => d.id === id) || PRESET_DEVICES[0];
      return {
        instanceId: `inst-${id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        deviceId: def.id,
        name: def.name,
        category: def.category,
        width: def.width,
        height: def.height,
        isLandscape: false,
        scale: 1,
        reloadKey: 0,
      };
    });
  });

  const safeSingleIndex = Math.min(singleDeviceIndex, Math.max(0, activeDevices.length - 1));

  // Global zoom factor override (0 = auto-fit to window height)
  const [zoomMode, setZoomMode] = useState<number>(0);

  // Workspace container ref
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  // Handle URL submit
  const handleLoadUrl = (e?: React.FormEvent) => {
    e?.preventDefault();
    let target = inputUrl.trim();
    if (!target) return;
    if (!/^https?:\/\//i.test(target)) {
      target = `https://${target}`;
      setInputUrl(target);
    }
    setCurrentUrl(target);
  };

  // Calculate Auto-fit scale for a device based on viewport height (matching Image 1 percentages)
  const calculateDeviceScale = useCallback(
    (device: ActiveDevice, isSingle: boolean = false): number => {
      if (zoomMode > 0) return zoomMode;

      const effH = device.isLandscape ? device.width : device.height;
      const effW = device.isLandscape ? device.height : device.width;
      const availableH = Math.max(300, window.innerHeight - (isSingle ? 190 : 170));
      const availableW = Math.max(320, window.innerWidth - (isSingle ? 60 : 60));

      let scale = Math.min(availableH / effH, availableW / effW);

      if (isSingle) {
        if (device.category === 'mobile') {
          scale = Math.min(0.95, Math.max(0.45, scale));
        } else if (device.category === 'tablet') {
          scale = Math.min(0.75, Math.max(0.3, scale));
        } else {
          scale = Math.min(0.7, Math.max(0.25, scale));
        }
      } else {
        if (device.category === 'mobile') {
          scale = Math.min(0.85, Math.max(0.4, scale));
        } else if (device.category === 'tablet') {
          scale = Math.min(0.55, Math.max(0.3, scale));
        } else {
          scale = Math.min(0.45, Math.max(0.2, scale));
        }
      }

      return Math.round(scale * 100) / 100;
    },
    [zoomMode]
  );

  // Keyboard navigation for single view mode
  useEffect(() => {
    if (viewMode !== 'single' || activeDevices.length <= 1) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSingleDeviceIndex((prev) => (prev > 0 ? prev - 1 : activeDevices.length - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSingleDeviceIndex((prev) => (prev < activeDevices.length - 1 ? prev + 1 : 0));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, activeDevices.length]);

  // Rotate device orientation
  const handleRotate = (instanceId: string) => {
    setActiveDevices((prev) =>
      prev.map((dev) =>
        dev.instanceId === instanceId
          ? { ...dev, isLandscape: !dev.isLandscape }
          : dev
      )
    );
  };

  // Reload specific device iframe
  const handleReload = (instanceId: string) => {
    setActiveDevices((prev) =>
      prev.map((dev) =>
        dev.instanceId === instanceId
          ? { ...dev, reloadKey: dev.reloadKey + 1 }
          : dev
      )
    );
  };

  // Remove specific device
  const handleRemove = (instanceId: string) => {
    setActiveDevices((prev) => prev.filter((dev) => dev.instanceId !== instanceId));
  };

  // Toggle device from AddDeviceModal
  const handleToggleDeviceFromModal = (deviceDef: DeviceDef) => {
    const isAlreadyActive = activeDevices.some((d) => d.deviceId === deviceDef.id);

    if (isAlreadyActive) {
      // Remove
      setActiveDevices((prev) => prev.filter((d) => d.deviceId !== deviceDef.id));
    } else {
      // Add
      const newActive: ActiveDevice = {
        instanceId: `inst-${deviceDef.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        deviceId: deviceDef.id,
        name: deviceDef.name,
        category: deviceDef.category,
        width: deviceDef.width,
        height: deviceDef.height,
        isLandscape: false,
        scale: 1,
        reloadKey: 0,
      };
      setActiveDevices((prev) => [...prev, newActive]);
    }
  };

  // Add custom device from modal
  const handleAddCustomDevice = (newCustomDevice: DeviceDef) => {
    setAllDevices((prev) => [newCustomDevice, ...prev]);
    const newActive: ActiveDevice = {
      instanceId: `inst-${newCustomDevice.id}-${Date.now()}`,
      deviceId: newCustomDevice.id,
      name: newCustomDevice.name,
      category: newCustomDevice.category,
      width: newCustomDevice.width,
      height: newCustomDevice.height,
      isLandscape: false,
      scale: 1,
      reloadKey: 0,
    };
    setActiveDevices((prev) => [...prev, newActive]);
  };

  // Active Device IDs list for checkbox checks
  const activeDeviceIds = activeDevices.map((d) => d.deviceId);

  // ESC key closes Responsive Viewer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAddModalOpen) {
          setIsAddModalOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isAddModalOpen, onClose]);

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483646,
        background: '#0c0d12',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {/* ================= 1. TOP CONTROL BAR (Image 1) ================= */}
      <header
        style={{
          height: 50,
          background: '#121319',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 16px',
          gap: 12,
          flexShrink: 0,
          zIndex: 100,
        }}
      >
        {/* Left: Shield icon + URL bar + Load button */}
        <form
          onSubmit={handleLoadUrl}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flex: 1,
            maxWidth: 580,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              flex: 1,
              background: '#181922',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              borderRadius: 8,
              padding: '0 10px',
              height: 32,
              gap: 8,
              transition: 'border-color 0.15s ease',
            }}
          >
            <Shield size={14} color="#64748b" style={{ flexShrink: 0 }} />
            <input
              type="text"
              value={inputUrl}
              onChange={(e) => setInputUrl(e.target.value)}
              placeholder="Enter URL to preview..."
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                color: '#f8fafc',
                fontSize: 12.5,
                outline: 'none',
              }}
            />
          </div>

          <button
            type="submit"
            style={{
              background: '#1e212d',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              borderRadius: 8,
              padding: '0 12px',
              height: 32,
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#252938')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '#1e212d')}
          >
            Load
          </button>
        </form>

        {/* Right Action Controls: Labels, Layout, Camera, Add device, Close */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {/* Labels Toggle */}
          <button
            onClick={() => setShowLabels((prev) => !prev)}
            title="Toggle device labels"
            style={{
              background: showLabels ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.04)',
              border: showLabels ? '1px solid rgba(255, 255, 255, 0.18)' : '1px solid rgba(255, 255, 255, 0.08)',
              color: showLabels ? '#ffffff' : '#94a3b8',
              borderRadius: 8,
              height: 30,
              padding: '0 10px',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.12s ease',
            }}
          >
            <Tag size={13} strokeWidth={2} />
            <span>Labels</span>
          </button>

          {/* Segmented View Mode Toggle: Multi View vs Single View (Image 2) */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 8,
              padding: 2,
              gap: 2,
              height: 30,
              boxSizing: 'border-box',
            }}
          >
            {/* Multi-view Button */}
            <button
              onClick={() => setViewMode('multi')}
              title="Multi-device View"
              style={{
                background: viewMode === 'multi' ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                border: 'none',
                color: viewMode === 'multi' ? '#ffffff' : '#94a3b8',
                borderRadius: 6,
                width: 26,
                height: 24,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
            >
              <MultiViewIcon size={14} />
            </button>

            {/* Single-view Button */}
            <button
              onClick={() => setViewMode('single')}
              title="Single Device View"
              style={{
                background: viewMode === 'single' ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                border: 'none',
                color: viewMode === 'single' ? '#ffffff' : '#94a3b8',
                borderRadius: 6,
                width: 26,
                height: 24,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
            >
              <SingleViewIcon size={14} />
            </button>
          </div>

          {/* + Add device Button (matching Image 1) */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#ffffff',
              borderRadius: 8,
              height: 30,
              padding: '0 12px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
            }}
          >
            <Plus size={13} strokeWidth={2.5} />
            <span>Add device</span>
          </button>

          {/* Close X Button */}
          <button
            onClick={onClose}
            title="Exit Responsive Viewer"
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#94a3b8',
              borderRadius: 8,
              width: 30,
              height: 30,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 4,
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
            }}
          >
            <X size={15} />
          </button>
        </div>
      </header>

      {/* ================= 2. WORKSPACE CANVAS (Image 1) ================= */}
      <div
        ref={workspaceRef}
        style={{
          flex: 1,
          overflow: 'auto',
          background: '#0c0d12',
          padding: viewMode === 'single' ? '14px 24px 40px' : '28px 36px 40px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
        }}
      >
        {/* Single View Navigation Header Bar: [ < ]  • • •  [ > ] (matching Image 1) */}
        {viewMode === 'single' && activeDevices.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 8,
              padding: '3px 8px',
              marginBottom: 16,
            }}
          >
            {/* Previous Device */}
            <button
              onClick={() =>
                setSingleDeviceIndex((prev) =>
                  prev > 0 ? prev - 1 : activeDevices.length - 1
                )
              }
              title="Previous device (Left Arrow)"
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 5,
                width: 22,
                height: 22,
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
              }}
            >
              <ChevronLeft size={13} />
            </button>

            {/* Pagination Dots */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {activeDevices.map((dev, idx) => {
                const isActive = idx === safeSingleIndex;
                return (
                  <button
                    key={dev.instanceId}
                    onClick={() => setSingleDeviceIndex(idx)}
                    title={`View ${dev.name}`}
                    style={{
                      width: isActive ? 6 : 5,
                      height: isActive ? 6 : 5,
                      borderRadius: '50%',
                      background: isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.25)',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  />
                );
              })}
            </div>

            {/* Next Device */}
            <button
              onClick={() =>
                setSingleDeviceIndex((prev) =>
                  prev < activeDevices.length - 1 ? prev + 1 : 0
                )
              }
              title="Next device (Right Arrow)"
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 5,
                width: 22,
                height: 22,
                color: '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#94a3b8';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
              }}
            >
              <ChevronRight size={13} />
            </button>
          </div>
        )}

        {/* Viewport Canvas Body */}
        {viewMode === 'single' ? (
          /* SINGLE DEVICE VIEW */
          activeDevices.length > 0 && activeDevices[safeSingleIndex] ? (
            <DeviceCard
              key={activeDevices[safeSingleIndex].instanceId}
              device={activeDevices[safeSingleIndex]}
              url={currentUrl}
              showLabels={showLabels}
              scale={calculateDeviceScale(activeDevices[safeSingleIndex], true)}
              onRotate={handleRotate}
              onReload={handleReload}
              onRemove={handleRemove}
            />
          ) : null
        ) : (
          /* MULTI DEVICE VIEW */
          <div
            style={{
              display: layoutMode === 'horizontal' ? 'flex' : 'grid',
              gridTemplateColumns:
                layoutMode === 'grid' ? 'repeat(auto-fit, minmax(360px, 1fr))' : undefined,
              flexDirection: layoutMode === 'horizontal' ? 'row' : undefined,
              alignItems: 'flex-start',
              alignSelf: layoutMode === 'horizontal' ? 'flex-start' : undefined,
              width: layoutMode === 'horizontal' ? 'max-content' : '100%',
              minWidth: '100%',
              gap: 28,
              boxSizing: 'border-box',
            }}
          >
            {activeDevices.map((dev, idx) => {
              const scale = calculateDeviceScale(dev, false);
              const isLast = idx === activeDevices.length - 1;

              return (
                <DeviceCard
                  key={dev.instanceId}
                  device={dev}
                  url={currentUrl}
                  showLabels={showLabels}
                  scale={scale}
                  onRotate={handleRotate}
                  onReload={handleReload}
                  onRemove={handleRemove}
                  style={
                    layoutMode === 'horizontal' && isLast
                      ? { marginRight: 48 }
                      : undefined
                  }
                />
              );
            })}
          </div>
        )}

        {/* Empty Workspace prompt if all devices were removed */}
        {activeDevices.length === 0 && (
          <div
            style={{
              margin: 'auto',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              padding: 40,
            }}
          >
            <p style={{ color: '#94a3b8', fontSize: 14 }}>
              No devices currently in your workspace.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              style={{
                background: '#2563eb',
                border: 'none',
                color: '#ffffff',
                borderRadius: 8,
                padding: '9px 18px',
                fontSize: 13,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 4px 14px rgba(37, 99, 235, 0.4)',
              }}
            >
              <Plus size={15} />
              <span>Add Devices</span>
            </button>
          </div>
        )}
      </div>

      {/* ================= 3. ADD DEVICE MODAL (Image 2) ================= */}
      {isAddModalOpen && (
        <AddDeviceModal
          allDevices={allDevices}
          activeDeviceIds={activeDeviceIds}
          onToggleDevice={handleToggleDeviceFromModal}
          onAddCustomDevice={handleAddCustomDevice}
          onClose={() => setIsAddModalOpen(false)}
        />
      )}
    </div>,
    getShadowRootMount()
  );
};
