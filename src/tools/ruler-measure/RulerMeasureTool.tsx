import React, { useState } from 'react';
import {
  Pin,
  X,
  Copy,
  Check,
  Trash2,
  RotateCcw,
  MousePointerClick,
  Square,
  Crosshair,
  Hash,
  Sparkles,
} from 'lucide-react';
import { RulerMeasureIcon } from './RulerMeasureIcon';
import { MeasureMode, Measurement, GridConfig, GridSize } from './types';
import { formatMeasurementForClipboard } from './rulerEngine';
import { RulerMeasureOverlay } from './RulerMeasureOverlay';

interface RulerMeasureToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const RulerMeasureTool: React.FC<RulerMeasureToolProps> = ({
  onClose,
  isPinned = true,
  onTogglePin,
}) => {
  const [activeMode, setActiveMode] = useState<MeasureMode>('element');
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [grid, setGrid] = useState<GridConfig>({ enabled: false, size: 20 });
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [hoveredMeasurementId, setHoveredMeasurementId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleAddMeasurement = (data: Omit<Measurement, 'id' | 'timestamp'>) => {
    const newMeasurement: Measurement = {
      ...data,
      id: `m_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
    };
    setMeasurements((prev) => [newMeasurement, ...prev]);
  };

  const handleDeleteMeasurement = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setMeasurements((prev) => prev.filter((m) => m.id !== id));
    if (hoveredMeasurementId === id) setHoveredMeasurementId(null);
  };

  const handleClearAll = () => {
    setMeasurements([]);
    setHoveredMeasurementId(null);
  };

  const handleCopy = (m: Measurement, e: React.MouseEvent) => {
    e.stopPropagation();
    const text = formatMeasurementForClipboard(m);
    navigator.clipboard.writeText(text);
    setCopiedId(m.id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleSelectGridSize = (size: GridSize) => {
    setGrid((prev) => ({
      enabled: true,
      size,
    }));
  };

  const toggleGrid = () => {
    setGrid((prev) => ({
      ...prev,
      enabled: !prev.enabled,
    }));
  };

  // Status text based on current active mode and pause state
  const getStatusText = () => {
    if (isPaused) return 'Paused · click Resume to measure';
    if (activeMode === 'element') return 'Hover an element · click to capture';
    if (activeMode === 'rectangle') return 'Drag a rectangle to measure';
    return 'Click two points · distance · angle · ΔX / ΔY';
  };

  return (
    <>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          width: '100%',
          background: '#141518',
          color: '#f8fafc',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          userSelect: 'none',
          overflow: 'hidden',
        }}
      >
        {/* 1. Header Bar */}
        <div
          data-popup-header="true"
          title="Click and drag to reposition • Double-click to reset"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: '#16181d',
            flexShrink: 0,
            cursor: 'grab',
            userSelect: 'none',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: 'rgba(251, 113, 133, 0.12)',
                border: '1px solid rgba(251, 113, 133, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fb7185',
              }}
            >
              <RulerMeasureIcon size={16} color="#fb7185" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em', color: '#fff' }}>
                Ruler & Measure
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin Panel' : 'Pin Panel'}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: 'none',
                  background: isPinned ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                  color: isPinned ? '#38bdf8' : '#94a3b8',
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
              title="Close Panel"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: 'none',
                background: 'transparent',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        {/* 2. Status & Pause Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px 8px 16px',
            flexShrink: 0,
            gap: 10,
          }}
        >
          {/* Status Message with blue indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: isPaused ? '#94a3b8' : '#38bdf8',
                boxShadow: isPaused ? 'none' : '0 0 8px #38bdf8',
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: 12.5,
                color: isPaused ? '#94a3b8' : '#e2e8f0',
                fontWeight: 500,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {getStatusText()}
            </span>
          </div>

          {/* Pause / Resume Button */}
          <button
            onClick={() => setIsPaused((prev) => !prev)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 12px',
              borderRadius: 9999,
              border: isPaused ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.12)',
              background: isPaused ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.05)',
              color: isPaused ? '#38bdf8' : '#e2e8f0',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'all 0.15s ease',
            }}
          >
            <span style={{ fontSize: 11, opacity: 0.85, fontFamily: 'serif', fontStyle: 'italic' }}>χ²</span>
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>
        </div>

        {/* 3. Segmented Control for Modes */}
        <div style={{ padding: '0 16px 10px 16px', flexShrink: 0 }}>
          <div
            style={{
              background: '#191b22',
              borderRadius: 10,
              padding: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              border: '1px solid rgba(255, 255, 255, 0.05)',
            }}
          >
            {/* Element Mode */}
            <button
              onClick={() => {
                setActiveMode('element');
                setIsPaused(false);
              }}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '7px 10px',
                borderRadius: 8,
                border: 'none',
                background: activeMode === 'element' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                color: activeMode === 'element' ? '#ffffff' : '#94a3b8',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <MousePointerClick size={14} color={activeMode === 'element' ? '#fb7185' : 'currentColor'} />
              <span>Element</span>
            </button>

            {/* Rectangle Mode */}
            <button
              onClick={() => {
                setActiveMode('rectangle');
                setIsPaused(false);
              }}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '7px 10px',
                borderRadius: 8,
                border: 'none',
                background: activeMode === 'rectangle' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                color: activeMode === 'rectangle' ? '#ffffff' : '#94a3b8',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <span style={{ fontSize: 11, fontFamily: 'serif', fontStyle: 'italic', opacity: 0.85 }}>χ²</span>
              <span>Rectangle</span>
            </button>

            {/* Distance Mode */}
            <button
              onClick={() => {
                setActiveMode('distance');
                setIsPaused(false);
              }}
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '7px 10px',
                borderRadius: 8,
                border: 'none',
                background: activeMode === 'distance' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                color: activeMode === 'distance' ? '#ffffff' : '#94a3b8',
                fontSize: 12.5,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <Crosshair size={14} color={activeMode === 'distance' ? '#38bdf8' : 'currentColor'} />
              <span>Distance</span>
            </button>
          </div>
        </div>

        {/* 4. Grid Options Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '0 16px 14px 16px',
            flexShrink: 0,
          }}
        >
          {/* # Grid Toggle */}
          <button
            onClick={toggleGrid}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              borderRadius: 8,
              border: grid.enabled ? '1px solid rgba(56, 189, 248, 0.4)' : '1px solid rgba(255, 255, 255, 0.08)',
              background: grid.enabled ? 'rgba(56, 189, 248, 0.15)' : 'rgba(255, 255, 255, 0.04)',
              color: grid.enabled ? '#38bdf8' : '#94a3b8',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Hash size={13} />
            <span>Grid</span>
          </button>

          {/* Spacing Pills: 20px, 50px, 100px */}
          {([20, 50, 100] as GridSize[]).map((size) => {
            const isSelected = grid.enabled && grid.size === size;
            return (
              <button
                key={size}
                onClick={() => handleSelectGridSize(size)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: isSelected
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid rgba(255, 255, 255, 0.06)',
                  background: isSelected ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                  color: isSelected ? '#ffffff' : '#94a3b8',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {size}px
              </button>
            );
          })}
        </div>

        {/* 5. Measurements Container Card */}
        <div style={{ flex: 1, padding: '0 16px 16px 16px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              flex: 1,
              background: '#191b22',
              borderRadius: 12,
              border: '1px solid rgba(255, 255, 255, 0.07)',
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Measurements Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 12,
                flexShrink: 0,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.01em' }}>
                Measurements
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {/* Count Badge */}
                <span
                  style={{
                    background: 'rgba(255, 255, 255, 0.08)',
                    borderRadius: 9999,
                    padding: '2px 8px',
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#94a3b8',
                  }}
                >
                  {measurements.length}
                </span>

                {/* Clear All Button */}
                {measurements.length > 0 && (
                  <button
                    onClick={handleClearAll}
                    title="Clear all measurements"
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      background: 'rgba(255, 255, 255, 0.04)',
                      color: '#94a3b8',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#ef4444';
                      e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#94a3b8';
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
                    }}
                  >
                    <RotateCcw size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* List or Empty State */}
            {measurements.length === 0 ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  color: '#64748b',
                  padding: '20px 0',
                }}
              >
                <div style={{ opacity: 0.35 }}>
                  <RulerMeasureIcon size={28} color="#94a3b8" />
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8' }}>
                  No measurements yet
                </div>
              </div>
            ) : (
              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  paddingRight: 2,
                }}
              >
                {measurements.map((m) => {
                  const isHovered = hoveredMeasurementId === m.id;
                  const isCopied = copiedId === m.id;

                  return (
                    <div
                      key={m.id}
                      onMouseEnter={() => setHoveredMeasurementId(m.id)}
                      onMouseLeave={() => setHoveredMeasurementId(null)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        borderRadius: 10,
                        background: isHovered ? 'rgba(56, 189, 248, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                        border: isHovered
                          ? '1px solid rgba(56, 189, 248, 0.3)'
                          : '1px solid rgba(255, 255, 255, 0.05)',
                        transition: 'all 0.12s ease',
                        gap: 10,
                      }}
                    >
                      {/* Left Blue Icon Badge */}
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          background: 'rgba(56, 189, 248, 0.12)',
                          border: '1px solid rgba(56, 189, 248, 0.25)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          color: '#38bdf8',
                        }}
                      >
                        <RulerMeasureIcon size={16} color="#38bdf8" />
                      </div>

                      {/* Middle Details */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            fontSize: 13,
                            color: '#ffffff',
                            fontWeight: 600,
                            lineHeight: 1.3,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {m.type === 'distance' ? (
                            <>
                              <span>{m.distance} px</span>
                              <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 400 }}>
                                {m.angle}°
                              </span>
                            </>
                          ) : (
                            <>
                              <span>
                                {m.width} × {m.height}
                              </span>
                              <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 400 }}>px</span>
                            </>
                          )}
                          {m.selector && (
                            <span
                              style={{
                                fontSize: 11.5,
                                color: '#94a3b8',
                                fontWeight: 400,
                                marginLeft: 2,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {m.selector}
                            </span>
                          )}
                        </div>

                        {/* Coordinates / Deltas */}
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                          {m.type === 'distance' ? (
                            <span>
                              ΔX: {m.deltaX}px · ΔY: {m.deltaY}px
                            </span>
                          ) : (
                            <span>
                              at {m.x}, {m.y}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Right Action Buttons */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        {/* Copy */}
                        <button
                          onClick={(e) => handleCopy(m, e)}
                          title="Copy measurement details"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 6,
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            background: 'rgba(255, 255, 255, 0.04)',
                            color: isCopied ? '#22c55e' : '#cbd5e1',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
                          onMouseLeave={(e) =>
                            (e.currentTarget.style.color = isCopied ? '#22c55e' : '#cbd5e1')
                          }
                        >
                          {isCopied ? <Check size={13} /> : <Copy size={13} />}
                        </button>

                        {/* Delete */}
                        <button
                          onClick={(e) => handleDeleteMeasurement(m.id, e)}
                          title="Delete measurement"
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 6,
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            background: 'rgba(255, 255, 255, 0.04)',
                            color: '#94a3b8',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 6. On-Page Visual Overlay */}
      <RulerMeasureOverlay
        activeMode={activeMode}
        isPaused={isPaused}
        grid={grid}
        measurements={measurements}
        hoveredMeasurementId={hoveredMeasurementId}
        onAddMeasurement={handleAddMeasurement}
      />
    </>
  );
};
