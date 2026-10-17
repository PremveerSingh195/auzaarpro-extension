import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { extractImageDetails } from './imageReplacerEngine';
import { SelectedImageInfo } from './types';

interface ImageReplacerOverlayProps {
  isActive: boolean;
  isPaused: boolean;
  selectedElement: HTMLElement | null;
  onSelectImage: (info: SelectedImageInfo) => void;
}

export const ImageReplacerOverlay: React.FC<ImageReplacerOverlayProps> = ({
  isActive,
  isPaused,
  selectedElement,
  onSelectImage,
}) => {
  const [hoveredEl, setHoveredEl] = useState<HTMLElement | null>(null);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [selectedRect, setSelectedRect] = useState<DOMRect | null>(null);
  const hoveredElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    hoveredElRef.current = hoveredEl;
  }, [hoveredEl]);

  // Keep selectedRect in sync with selectedElement
  useEffect(() => {
    if (selectedElement) {
      const updateSelectedRect = () => {
        try {
          setSelectedRect(selectedElement.getBoundingClientRect());
        } catch {}
      };
      updateSelectedRect();
      window.addEventListener('scroll', updateSelectedRect, { passive: true });
      window.addEventListener('resize', updateSelectedRect, { passive: true });
      return () => {
        window.removeEventListener('scroll', updateSelectedRect);
        window.removeEventListener('resize', updateSelectedRect);
      };
    } else {
      setSelectedRect(null);
    }
  }, [selectedElement]);

  useEffect(() => {
    if (!isActive || isPaused) {
      setHoveredEl(null);
      setTargetRect(null);
      return;
    }

    const isImageElement = (el: Element): HTMLElement | null => {
      if (!el || !(el instanceof HTMLElement)) return null;

      // 1. Check if <img>
      if (el.tagName.toLowerCase() === 'img') return el;

      // 2. Check if inside <picture>
      const picture = el.closest('picture');
      if (picture) {
        const img = picture.querySelector('img');
        if (img) return img;
      }

      // 3. Check if image inside a wrapper/link
      const directImg = el.querySelector('img');
      if (directImg && el.children.length === 1) return directImg;

      // 4. Check if SVG
      if (el.tagName.toLowerCase() === 'svg') return el;
      if (el.querySelector('svg') && el.children.length === 1) {
        const svg = el.querySelector('svg');
        if (svg instanceof HTMLElement) return svg;
      }

      // 5. Check CSS background-image
      const computed = window.getComputedStyle(el);
      if (computed.backgroundImage && computed.backgroundImage !== 'none') {
        return el;
      }

      return null;
    };

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (!target || target.closest('tool-box-root, auzaar-pro-root')) {
        setHoveredEl(null);
        setTargetRect(null);
        return;
      }

      const imgTarget = isImageElement(target);
      if (imgTarget) {
        setHoveredEl(imgTarget);
        try {
          setTargetRect(imgTarget.getBoundingClientRect());
        } catch {
          setTargetRect(null);
        }
      } else {
        setHoveredEl(null);
        setTargetRect(null);
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest('tool-box-root, auzaar-pro-root')) return;

      const current = hoveredElRef.current;
      if (current) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        const details = extractImageDetails(current);
        if (details) {
          onSelectImage(details);
        }
      }
    };

    const handleScrollOrResize = () => {
      if (hoveredElRef.current) {
        try {
          setTargetRect(hoveredElRef.current.getBoundingClientRect());
        } catch {}
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true, capture: true });
    window.addEventListener('click', handleClick, { capture: true });
    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove, { capture: true });
      window.removeEventListener('click', handleClick, { capture: true });
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isActive, isPaused, onSelectImage]);

  if (!isActive) return null;

  const mount = getShadowRootMount();

  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 2147483643,
      }}
    >
      {/* 1. Hover Highlight Box */}
      {targetRect && !isPaused && (
        <div
          style={{
            position: 'fixed',
            left: targetRect.left,
            top: targetRect.top,
            width: targetRect.width,
            height: targetRect.height,
            border: '2px solid #a855f7',
            background: 'rgba(168, 85, 247, 0.12)',
            borderRadius: 4,
            boxShadow: '0 0 16px rgba(168, 85, 247, 0.45)',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            transition: 'all 0.08s ease-out',
          }}
        >
          {/* Floating Pill Badge showing dimensions */}
          <div
            style={{
              position: 'absolute',
              top: targetRect.top < 28 ? 'auto' : -26,
              bottom: targetRect.top < 28 ? -26 : 'auto',
              left: 0,
              background: '#191a22',
              border: '1px solid rgba(168, 85, 247, 0.4)',
              borderRadius: 6,
              padding: '2px 7px',
              color: '#f8fafc',
              fontSize: 11,
              fontWeight: 600,
              fontFamily: "'JetBrains Mono', monospace",
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
            }}
          >
            <span style={{ color: '#c084fc', textTransform: 'uppercase', fontSize: 10 }}>IMG</span>
            <span>
              {Math.round(targetRect.width)} × {Math.round(targetRect.height)}
            </span>
          </div>
        </div>
      )}

      {/* 2. Selected Element Indicator (Persistent when selected) */}
      {selectedRect && (
        <div
          style={{
            position: 'fixed',
            left: selectedRect.left,
            top: selectedRect.top,
            width: selectedRect.width,
            height: selectedRect.height,
            border: '2px solid #3b82f6',
            background: 'rgba(59, 130, 246, 0.08)',
            borderRadius: 4,
            boxShadow: '0 0 16px rgba(59, 130, 246, 0.35)',
            boxSizing: 'border-box',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>,
    mount
  );
};
