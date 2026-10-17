import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Pin,
  PinOff,
  Copy,
  Check,
  RotateCcw,
  Plus,
  Eye,
  EyeOff,
  Power,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  MousePointerClick,
  Sparkles,
  Grid,
  Palette,
  Crosshair,
  Sliders,
  ChevronDown,
} from 'lucide-react';
import { CssInspectorIcon } from './CssInspectorIcon';
import {
  extractElementInfo,
  applyLiveStyle,
  removeLiveStyle,
  resetElementStyles,
  generateCssCode,
  isColorValue,
  colorToHex,
  PROPERTY_CATEGORY_MAP,
} from './cssEngine';
import { CssInspectorOverlay } from './CssInspectorOverlay';
import { CssPropertyItem, InspectedElementInfo, StyleCategory } from './types';

interface CssInspectorToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

const COMMON_CSS_PROPERTIES = [
  'accent-color',
  'align-items',
  'background',
  'background-color',
  'border',
  'border-color',
  'border-radius',
  'border-width',
  'box-shadow',
  'box-sizing',
  'color',
  'cursor',
  'display',
  'filter',
  'flex-direction',
  'font-family',
  'font-size',
  'font-weight',
  'gap',
  'height',
  'justify-content',
  'letter-spacing',
  'line-height',
  'margin',
  'max-width',
  'opacity',
  'outline',
  'overflow',
  'padding',
  'position',
  'text-align',
  'text-decoration',
  'text-transform',
  'transform',
  'transition',
  'width',
  'z-index',
];

