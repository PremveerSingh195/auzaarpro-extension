import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Pin,
  PinOff,
  Search,
  Power,
  Copy,
  Check,
  RotateCcw,
  Target,
  MousePointerClick,
} from 'lucide-react';
import { FontChangerIcon } from './FontChangerIcon';
import { FONTS_CATALOG } from './fontList';
import {
  loadGoogleFont,
  applyFontOverride,
  resetFontOverrides,
  generateCopyableCss,
} from './fontEngine';
import { FontPickerOverlay } from './FontPickerOverlay';
import { ApplyTarget, FontCategory, FontItem } from './types';

interface FontChangerToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const FontChangerTool: React.FC<FontChangerToolProps> = ({
  onClose,
  isPinned,
  onTogglePin,
}) => {
  // State
  const [selectedTarget, setSelectedTarget] = useState<ApplyTarget>('full-page');
  const [customSelector, setCustomSelector] = useState<string>('');
  const [isPickingElement, setIsPickingElement] = useState<boolean>(false);

  const [selectedCategory, setSelectedCategory] = useState<FontCategory>('sans');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFont, setSelectedFont] = useState<FontItem>(FONTS_CATALOG[0]); // Default Inter
  const [isActive, setIsActive] = useState<boolean>(true);
  const [copiedCss, setCopiedCss] = useState<boolean>(false);

  // Preload top fonts for preview
  useEffect(() => {
    FONTS_CATALOG.slice(0, 15).forEach((f) => loadGoogleFont(f.name, f.isLocal));
  }, []);

  // Whenever font, target, or active state changes, apply live to page
  useEffect(() => {
    if (selectedFont) {
      loadGoogleFont(selectedFont.name, selectedFont.isLocal);
      applyFontOverride({
        fontName: selectedFont.name,
        fallback: selectedFont.fallback,
        target: selectedTarget,
        customSelector,
        isEnabled: isActive,
      });
    }
  }, [selectedFont, selectedTarget, customSelector, isActive]);

  // Clean up styles on unmount
  useEffect(() => {
    return () => {
      // Don't remove if pinned/persisted unless user resets
    };
  }, []);

  // Filter fonts
  const filteredFonts = useMemo(() => {
    return FONTS_CATALOG.filter((f) => {
      const matchesCat = f.category === selectedCategory;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery = !query || f.name.toLowerCase().includes(query);
      return matchesCat && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  // Load preview fonts when category changes
  useEffect(() => {
    filteredFonts.slice(0, 10).forEach((f) => loadGoogleFont(f.name, f.isLocal));
  }, [filteredFonts]);

  const handleSelectFont = (font: FontItem) => {
    loadGoogleFont(font.name, font.isLocal);
    setSelectedFont(font);
    setIsActive(true);
  };

  const handleToggleActive = () => {
    setIsActive((prev) => !prev);
  };

  const handleReset = () => {
    resetFontOverrides();
    setIsActive(false);
    setSelectedTarget('full-page');
    setCustomSelector('');
    setSelectedFont(FONTS_CATALOG[0]);
  };

  const handleCopyCss = () => {
    const css = generateCopyableCss({
      fontName: selectedFont.name,
      fallback: selectedFont.fallback,
      target: selectedTarget,
      customSelector,
      isLocal: selectedFont.isLocal,
    });
    navigator.clipboard.writeText(css);
    setCopiedCss(true);
    setTimeout(() => setCopiedCss(false), 2000);
  };

  const handleElementPicked = (selector: string) => {
    setCustomSelector(selector);
    setSelectedTarget('custom-element');
    setIsPickingElement(false);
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
      {/* Element Picker Overlay */}
      <FontPickerOverlay
        isActive={isPickingElement}
        onElementPicked={handleElementPicked}
        onCancel={() => setIsPickingElement(false)}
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
              background: 'rgba(16, 185, 129, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FontChangerIcon size={16} color="#10b981" />
          </div>
          <span style={{ fontSize: 13.5, fontWeight: 600, color: '#f1f5f9', letterSpacing: '-0.01em' }}>
            Font Changer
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
                background: isPinned ? 'rgba(16, 185, 129, 0.2)' : 'transparent',
                border: 'none',
                color: isPinned ? '#10b981' : '#94a3b8',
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
            title="Close Font Changer"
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
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Card 1: Apply to (matching Screenshot 2) */}
        <div
          style={{
            background: '#1c1d22',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            borderRadius: 14,
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#f1f5f9' }}>
            Apply to
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {/* Full page */}
            <button
              onClick={() => {
                setSelectedTarget('full-page');
                setIsPickingElement(false);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                background: selectedTarget === 'full-page' ? '#2c2d38' : 'transparent',
                border:
                  selectedTarget === 'full-page'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid rgba(255, 255, 255, 0.07)',
                color: selectedTarget === 'full-page' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Full page
            </button>

            {/* Headings */}
            <button
              onClick={() => {
                setSelectedTarget('headings');
                setIsPickingElement(false);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                background: selectedTarget === 'headings' ? '#2c2d38' : 'transparent',
                border:
                  selectedTarget === 'headings'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid rgba(255, 255, 255, 0.07)',
                color: selectedTarget === 'headings' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Headings
            </button>

            {/* Paragraphs */}
            <button
              onClick={() => {
                setSelectedTarget('paragraphs');
                setIsPickingElement(false);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                background: selectedTarget === 'paragraphs' ? '#2c2d38' : 'transparent',
                border:
                  selectedTarget === 'paragraphs'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid rgba(255, 255, 255, 0.07)',
                color: selectedTarget === 'paragraphs' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Paragraphs
            </button>

            {/* Buttons */}
            <button
              onClick={() => {
                setSelectedTarget('buttons');
                setIsPickingElement(false);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                background: selectedTarget === 'buttons' ? '#2c2d38' : 'transparent',
                border:
                  selectedTarget === 'buttons'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid rgba(255, 255, 255, 0.07)',
                color: selectedTarget === 'buttons' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Buttons
            </button>

            {/* Links */}
            <button
              onClick={() => {
                setSelectedTarget('links');
                setIsPickingElement(false);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                background: selectedTarget === 'links' ? '#2c2d38' : 'transparent',
                border:
                  selectedTarget === 'links'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid rgba(255, 255, 255, 0.07)',
                color: selectedTarget === 'links' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Links
            </button>

            {/* Code */}
            <button
              onClick={() => {
                setSelectedTarget('code');
                setIsPickingElement(false);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                background: selectedTarget === 'code' ? '#2c2d38' : 'transparent',
                border:
                  selectedTarget === 'code'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid rgba(255, 255, 255, 0.07)',
                color: selectedTarget === 'code' ? '#ffffff' : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              Code
            </button>

            {/* Pick element */}
            <button
              onClick={() => setIsPickingElement((prev) => !prev)}
              style={{
                padding: '6px 14px',
                borderRadius: 9999,
                background:
                  selectedTarget === 'custom-element' || isPickingElement
                    ? '#2c2d38'
                    : 'transparent',
                border:
                  selectedTarget === 'custom-element' || isPickingElement
                    ? '1px solid #10b981'
                    : '1px solid rgba(255, 255, 255, 0.07)',
                color:
                  selectedTarget === 'custom-element' || isPickingElement
                    ? '#10b981'
                    : '#94a3b8',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                transition: 'all 0.15s ease',
              }}
            >
              <MousePointerClick size={13} />
              <span>
                {customSelector
                  ? `Element: ${customSelector}`
                  : isPickingElement
                  ? 'Click element...'
                  : 'Pick element'}
              </span>
            </button>
          </div>
        </div>

        {/* Card 2: Font Selection (matching Screenshot 2) */}
        <div
          style={{
            background: '#1c1d22',
            border: '1px solid rgba(255, 255, 255, 0.07)',
            borderRadius: 14,
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#f1f5f9' }}>
            Font
          </div>

          {/* Category Tabs: Sans, Serif, Mono, Display, Script, Local */}
          <div
            style={{
              display: 'flex',
              background: '#16171c',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 10,
              padding: 3,
              gap: 3,
            }}
          >
            {(['sans', 'serif', 'mono', 'display', 'script', 'local'] as FontCategory[]).map(
              (cat) => {
                const isSelected = selectedCategory === cat;
                const label = cat.charAt(0).toUpperCase() + cat.slice(1);

                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    style={{
                      flex: 1,
                      padding: '6px 0',
                      borderRadius: 7,
                      background: isSelected ? '#2c2d38' : 'transparent',
                      border: isSelected
                        ? '1px solid rgba(255, 255, 255, 0.14)'
                        : '1px solid transparent',
                      color: isSelected ? '#ffffff' : '#94a3b8',
                      fontSize: 11.5,
                      fontWeight: isSelected ? 600 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {label}
                  </button>
                );
              }
            )}
          </div>

          {/* Search Box */}
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={14}
              color="#64748b"
              style={{ position: 'absolute', left: 10, pointerEvents: 'none' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search fonts..."
              style={{
                width: '100%',
                background: '#16171c',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 8,
                padding: '7px 10px 7px 32px',
                color: '#e2e8f0',
                fontSize: 12,
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Font count */}
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            <span style={{ fontWeight: 600, color: '#e2e8f0' }}>{filteredFonts.length}</span>{' '}
            fonts
          </div>

          {/* Scrollable Font List */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              maxHeight: 250,
              overflowY: 'auto',
              paddingRight: 2,
            }}
          >
            {filteredFonts.map((font) => {
              const isSelected = selectedFont.name === font.name;

              return (
                <div
                  key={font.name}
                  onClick={() => handleSelectFont(font)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: isSelected ? '#272832' : 'transparent',
                    border: isSelected
                      ? '1px solid rgba(255, 255, 255, 0.12)'
                      : '1px solid transparent',
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isSelected) {
                      e.currentTarget.style.background = 'transparent';
                    }
                  }}
                >
                  {/* Left Aa Badge rendered in font face */}
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: '#1d1e25',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: isSelected ? '#10b981' : '#cbd5e1',
                      fontSize: 13,
                      fontFamily: `'${font.name}', ${font.fallback}`,
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    Aa
                  </div>

                  {/* Font Name rendered in actual font face */}
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: isSelected ? 600 : 500,
                      color: isSelected ? '#ffffff' : '#e2e8f0',
                      fontFamily: `'${font.name}', ${font.fallback}`,
                    }}
                  >
                    {font.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar matching Screenshot 2 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.02)',
        }}
      >
        {/* Active Toggle Button */}
        <button
          onClick={handleToggleActive}
          title={isActive ? 'Disable font overrides' : 'Enable font overrides'}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: isActive ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.02)',
            border: isActive
              ? '1px solid rgba(255, 255, 255, 0.12)'
              : '1px solid rgba(255, 255, 255, 0.05)',
            borderRadius: 9999,
            padding: '6px 12px',
            color: isActive ? '#f8fafc' : '#64748b',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <Power size={13} color={isActive ? '#10b981' : '#64748b'} />
          <span>{isActive ? 'Active' : 'Inactive'}</span>
        </button>

        {/* Copy CSS Button */}
        <button
          onClick={handleCopyCss}
          title="Copy CSS snippet"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: copiedCss ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 9999,
            padding: '6px 12px',
            color: copiedCss ? '#10b981' : '#cbd5e1',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {copiedCss ? <Check size={13} /> : <Copy size={13} />}
          <span>{copiedCss ? 'Copied' : 'Copy CSS'}</span>
        </button>

        {/* Reset Button */}
        <button
          onClick={handleReset}
          title="Reset fonts to original page styles"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 9999,
            padding: '6px 12px',
            color: '#cbd5e1',
            fontSize: 12,
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#ffffff';
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#cbd5e1';
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
          }}
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
};
