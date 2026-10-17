import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { MeasureMode, Measurement, GridConfig } from './types';
import { getElementCompactSelector, calculateDistance } from './rulerEngine';

interface RulerMeasureOverlayProps {
  activeMode: MeasureMode;
  isPaused: boolean;
  grid: GridConfig;
  measurements: Measurement[];
  hoveredMeasurementId: string | null;
  onAddMeasurement: (m: Omit<Measurement, 'id' | 'timestamp'>) => void;
  onClearDistanceStart?: () => void;
}

export const RulerMeasureOverlay: React.FC<RulerMeasureOverlayProps> = ({
  activeMode,
  isPaused,
  grid,
  measurements,
  hoveredMeasurementId,
  onAddMeasurement,
}) => {
  // Element mode state
  const [hoveredEl, setHoveredEl] = useState<Element | null>(null);
  const [hoveredRect, setHoveredRect] = useState<DOMRect | null>(null);
  const [hoveredSelector, setHoveredSelector] = useState<string>('');

  // Rectangle mode drag state
  const [rectStart, setRectStart] = useState<{ x: number; y: number } | null>(null);
  const [rectCurrent, setRectCurrent] = useState<{ x: number; y: number } | null>(null);
  const [isDraggingRect, setIsDraggingRect] = useState<boolean>(false);

  // Distance mode state
  const [distanceStart, setDistanceStart] = useState<{ x: number; y: number } | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  // Briefly flash outline after capturing
  const [flashBox, setFlashBox] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  // Mouse move handler
  useEffect(() => {
    if (isPaused) return;

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('tool-box-root, auzaar-pro-root')) {
        setHoveredEl(null);
        setHoveredRect(null);
        return;
      }

      setMousePos({ x: e.clientX, y: e.clientY });

      // Element mode
      if (activeMode === 'element') {
        if (target && target !== document.body && target !== document.documentElement) {
          setHoveredEl(target);
          const r = target.getBoundingClientRect();
          setHoveredRect(r);
          setHoveredSelector(getElementCompactSelector(target));
        } else {
          setHoveredEl(null);
          setHoveredRect(null);
        }
      }

      // Rectangle dragging
      if (activeMode === 'rectangle' && isDraggingRect) {
        setRectCurrent({ x: e.clientX, y: e.clientY });
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { capture: true, passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove, { capture: true });
  }, [activeMode, isPaused, isDraggingRect]);

  // Click & Drag handlers
  useEffect(() => {
    if (isPaused) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('tool-box-root, auzaar-pro-root')) return;

      if (activeMode === 'rectangle') {
        e.preventDefault();
        e.stopPropagation();
        setRectStart({ x: e.clientX, y: e.clientY });
        setRectCurrent({ x: e.clientX, y: e.clientY });
        setIsDraggingRect(true);
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('tool-box-root, auzaar-pro-root')) return;

      if (activeMode === 'rectangle' && isDraggingRect && rectStart) {
        e.preventDefault();
        e.stopPropagation();
        const endX = e.clientX;
        const endY = e.clientY;

        const left = Math.min(rectStart.x, endX);
        const top = Math.min(rectStart.y, endY);
        const width = Math.abs(endX - rectStart.x);
        const height = Math.abs(endY - rectStart.y);

        if (width >= 4 && height >= 4) {
          onAddMeasurement({
            type: 'rectangle',
            width: Math.round(width),
            height: Math.round(height),
            x: Math.round(left),
            y: Math.round(top),
            selector: 'Rectangle',
          });

          setFlashBox({ left, top, width, height });
          setTimeout(() => setFlashBox(null), 400);
        }

        setIsDraggingRect(false);
        setRectStart(null);
        setRectCurrent(null);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('tool-box-root, auzaar-pro-root')) return;

      if (activeMode === 'element') {
        if (target && target !== document.body && target !== document.documentElement) {
          e.preventDefault();
          e.stopPropagation();
          const r = target.getBoundingClientRect();
          const selector = getElementCompactSelector(target);

          onAddMeasurement({
            type: 'element',
            width: Math.round(r.width),
            height: Math.round(r.height),
            x: Math.round(r.left),
            y: Math.round(r.top),
            selector,
          });

          setFlashBox({
            left: r.left,
            top: r.top,
            width: r.width,
            height: r.height,
          });
          setTimeout(() => setFlashBox(null), 400);
        }
      } else if (activeMode === 'distance') {
        e.preventDefault();
        e.stopPropagation();

        if (!distanceStart) {
          // Set Point A
          setDistanceStart({ x: e.clientX, y: e.clientY });
        } else {
          // Set Point B and complete distance measurement
          const p1 = distanceStart;
          const p2 = { x: e.clientX, y: e.clientY };
          const stats = calculateDistance(p1.x, p1.y, p2.x, p2.y);

          onAddMeasurement({
            type: 'distance',
            distance: stats.distance,
            angle: stats.angle,
            deltaX: stats.deltaX,
            deltaY: stats.deltaY,
            x: Math.round(p1.x),
            y: Math.round(p1.y),
            x2: Math.round(p2.x),
            y2: Math.round(p2.y),
            selector: 'Distance',
          });

          setDistanceStart(null);
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDistanceStart(null);
        setIsDraggingRect(false);
        setRectStart(null);
        setRectCurrent(null);
      }
    };

    window.addEventListener('mousedown', handleMouseDown, { capture: true });
    window.addEventListener('mouseup', handleMouseUp, { capture: true });
    window.addEventListener('click', handleClick, { capture: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      window.removeEventListener('mousedown', handleMouseDown, { capture: true });
      window.removeEventListener('mouseup', handleMouseUp, { capture: true });
      window.removeEventListener('click', handleClick, { capture: true });
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [activeMode, isPaused, isDraggingRect, rectStart, distanceStart, onAddMeasurement]);

  const mount = getShadowRootMount();

  // Find hovered measurement from the list (if any)
  const activeHoveredMeasurement = measurements.find((m) => m.id === hoveredMeasurementId);

  // Compute live rectangle bounds
  const liveRect =
    activeMode === 'rectangle' && isDraggingRect && rectStart && rectCurrent
      ? {
          left: Math.min(rectStart.x, rectCurrent.x),
          top: Math.min(rectStart.y, rectCurrent.y),
          width: Math.abs(rectCurrent.x - rectStart.x),
          height: Math.abs(rectCurrent.y - rectStart.y),
        }
      : null;

  // Compute live distance line
  const liveDistance =
    activeMode === 'distance' && distanceStart && mousePos
      ? calculateDistance(distanceStart.x, distanceStart.y, mousePos.x, mousePos.y)
      : null;

  // Count of distance measurements for the floating indicator
  const distanceCount = measurements.filter((m) => m.type === 'distance').length;

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: isPaused ? 'none' : 'auto',
        zIndex: 2147483640,
        cursor:
          isPaused
            ? 'default'
            : activeMode === 'distance'
            ? 'crosshair'
            : activeMode === 'rectangle'
            ? 'crosshair'
            : 'default',
        userSelect: 'none',
      }}
    >
      {/* 1. Alignment Grid Overlay */}
      {grid.enabled && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            backgroundImage: `
              linear-gradient(to right, rgba(56, 189, 248, 0.08) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(56, 189, 248, 0.08) 1px, transparent 1px)
            `,
            backgroundSize: `${grid.size}px ${grid.size}px`,
          }}
        />
      )}

      {/* 2. Floating Indicator Tag (seen in screenshot: e.g. "Distance (3)") */}
      {activeMode === 'distance' && distanceCount > 0 && (
        <div
          style={{
            position: 'fixed',
            top: 200,
            right: 420,
            background: '#191b22',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: 8,
            padding: '6px 14px',
            color: '#ffffff',
            fontSize: 13,
            fontWeight: 600,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
            pointerEvents: 'none',
            zIndex: 2147483642,
          }}
        >
          Distance ({distanceCount})
        </div>
      )}

      {/* 3. Element Mode Hover Highlight */}
      {!isPaused && activeMode === 'element' && hoveredRect && (
        <div
          style={{
            position: 'fixed',
            left: hoveredRect.left,
            top: hoveredRect.top,
            width: hoveredRect.width,
            height: hoveredRect.height,
            border: '1.5px dashed #fb7185',
            background: 'rgba(251, 113, 133, 0.08)',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: 2147483641,
            transition: 'all 0.05s ease',
          }}
        >
          {/* Dimension pill */}
          <div
            style={{
              position: 'absolute',
              top: hoveredRect.top < 30 ? '100%' : -28,
              left: 0,
              background: '#0f172a',
              border: '1px solid rgba(251, 113, 133, 0.5)',
              borderRadius: 6,
              padding: '2px 8px',
              fontSize: 11,
              fontWeight: 600,
              color: '#ffffff',
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>
              {Math.round(hoveredRect.width)} × {Math.round(hoveredRect.height)} px
            </span>
            {hoveredSelector && (
              <span style={{ color: '#94a3b8', fontWeight: 400 }}>{hoveredSelector}</span>
            )}
          </div>
        </div>
      )}

      {/* 4. Rectangle Mode Active Dragging Box */}
      {!isPaused && activeMode === 'rectangle' && liveRect && (
        <div
          style={{
            position: 'fixed',
            left: liveRect.left,
            top: liveRect.top,
            width: liveRect.width,
            height: liveRect.height,
            border: '1.5px solid #fb7185',
            background: 'rgba(251, 113, 133, 0.12)',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: 2147483641,
          }}
        >
          {/* Dimension badge at bottom right */}
          <div
            style={{
              position: 'absolute',
              bottom: -28,
              right: 0,
              background: '#0f172a',
              border: '1px solid rgba(251, 113, 133, 0.5)',
              borderRadius: 6,
              padding: '2px 8px',
              fontSize: 11.5,
              fontWeight: 600,
              color: '#ffffff',
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
            }}
          >
            {Math.round(liveRect.width)} × {Math.round(liveRect.height)} px
          </div>
        </div>
      )}

      {/* 5. Distance Mode Active Line & Projections */}
      {!isPaused && activeMode === 'distance' && distanceStart && mousePos && liveDistance && (
        <svg
          style={{
            position: 'fixed',
            inset: 0,
            width: '100vw',
            height: '100vh',
            pointerEvents: 'none',
            zIndex: 2147483641,
          }}
        >
          {/* Horizontal ΔX guide */}
          <line
            x1={distanceStart.x}
            y1={distanceStart.y}
            x2={mousePos.x}
            y2={distanceStart.y}
            stroke="rgba(56, 189, 248, 0.6)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          {/* Vertical ΔY guide */}
          <line
            x1={mousePos.x}
            y1={distanceStart.y}
            x2={mousePos.x}
            y2={mousePos.y}
            stroke="rgba(56, 189, 248, 0.6)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />

          {/* Main Hypotenuse Distance Line */}
          <line
            x1={distanceStart.x}
            y1={distanceStart.y}
            x2={mousePos.x}
            y2={mousePos.y}
            stroke="#fb7185"
            strokeWidth={2}
          />

          {/* Start Point Circle */}
          <circle cx={distanceStart.x} cy={distanceStart.y} r={5} fill="#fb7185" />
          <circle
            cx={distanceStart.x}
            cy={distanceStart.y}
            r={8}
            fill="none"
            stroke="#fb7185"
            strokeWidth={1.5}
          />

          {/* End Point Circle */}
          <circle cx={mousePos.x} cy={mousePos.y} r={5} fill="#38bdf8" />
          <circle
            cx={mousePos.x}
            cy={mousePos.y}
            r={8}
            fill="none"
            stroke="#38bdf8"
            strokeWidth={1.5}
          />
        </svg>
      )}

      {/* Distance live floating badge near cursor */}
      {!isPaused && activeMode === 'distance' && distanceStart && mousePos && liveDistance && (
        <div
          style={{
            position: 'fixed',
            left: mousePos.x + 14,
            top: mousePos.y - 30,
            background: '#0f172a',
            border: '1px solid rgba(251, 113, 133, 0.6)',
            borderRadius: 6,
            padding: '4px 10px',
            fontSize: 11.5,
            fontWeight: 600,
            color: '#ffffff',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.6)',
            pointerEvents: 'none',
            zIndex: 2147483642,
            whiteSpace: 'nowrap',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <div style={{ color: '#fb7185' }}>
            {liveDistance.distance} px · {liveDistance.angle}°
          </div>
          <div style={{ fontSize: 10, color: '#94a3b8', fontWeight: 500 }}>
            ΔX: {liveDistance.deltaX}px · ΔY: {liveDistance.deltaY}px
          </div>
        </div>
      )}

      {/* 6. Captured Measurements Render (When hovered from the list) */}
      {activeHoveredMeasurement && (
        <>
          {activeHoveredMeasurement.type === 'distance' &&
          activeHoveredMeasurement.x2 !== undefined &&
          activeHoveredMeasurement.y2 !== undefined ? (
            <svg
              style={{
                position: 'fixed',
                inset: 0,
                width: '100vw',
                height: '100vh',
                pointerEvents: 'none',
                zIndex: 2147483641,
              }}
            >
              <line
                x1={activeHoveredMeasurement.x}
                y1={activeHoveredMeasurement.y}
                x2={activeHoveredMeasurement.x2}
                y2={activeHoveredMeasurement.y2}
                stroke="#38bdf8"
                strokeWidth={2.5}
              />
              <circle
                cx={activeHoveredMeasurement.x}
                cy={activeHoveredMeasurement.y}
                r={6}
                fill="#38bdf8"
              />
              <circle
                cx={activeHoveredMeasurement.x2}
                cy={activeHoveredMeasurement.y2}
                r={6}
                fill="#38bdf8"
              />
            </svg>
          ) : (
            <div
              style={{
                position: 'fixed',
                left: activeHoveredMeasurement.x,
                top: activeHoveredMeasurement.y,
                width: activeHoveredMeasurement.width || 0,
                height: activeHoveredMeasurement.height || 0,
                border: '2px solid #38bdf8',
                background: 'rgba(56, 189, 248, 0.15)',
                boxSizing: 'border-box',
                pointerEvents: 'none',
                zIndex: 2147483641,
                boxShadow: '0 0 16px rgba(56, 189, 248, 0.3)',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -26,
                  left: 0,
                  background: '#0284c7',
                  borderRadius: 4,
                  padding: '2px 6px',
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                }}
              >
                {activeHoveredMeasurement.width} × {activeHoveredMeasurement.height} px
              </div>
            </div>
          )}
        </>
      )}

      {/* 7. Capture Flash Animation */}
      {flashBox && (
        <div
          style={{
            position: 'fixed',
            left: flashBox.left,
            top: flashBox.top,
            width: flashBox.width,
            height: flashBox.height,
            border: '2px solid #22c55e',
            background: 'rgba(34, 197, 94, 0.2)',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: 2147483643,
            animation: 'auzaar-flash 0.4s ease-out forwards',
          }}
        />
      )}
    </div>,
    mount
  );
};
