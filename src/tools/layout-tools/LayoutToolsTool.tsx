import React, { useState } from 'react';
import {
  X,
  Pin,
  PinOff,
  ChevronUp,
  ChevronDown,
  Target,
  Crosshair,
} from 'lucide-react';
import { LayoutToolsIcon } from './LayoutToolsIcon';
import { extractLayoutInfo } from './layoutEngine';
import { LayoutOverlay } from './LayoutOverlay';
import { InspectedLayoutElement } from './types';

interface LayoutToolsToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const LayoutToolsTool: React.FC<LayoutToolsToolProps> = ({
  onClose,
  isPinned,
  onTogglePin,
}) => {
  const [layoutInfo, setLayoutInfo] = useState<InspectedLayoutElement | null>(null);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const handleHoverElement = (el: Element) => {
    if (isLocked || isPaused) return;
    try {
      const info = extractLayoutInfo(el);
      setLayoutInfo(info);
    } catch (err) {
      console.warn('[Auzaar Pro] Layout inspection error:', err);
    }
  };

  const handleClickElement = (el: Element) => {
    if (isPaused) return;

    if (isLocked && layoutInfo?.el === el) {
      // Clicking the same element unlocks it
      setIsLocked(false);
    } else {
      // Lock onto this element
      try {
        const info = extractLayoutInfo(el);
        setLayoutInfo(info);
        setIsLocked(true);
      } catch (err) {
        console.warn('[Auzaar Pro] Layout lock error:', err);
      }
    }
  };

  const handleSelectHierarchyItem = (el: Element) => {
    try {
      const info = extractLayoutInfo(el);
      setLayoutInfo(info);
      setIsLocked(true);
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
      console.warn('[Auzaar Pro] Navigate hierarchy error:', err);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        background: '#141518',
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* Live In-Page Multi-Layer Overlay */}
      <LayoutOverlay
        isActive={true}
        isPaused={isPaused}
        isLocked={isLocked}
        targetElement={layoutInfo?.el || null}
        onHoverElement={handleHoverElement}
        onClickElement={handleClickElement}
      />

      {/* Top Header */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 26,
              height: 26,
              borderRadius: 7,
              background: 'rgba(56, 189, 248, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <LayoutToolsIcon size={16} color="#38bdf8" />
          </div>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: '#f1f5f9', letterSpacing: '-0.01em' }}>
            Layout Tools
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin panel' : 'Pin panel'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                background: isPinned ? 'rgba(56, 189, 248, 0.2)' : 'transparent',
                border: 'none',
                color: isPinned ? '#38bdf8' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
            </button>
          )}

          <button
            onClick={onClose}
            title="Close Layout Tools"
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Sub-header Status Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          background: 'rgba(0, 0, 0, 0.15)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: isLocked ? '#38bdf8' : isPaused ? '#94a3b8' : '#38bdf8',
              boxShadow: isLocked
                ? '0 0 8px #38bdf8'
                : isPaused
                ? 'none'
                : '0 0 8px #38bdf8',
            }}
          />
          <span style={{ fontSize: 12.5, color: '#e2e8f0', fontWeight: 500 }}>
            {isLocked
              ? 'Locked · click to unlock'
              : isPaused
              ? 'Paused · click Resume'
              : 'Hover to inspect · click to lock'}
          </span>
        </div>

        {/* Pause / Resume Button */}
        <button
          onClick={() => setIsPaused((prev) => !prev)}
          style={{
            background: isPaused ? 'rgba(56, 189, 248, 0.15)' : '#22232a',
            border: isPaused ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 8,
            padding: '3px 10px',
            color: isPaused ? '#38bdf8' : '#cbd5e1',
            fontSize: 12,
            fontFamily: "'Inter', sans-serif",
            fontWeight: 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            transition: 'all 0.15s ease',
          }}
        >
          <span>χ²</span>
          <span>{isPaused ? 'Resume' : 'Pause'}</span>
        </button>
      </div>

      {/* Main Body */}
      {!layoutInfo ? (
        /* Empty State matching Screenshot 2 */
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '24px 20px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 340,
              background: '#1c1d22',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 16,
              padding: '40px 20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                background: '#282932',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#cbd5e1',
                marginBottom: 16,
              }}
            >
              <Target size={24} color="#e2e8f0" />
            </div>

            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: '#ffffff',
                letterSpacing: '-0.01em',
              }}
            >
              Hover any element
            </div>
          </div>
        </div>
      ) : (
        /* Inspected Element Cards matching Screenshots 3 & 4 */
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* Card 1: Element Selector + Interactive Box Model */}
          <div
            style={{
              background: '#191a20',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 12,
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {/* Selector + Dimensions pill */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div
                style={{
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#e2e8f0',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {layoutInfo.selector}
              </div>

              <div
                style={{
                  background: 'rgba(56, 189, 248, 0.15)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  borderRadius: 6,
                  padding: '2px 8px',
                  color: '#38bdf8',
                  fontSize: 11.5,
                  fontWeight: 600,
                  fontFamily: "'JetBrains Mono', monospace",
                  flexShrink: 0,
                }}
              >
                {layoutInfo.boxModel.rect.width} × {layoutInfo.boxModel.rect.height}
              </div>
            </div>

            {/* Nested Box Model Graphic matching Screenshot 3 */}
            <div
              style={{
                background: '#141519',
                borderRadius: 10,
                padding: '8px 10px',
                border: '1px solid rgba(255, 255, 255, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              {/* Outer Margin Box (Amber) */}
              <div
                style={{
                  width: '100%',
                  border: '1px dashed rgba(245, 158, 11, 0.6)',
                  borderRadius: 8,
                  padding: '6px 8px',
                  position: 'relative',
                  background: 'rgba(245, 158, 11, 0.04)',
                }}
              >
                {/* Margin label */}
                <div
                  style={{
                    position: 'absolute',
                    top: 4,
                    left: 6,
                    fontSize: 10,
                    fontWeight: 600,
                    color: '#f59e0b',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  margin
                </div>

                {/* Margin Top */}
                <div
                  style={{
                    textAlign: 'center',
                    fontSize: 11,
                    fontFamily: "'JetBrains Mono', monospace",
                    color: '#f1f5f9',
                    marginBottom: 4,
                  }}
                >
                  {layoutInfo.boxModel.margin.top}
                </div>

                {/* Border Box Layer (Yellow) */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  {/* Margin Left */}
                  <div
                    style={{
                      fontSize: 11,
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#f1f5f9',
                      padding: '0 4px',
                    }}
                  >
                    {layoutInfo.boxModel.margin.left}
                  </div>

                  {/* Border Container */}
                  <div
                    style={{
                      flex: 1,
                      border: '1px solid rgba(234, 179, 8, 0.5)',
                      borderRadius: 6,
                      padding: '6px 8px',
                      position: 'relative',
                      background: 'rgba(234, 179, 8, 0.04)',
                    }}
                  >
                    {/* Border label */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 3,
                        left: 5,
                        fontSize: 10,
                        fontWeight: 600,
                        color: '#eab308',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}
                    >
                      border
                    </div>

                    {/* Border Top */}
                    <div
                      style={{
                        textAlign: 'center',
                        fontSize: 11,
                        fontFamily: "'JetBrains Mono', monospace",
                        color: '#f1f5f9',
                        marginBottom: 4,
                      }}
                    >
                      {layoutInfo.boxModel.border.top}
                    </div>

                    {/* Padding Box Layer (Green) */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      {/* Border Left */}
                      <div
                        style={{
                          fontSize: 11,
                          fontFamily: "'JetBrains Mono', monospace",
                          color: '#f1f5f9',
                          padding: '0 4px',
                        }}
                      >
                        {layoutInfo.boxModel.border.left}
                      </div>

                      {/* Padding Container */}
                      <div
                        style={{
                          flex: 1,
                          border: '1px solid rgba(34, 197, 94, 0.5)',
                          borderRadius: 6,
                          padding: '6px 8px',
                          position: 'relative',
                          background: 'rgba(34, 197, 94, 0.05)',
                        }}
                      >
                        {/* Padding label */}
                        <div
                          style={{
                            position: 'absolute',
                            top: 3,
                            left: 5,
                            fontSize: 10,
                            fontWeight: 600,
                            color: '#4ade80',
                            fontFamily: "'JetBrains Mono', monospace",
                          }}
                        >
                          padding
                        </div>

                        {/* Padding Top */}
                        <div
                          style={{
                            textAlign: 'center',
                            fontSize: 11,
                            fontFamily: "'JetBrains Mono', monospace",
                            color: '#f1f5f9',
                            marginBottom: 4,
                          }}
                        >
                          {layoutInfo.boxModel.padding.top}
                        </div>

                        {/* Content Box Core (Blue) */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                          }}
                        >
                          {/* Padding Left */}
                          <div
                            style={{
                              fontSize: 11,
                              fontFamily: "'JetBrains Mono', monospace",
                              color: '#f1f5f9',
                              padding: '0 4px',
                            }}
                          >
                            {layoutInfo.boxModel.padding.left}
                          </div>

                          {/* Content Core Box */}
                          <div
                            style={{
                              flex: 1,
                              background: '#253443',
                              border: '1px solid rgba(56, 189, 248, 0.4)',
                              borderRadius: 4,
                              padding: '6px 12px',
                              textAlign: 'center',
                              color: '#38bdf8',
                              fontSize: 12.5,
                              fontWeight: 700,
                              fontFamily: "'JetBrains Mono', monospace",
                            }}
                          >
                            {layoutInfo.boxModel.content.width} ×{' '}
                            {layoutInfo.boxModel.content.height}
                          </div>

                          {/* Padding Right */}
                          <div
                            style={{
                              fontSize: 11,
                              fontFamily: "'JetBrains Mono', monospace",
                              color: '#f1f5f9',
                              padding: '0 4px',
                            }}
                          >
                            {layoutInfo.boxModel.padding.right}
                          </div>
                        </div>

                        {/* Padding Bottom */}
                        <div
                          style={{
                            textAlign: 'center',
                            fontSize: 11,
                            fontFamily: "'JetBrains Mono', monospace",
                            color: '#f1f5f9',
                            marginTop: 4,
                          }}
                        >
                          {layoutInfo.boxModel.padding.bottom}
                        </div>
                      </div>

                      {/* Border Right */}
                      <div
                        style={{
                          fontSize: 11,
                          fontFamily: "'JetBrains Mono', monospace",
                          color: '#f1f5f9',
                          padding: '0 4px',
                        }}
                      >
                        {layoutInfo.boxModel.border.right}
                      </div>
                    </div>

                    {/* Border Bottom */}
                    <div
                      style={{
                        textAlign: 'center',
                        fontSize: 11,
                        fontFamily: "'JetBrains Mono', monospace",
                        color: '#f1f5f9',
                        marginTop: 4,
                      }}
                    >
                      {layoutInfo.boxModel.border.bottom}
                    </div>
                  </div>

                  {/* Margin Right */}
                  <div
                    style={{
                      fontSize: 11,
                      fontFamily: "'JetBrains Mono', monospace",
                      color: '#f1f5f9',
                      padding: '0 4px',
                    }}
                  >
                    {layoutInfo.boxModel.margin.right}
                  </div>
                </div>

                {/* Margin Bottom */}
                <div
                  style={{
                    textAlign: 'center',
                    fontSize: 11,
                    fontFamily: "'JetBrains Mono', monospace",
                    color: '#f1f5f9',
                    marginTop: 4,
                  }}
                >
                  {layoutInfo.boxModel.margin.bottom}
                </div>
              </div>
            </div>

            {/* Position Coordinates (Screenshot 3) */}
            <div
              style={{
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 11.5,
                color: '#94a3b8',
                lineHeight: 1.6,
                padding: '2px 4px',
              }}
            >
              <div>
                <span>top {layoutInfo.boxModel.rect.top}</span>
                <span style={{ marginLeft: 16 }}>
                  left {layoutInfo.boxModel.rect.left}
                </span>
                <span style={{ marginLeft: 16 }}>
                  right {layoutInfo.boxModel.rect.right}
                </span>
              </div>
              <div>bottom {layoutInfo.boxModel.rect.bottom}</div>
            </div>
          </div>

          {/* Card 2: Layout Properties */}
          <div
            style={{
              background: '#191a20',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 12,
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#f1f5f9' }}>
              Layout
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {layoutInfo.properties.map((p) => (
                <div
                  key={p.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12,
                    padding: '1px 0',
                  }}
                >
                  <span style={{ color: '#94a3b8' }}>{p.label}</span>
                  <span style={{ color: '#f1f5f9', fontWeight: 500 }}>
                    {p.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Parents (Hierarchy chain) */}
          <div
            style={{
              background: '#191a20',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 12,
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontSize: 13.5, fontWeight: 700, color: '#f1f5f9' }}>
                Parents
              </span>
              <span
                style={{
                  background: '#272832',
                  color: '#cbd5e1',
                  padding: '1px 8px',
                  borderRadius: 9999,
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                {layoutInfo.parents.length}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {layoutInfo.parents.map((parent, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '3px 0',
                  }}
                >
                  {/* Chevron Up Button */}
                  <button
                    onClick={() => handleSelectHierarchyItem(parent.el)}
                    title={`Inspect parent ${parent.selector}`}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 6,
                      background: '#22232c',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      color: '#cbd5e1',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#2c2e39';
                      e.currentTarget.style.color = '#38bdf8';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = '#22232c';
                      e.currentTarget.style.color = '#cbd5e1';
                    }}
                  >
                    <ChevronUp size={14} />
                  </button>

                  {/* Selector Name */}
                  <div
                    title={parent.selector}
                    onClick={() => handleSelectHierarchyItem(parent.el)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 12,
                      color: '#cbd5e1',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                    }}
                  >
                    {parent.selector}
                  </div>

                  {/* Right Target Button */}
                  <button
                    onClick={() => handleSelectHierarchyItem(parent.el)}
                    title="Focus element"
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 5,
                      background: 'transparent',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#38bdf8';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = '#64748b';
                    }}
                  >
                    <Target size={13} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Card 4: Children */}
          {layoutInfo.children.length > 0 && (
            <div
              style={{
                background: '#191a20',
                border: '1px solid rgba(255, 255, 255, 0.07)',
                borderRadius: 12,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: 700, color: '#f1f5f9' }}>
                  Children
                </span>
                <span
                  style={{
                    background: '#272832',
                    color: '#cbd5e1',
                    padding: '1px 8px',
                    borderRadius: 9999,
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  {layoutInfo.children.length}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {layoutInfo.children.map((child, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '3px 0',
                    }}
                  >
                    {/* Chevron Down Button */}
                    <button
                      onClick={() => handleSelectHierarchyItem(child.el)}
                      title={`Inspect child ${child.selector}`}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        background: '#22232c',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        color: '#cbd5e1',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#2c2e39';
                        e.currentTarget.style.color = '#38bdf8';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#22232c';
                        e.currentTarget.style.color = '#cbd5e1';
                      }}
                    >
                      <ChevronDown size={14} />
                    </button>

                    {/* Selector Name */}
                    <div
                      title={child.selector}
                      onClick={() => handleSelectHierarchyItem(child.el)}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        fontFamily: "'JetBrains Mono', monospace",
                        fontSize: 12,
                        color: '#cbd5e1',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        cursor: 'pointer',
                      }}
                    >
                      {child.selector}
                    </div>

                    {/* Dimensions */}
                    <div
                      style={{
                        fontSize: 11,
                        color: '#94a3b8',
                        fontFamily: "'JetBrains Mono', monospace",
                        flexShrink: 0,
                      }}
                    >
                      {child.width} × {child.height}
                    </div>

                    {/* Right Target Button */}
                    <button
                      onClick={() => handleSelectHierarchyItem(child.el)}
                      title="Focus element"
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 5,
                        background: 'transparent',
                        border: 'none',
                        color: '#64748b',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#38bdf8';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = '#64748b';
                      }}
                    >
                      <Target size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