export const CssInspectorTool: React.FC<CssInspectorToolProps> = ({
  onClose,
  onSwitchTool,
  isPinned,
  onTogglePin,
}) => {
  const [elementInfo, setElementInfo] = useState<InspectedElementInfo | null>(null);
  const [isPicking, setIsPicking] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<StyleCategory>('all');
  const [copiedCss, setCopiedCss] = useState<boolean>(false);
  const [copiedSelector, setCopiedSelector] = useState<boolean>(false);
  const [showAddProp, setShowAddProp] = useState<boolean>(false);
  const [newPropName, setNewPropName] = useState<string>('');
  const [newPropValue, setNewPropValue] = useState<string>('');
  const [customSelector, setCustomSelector] = useState<string>('');

  const propertyInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  const handleSelectElement = (el: Element) => {
    const info = extractElementInfo(el);
    setElementInfo(info);
    setCustomSelector(info.selector);
    setShowAddProp(false);
  };

  const handleToggleProperty = (propName: string) => {
    if (!elementInfo) return;

    setElementInfo((prev) => {
      if (!prev) return null;
      const updatedProps = prev.properties.map((p) => {
        if (p.name === propName) {
          const nextEnabled = !p.enabled;
          if (nextEnabled) {
            applyLiveStyle(prev.el, p.name, p.value);
          } else {
            removeLiveStyle(prev.el, p.name);
          }
          return { ...p, enabled: nextEnabled };
        }
        return p;
      });
      return { ...prev, properties: updatedProps };
    });
  };

  const handleUpdatePropertyValue = (propName: string, newValue: string) => {
    if (!elementInfo) return;

    // Apply live to DOM element
    applyLiveStyle(elementInfo.el, propName, newValue);

    setElementInfo((prev) => {
      if (!prev) return null;
      const updatedProps = prev.properties.map((p) => {
        if (p.name === propName) {
          return { ...p, value: newValue, enabled: true };
        }
        return p;
      });
      return { ...prev, properties: updatedProps };
    });
  };

  const handleAddCustomProperty = () => {
    const trimmedName = newPropName.trim().toLowerCase();
    const trimmedVal = newPropValue.trim();
    if (!trimmedName || !trimmedVal || !elementInfo) return;

    applyLiveStyle(elementInfo.el, trimmedName, trimmedVal);

    setElementInfo((prev) => {
      if (!prev) return null;
      const existing = prev.properties.find((p) => p.name === trimmedName);
      let updatedProps: CssPropertyItem[];
      if (existing) {
        updatedProps = prev.properties.map((p) =>
          p.name === trimmedName ? { ...p, value: trimmedVal, enabled: true } : p
        );
      } else {
        const cat = PROPERTY_CATEGORY_MAP[trimmedName] || 'all';
        updatedProps = [
          ...prev.properties,
          {
            name: trimmedName,
            value: trimmedVal,
            category: cat,
            enabled: true,
            isCustom: true,
          },
        ].sort((a, b) => a.name.localeCompare(b.name));
      }
      return { ...prev, properties: updatedProps };
    });

    setNewPropName('');
    setNewPropValue('');
    setShowAddProp(false);
  };

  const handleReset = () => {
    if (!elementInfo) return;
    resetElementStyles(elementInfo.el, elementInfo.originalStyle);
    const refreshed = extractElementInfo(elementInfo.el);
    setElementInfo(refreshed);
    setCustomSelector(refreshed.selector);
  };

  const handleCopyCss = () => {
    if (!elementInfo) return;
    const selector = customSelector.trim() || elementInfo.selector;
    const cssCode = generateCssCode(selector, elementInfo.properties);
    navigator.clipboard.writeText(cssCode);
    setCopiedCss(true);
    setTimeout(() => setCopiedCss(false), 2000);
  };

  const handleCopySelector = () => {
    if (!elementInfo) return;
    const selector = customSelector.trim() || elementInfo.selector;
    navigator.clipboard.writeText(selector);
    setCopiedSelector(true);
    setTimeout(() => setCopiedSelector(false), 2000);
  };

  const filteredProperties = elementInfo?.properties.filter((prop) => {
    if (activeCategory === 'all' || activeCategory === 'raw') return true;
    return prop.category === activeCategory;
  }) || [];

  const cssBlockContent = elementInfo
    ? generateCssCode(customSelector.trim() || elementInfo.selector, elementInfo.properties)
    : '';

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
      {/* Shadow DOM Live Overlay */}
      <CssInspectorOverlay
        isActive={true}
        isPicking={isPicking}
        selectedElement={elementInfo?.el || null}
        onSelectElement={handleSelectElement}
        onCancelPick={() => setIsPicking(false)}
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
              background: 'rgba(167, 139, 250, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CssInspectorIcon size={16} color="#a78bfa" />
          </div>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: '#f1f5f9', letterSpacing: '-0.01em' }}>
            CSS Inspector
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
                background: isPinned ? 'rgba(167, 139, 250, 0.2)' : 'transparent',
                border: 'none',
                color: isPinned ? '#a78bfa' : '#94a3b8',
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
            title="Close inspector"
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

      {/* Main Body */}
      {!elementInfo ? (
        /* Empty State matching Screenshot 2 */
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '24px 20px',
            position: 'relative',
          }}
        >
          {/* Center Card */}
          <div
            onClick={() => setIsPicking(true)}
            style={{
              width: '100%',
              maxWidth: 340,
              background: '#1c1d22',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 16,
              padding: '36px 20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'rgba(167, 139, 250, 0.3)';
              e.currentTarget.style.background = '#22232a';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.07)';
              e.currentTarget.style.background = '#1c1d22';
            }}
          >
            {/* Target Pointer Icon Button */}
            <div
              style={{
                width: 50,
                height: 50,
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
              <MousePointerClick size={24} color="#e2e8f0" />
            </div>

            <div
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: '#ffffff',
                marginBottom: 8,
                letterSpacing: '-0.01em',
              }}
            >
              Click any element to inspect it
            </div>

            <div
              style={{
                fontSize: 13,
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span>↑↓ to move between elements</span>
            </div>
          </div>

          {/* Bottom Right Tools Pill Badge */}
          <div
            onClick={onSwitchTool}
            style={{
              position: 'absolute',
              bottom: 18,
              right: 18,
              background: '#24252d',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              borderRadius: 10,
              padding: '6px 14px',
              fontSize: 12,
              fontWeight: 500,
              color: '#e2e8f0',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#2e303b';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.18)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#24252d';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.09)';
            }}
          >
            <span>All tools · ⌘K</span>
          </div>
        </div>
      ) : (
        /* Inspected Element State matching Screenshot 3 */
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {/* Tag Name, Dimensions, Actions Header */}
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
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <div
                  style={{
                    color: '#38bdf8',
                    fontSize: 16,
                    fontWeight: 700,
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    letterSpacing: '-0.02em',
                  }}
                >
                  {elementInfo.tagName}
                </div>
                <div
                  style={{
                    color: '#94a3b8',
                    fontSize: 12,
                    fontWeight: 500,
                    marginTop: 2,
                  }}
                >
                  {elementInfo.width} × {elementInfo.height}
                </div>
              </div>

              {/* Action Buttons: Copy, Inspect/Power */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  onClick={handleCopyCss}
                  title="Copy element CSS"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: copiedCss ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    color: copiedCss ? '#4ade80' : '#cbd5e1',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copiedCss ? <Check size={14} /> : <Copy size={14} />}
                </button>

                <button
                  onClick={() => setIsPicking((prev) => !prev)}
                  title={isPicking ? 'Pause element inspector' : 'Inspect another element'}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: isPicking ? 'rgba(167, 139, 250, 0.25)' : 'rgba(255, 255, 255, 0.06)',
                    border: isPicking ? '1px solid #a78bfa' : '1px solid rgba(255, 255, 255, 0.08)',
                    color: isPicking ? '#a78bfa' : '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Power size={14} />
                </button>
              </div>
            </div>

            {/* Selector Input Box */}
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={customSelector}
                onChange={(e) => setCustomSelector(e.target.value)}
                placeholder="CSS selector"
                style={{
                  width: '100%',
                  background: '#22232b',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 8,
                  padding: '7px 30px 7px 10px',
                  color: '#e2e8f0',
                  fontSize: 12,
                  fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
              <button
                onClick={handleCopySelector}
                title="Copy selector"
                style={{
                  position: 'absolute',
                  right: 4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: copiedSelector ? '#4ade80' : '#94a3b8',
                  cursor: 'pointer',
                  padding: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {copiedSelector ? <Check size={12} /> : <Copy size={12} />}
              </button>
            </div>
          </div>

          {/* Category Icons Filter Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 4,
              padding: '4px',
              background: '#191a20',
              borderRadius: 10,
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            {/* 1. All (#) */}
            <button
              onClick={() => setActiveCategory('all')}
              title="All properties"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'all' ? '#2c2d38' : 'transparent',
                border: activeCategory === 'all' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
                color: activeCategory === 'all' ? '#ffffff' : '#94a3b8',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              #
            </button>

            {/* 2. Pointer */}
            <button
              onClick={() => setActiveCategory('pointer')}
              title="Pointer & Cursor"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'pointer' ? '#2c2d38' : 'transparent',
                border: activeCategory === 'pointer' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
                color: activeCategory === 'pointer' ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Crosshair size={13} />
            </button>

            {/* 3. Interaction */}
            <button
              onClick={() => setActiveCategory('interaction')}
              title="Interaction & Outline"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'interaction' ? '#2c2d38' : 'transparent',
                border: activeCategory === 'interaction' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
                color: activeCategory === 'interaction' ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MousePointerClick size={13} />
            </button>

            {/* 4. Typography (Aa) */}
            <button
              onClick={() => setActiveCategory('typography')}
              title="Typography"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'typography' ? '#2c2d38' : 'transparent',
                border: activeCategory === 'typography' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
                color: activeCategory === 'typography' ? '#ffffff' : '#94a3b8',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              Aa
            </button>

            {/* 5. Colors */}
            <button
              onClick={() => setActiveCategory('colors')}
              title="Colors & Background"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'colors' ? '#2c2d38' : 'transparent',
                border: activeCategory === 'colors' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
                color: activeCategory === 'colors' ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Palette size={13} />
            </button>

            {/* 6. Box Model (χ²) */}
            <button
              onClick={() => setActiveCategory('box-model')}
              title="Box Model & Sizing"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'box-model' ? '#2c2d38' : 'transparent',
                border: activeCategory === 'box-model' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
                color: activeCategory === 'box-model' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              χ²
            </button>

            {/* 7. Effects */}
            <button
              onClick={() => setActiveCategory('effects')}
              title="Effects & Filters"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'effects' ? '#2c2d38' : 'transparent',
                border: activeCategory === 'effects' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
                color: activeCategory === 'effects' ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Sparkles size={13} />
            </button>

            {/* 8. Layout */}
            <button
              onClick={() => setActiveCategory('layout')}
              title="Layout & Display"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'layout' ? '#2c2d38' : 'transparent',
                border: activeCategory === 'layout' ? '1px solid rgba(255, 255, 255, 0.15)' : 'none',
                color: activeCategory === 'layout' ? '#ffffff' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Grid size={13} />
            </button>

            {/* 9. Raw code view */}
            <button
              onClick={() => setActiveCategory('raw')}
              title="CSS code view"
              style={{
                flex: 1,
                height: 28,
                borderRadius: 6,
                background: activeCategory === 'raw' ? 'rgba(56, 189, 248, 0.2)' : 'transparent',
                border: activeCategory === 'raw' ? '1px solid #38bdf8' : 'none',
                color: activeCategory === 'raw' ? '#38bdf8' : '#94a3b8',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {'{ }'}
            </button>
          </div>

          {/* CSS Property Rows List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filteredProperties.map((prop) => {
              const isColor = isColorProperty(prop.name, prop.value);
              const hexVal = isColor ? colorToHex(prop.value) : '#ffffff';

              return (
                <div
                  key={prop.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '2px 0',
                    opacity: prop.enabled ? 1 : 0.45,
                    transition: 'opacity 0.15s ease',
                  }}
                >
                  {/* Eye Toggle Icon Button */}
                  <button
                    onClick={() => handleToggleProperty(prop.name)}
                    title={prop.enabled ? `Disable ${prop.name}` : `Enable ${prop.name}`}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 4,
                      background: 'transparent',
                      border: 'none',
                      color: prop.enabled ? '#94a3b8' : '#475569',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = '#ffffff';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = prop.enabled ? '#94a3b8' : '#475569';
                    }}
                  >
                    {prop.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>

                  {/* Property Name */}
                  <div
                    title={prop.name}
                    style={{
                      width: 105,
                      flexShrink: 0,
                      fontSize: 12,
                      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                      color: '#cbd5e1',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      textDecoration: prop.enabled ? 'none' : 'line-through',
                    }}
                  >
                    {prop.name}
                  </div>

                  {/* Property Specific Controls */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {/* 1. Color with Swatch */}
                    {isColor ? (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          background: '#1f2027',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: 8,
                          padding: '4px 8px',
                        }}
                      >
                        {/* Native Color Picker Trigger */}
                        <label
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: 4,
                            background: prop.value || '#ffffff',
                            border: '1px solid rgba(255, 255, 255, 0.3)',
                            cursor: 'pointer',
                            flexShrink: 0,
                            position: 'relative',
                            overflow: 'hidden',
                            display: 'inline-block',
                          }}
                        >
                          <input
                            type="color"
                            value={hexVal}
                            onChange={(e) => handleUpdatePropertyValue(prop.name, e.target.value)}
                            style={{
                              position: 'absolute',
                              top: -10,
                              left: -10,
                              width: 40,
                              height: 40,
                              opacity: 0,
                              cursor: 'pointer',
                            }}
                          />
                        </label>
                        <input
                          type="text"
                          value={prop.value}
                          onChange={(e) => handleUpdatePropertyValue(prop.name, e.target.value)}
                          style={{
                            flex: 1,
                            background: 'transparent',
                            border: 'none',
                            color: '#e2e8f0',
                            fontSize: 12,
                            fontFamily: "'JetBrains Mono', monospace",
                            outline: 'none',
                            minWidth: 0,
                          }}
                        />
                      </div>
                    ) : prop.name === 'display' ? (
                      /* 2. Display Dropdown Select */
                      <div
                        style={{
                          position: 'relative',
                          background: '#1f2027',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: 8,
                          padding: '0 8px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <select
                          value={prop.value}
                          onChange={(e) => handleUpdatePropertyValue(prop.name, e.target.value)}
                          style={{
                            width: '100%',
                            height: 28,
                            background: 'transparent',
                            border: 'none',
                            color: '#e2e8f0',
                            fontSize: 12,
                            fontFamily: "'JetBrains Mono', monospace",
                            outline: 'none',
                            cursor: 'pointer',
                            appearance: 'none',
                          }}
                        >
                          <option value="inline" style={{ background: '#1c1d22' }}>inline</option>
                          <option value="block" style={{ background: '#1c1d22' }}>block</option>
                          <option value="inline-block" style={{ background: '#1c1d22' }}>inline-block</option>
                          <option value="flex" style={{ background: '#1c1d22' }}>flex</option>
                          <option value="inline-flex" style={{ background: '#1c1d22' }}>inline-flex</option>
                          <option value="grid" style={{ background: '#1c1d22' }}>grid</option>
                          <option value="inline-grid" style={{ background: '#1c1d22' }}>inline-grid</option>
                          <option value="none" style={{ background: '#1c1d22' }}>none</option>
                        </select>
                        <ChevronDown size={14} color="#94a3b8" style={{ pointerEvents: 'none', marginLeft: -18 }} />
                      </div>
                    ) : prop.name === 'font-weight' ? (
                      /* 3. Font-weight Slider + Number Input */
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          background: '#1f2027',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: 8,
                          padding: '4px 8px',
                        }}
                      >
                        <input
                          type="range"
                          min="100"
                          max="900"
                          step="100"
                          value={parseInt(prop.value, 10) || 400}
                          onChange={(e) => handleUpdatePropertyValue(prop.name, e.target.value)}
                          style={{
                            flex: 1,
                            accentColor: '#38bdf8',
                            cursor: 'pointer',
                            height: 4,
                          }}
                        />
                        <span
                          style={{
                            fontSize: 12,
                            fontFamily: "'JetBrains Mono', monospace",
                            color: '#f8fafc',
                            fontWeight: 600,
                            minWidth: 26,
                            textAlign: 'right',
                          }}
                        >
                          {prop.value}
                        </span>
                      </div>
                    ) : prop.name === 'line-height' ? (
                      /* 4. Line-height Slider + Number Input */
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          background: '#1f2027',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: 8,
                          padding: '4px 8px',
                        }}
                      >
                        <input
                          type="range"
                          min="0"
                          max="80"
                          step="1"
                          value={parseFloat(prop.value) || 20}
                          onChange={(e) => handleUpdatePropertyValue(prop.name, `${e.target.value}px`)}
                          style={{
                            flex: 1,
                            accentColor: '#38bdf8',
                            cursor: 'pointer',
                            height: 4,
                          }}
                        />
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 2,
                            fontSize: 12,
                            fontFamily: "'JetBrains Mono', monospace",
                            color: '#f8fafc',
                            fontWeight: 600,
                          }}
                        >
                          <span>{parseFloat(prop.value) || 20}</span>
                          <span style={{ fontSize: 10, color: '#94a3b8' }}>px</span>
                        </div>
                      </div>
                    ) : prop.name === 'text-align' ? (
                      /* 5. Text-align Segmented Alignment Controls */
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          background: '#1f2027',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: 8,
                          padding: 2,
                          gap: 2,
                        }}
                      >
                        {(['left', 'center', 'right', 'justify'] as const).map((align) => {
                          const isSelected = prop.value === align || (align === 'left' && !prop.value);
                          return (
                            <button
                              key={align}
                              onClick={() => handleUpdatePropertyValue(prop.name, align)}
                              title={`Align ${align}`}
                              style={{
                                flex: 1,
                                height: 24,
                                borderRadius: 5,
                                background: isSelected ? '#333542' : 'transparent',
                                border: 'none',
                                color: isSelected ? '#38bdf8' : '#94a3b8',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              {align === 'left' && <AlignLeft size={13} />}
                              {align === 'center' && <AlignCenter size={13} />}
                              {align === 'right' && <AlignRight size={13} />}
                              {align === 'justify' && <AlignJustify size={13} />}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      /* 6. Standard Text Property Input */
                      <div
                        style={{
                          background: '#1f2027',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: 8,
                          padding: '4px 8px',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <input
                          type="text"
                          value={prop.value}
                          onChange={(e) => handleUpdatePropertyValue(prop.name, e.target.value)}
                          style={{
                            width: '100%',
                            background: 'transparent',
                            border: 'none',
                            color: '#e2e8f0',
                            fontSize: 12,
                            fontFamily: "'JetBrains Mono', monospace",
                            outline: 'none',
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Add Property Button / Form */}
          {showAddProp ? (
            <div
              style={{
                background: '#191a20',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 10,
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  list="auzaar-css-props"
                  placeholder="property (e.g. border-radius)"
                  value={newPropName}
                  onChange={(e) => setNewPropName(e.target.value)}
                  style={{
                    flex: 1,
                    background: '#22232b',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 6,
                    padding: '6px 8px',
                    color: '#e2e8f0',
                    fontSize: 12,
                    fontFamily: "'JetBrains Mono', monospace",
                    outline: 'none',
                  }}
                />
                <datalist id="auzaar-css-props">
                  {COMMON_CSS_PROPERTIES.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>

                <input
                  type="text"
                  placeholder="value (e.g. 8px)"
                  value={newPropValue}
                  onChange={(e) => setNewPropValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddCustomProperty();
                  }}
                  style={{
                    flex: 1,
                    background: '#22232b',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 6,
                    padding: '6px 8px',
                    color: '#e2e8f0',
                    fontSize: 12,
                    fontFamily: "'JetBrains Mono', monospace",
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                <button
                  onClick={() => setShowAddProp(false)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    background: 'transparent',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: '#94a3b8',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddCustomProperty}
                  disabled={!newPropName.trim() || !newPropValue.trim()}
                  style={{
                    padding: '4px 12px',
                    borderRadius: 6,
                    background: '#38bdf8',
                    border: 'none',
                    color: '#0f172a',
                    fontWeight: 600,
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  Apply
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowAddProp(true)}
              style={{
                alignSelf: 'flex-start',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 8,
                padding: '6px 14px',
                color: '#cbd5e1',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.09)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.color = '#cbd5e1';
              }}
            >
              <Plus size={14} color="#94a3b8" />
              <span>Add property</span>
            </button>
          )}

          {/* Edited CSS Section matching Screenshot 3 */}
          <div
            style={{
              marginTop: 4,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {/* Header: Title + Reset & Copy Buttons */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>
                Edited CSS
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  onClick={handleReset}
                  title="Reset element to original styles"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 6,
                    padding: '4px 10px',
                    color: '#94a3b8',
                    fontSize: 11,
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  }}
                >
                  <RotateCcw size={12} />
                  <span>Reset</span>
                </button>

                <button
                  onClick={handleCopyCss}
                  title="Copy CSS code"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    background: copiedCss ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 6,
                    padding: '4px 10px',
                    color: copiedCss ? '#4ade80' : '#cbd5e1',
                    fontSize: 11,
                    fontWeight: 500,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {copiedCss ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copiedCss ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Syntax Highlighted CSS Code Block */}
            <div
              style={{
                background: '#17181d',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 10,
                padding: '12px 14px',
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                fontSize: 11.5,
                lineHeight: 1.65,
                color: '#f8fafc',
                overflowX: 'auto',
                maxHeight: 220,
              }}
            >
              <div>
                <span style={{ color: '#fbbf24', fontWeight: 600 }}>
                  {customSelector.trim() || elementInfo.selector}
                </span>{' '}
                <span style={{ color: '#94a3b8' }}>{'{'}</span>
              </div>

              {elementInfo.properties
                .filter((p) => p.enabled && p.value)
                .map((p) => {
                  const isColor = isColorProperty(p.name, p.value);
                  return (
                    <div key={p.name} style={{ paddingLeft: 14 }}>
                      <span style={{ color: '#38bdf8' }}>{p.name}</span>
                      <span style={{ color: '#94a3b8' }}>: </span>
                      {isColor && (
                        <span
                          style={{
                            display: 'inline-block',
                            width: 10,
                            height: 10,
                            borderRadius: 2,
                            background: p.value,
                            border: '1px solid rgba(255, 255, 255, 0.4)',
                            marginRight: 4,
                            verticalAlign: 'middle',
                          }}
                        />
                      )}
                      <span style={{ color: '#f1f5f9' }}>{p.value}</span>
                      <span style={{ color: '#94a3b8' }}>;</span>
                    </div>
                  );
                })}

              <div style={{ color: '#94a3b8' }}>{'}'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function isColorProperty(name: string, value: string): boolean {
  if (name.includes('color') || name.includes('background')) return true;
  return isColorValue(value);
}
