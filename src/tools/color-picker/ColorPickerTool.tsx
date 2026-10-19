import React, { useState, useEffect, useRef } from 'react';
import {
  Pipette,
  Wand2,
  Pin,
  X,
  Copy,
  Trash2,
  FileText,
  Download,
  Image as ImageIcon,
  Check,
} from 'lucide-react';
import { PickedColor, ColorFormat, createPickedColor, formatColorString } from './types';
import {
  pickColorWithEyeDropper,
  extractPagePalette,
  exportPaletteAsText,
  exportPaletteAsJson,
  exportPaletteAsPng,
  copyColorText,
} from './colorEngine';
import { ColorCard } from './ColorCard';

interface ColorPickerToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

const STORAGE_KEY = 'auzaar_picked_colors';
const FORMAT_KEY = 'auzaar_color_format';

export const ColorPickerTool: React.FC<ColorPickerToolProps> = ({
  onClose,
  onSwitchTool,
  isPinned = false,
  onTogglePin,
}) => {
  const [pickedColors, setPickedColors] = useState<PickedColor[]>(() => [
    createPickedColor('#ededed'),
  ]);
  const [format, setFormat] = useState<ColorFormat>('HEX');
  const [isPickerActive, setIsPickerActive] = useState<boolean>(false);
  const [copyAllFeedback, setCopyAllFeedback] = useState<boolean>(false);
  const [magicFeedback, setMagicFeedback] = useState<string | null>(null);

  const isPickingRef = useRef<boolean>(false);

  // Load from chrome.storage.local
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.get([STORAGE_KEY, FORMAT_KEY], (res) => {
        if (res?.[STORAGE_KEY] && Array.isArray(res[STORAGE_KEY]) && res[STORAGE_KEY].length > 0) {
          setPickedColors(res[STORAGE_KEY]);
        }
        if (res?.[FORMAT_KEY]) {
          setFormat(res[FORMAT_KEY] as ColorFormat);
        }
      });
    }
  }, []);

  // Save to chrome.storage.local
  const saveColors = (colors: PickedColor[]) => {
    setPickedColors(colors);
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.set({ [STORAGE_KEY]: colors }).catch(() => {});
    }
  };

  const handleFormatChange = (fmt: ColorFormat) => {
    setFormat(fmt);
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.set({ [FORMAT_KEY]: fmt }).catch(() => {});
    }
  };

  // Trigger EyeDropper
  const handleStartPicker = async () => {
    if (isPickingRef.current) return;
    isPickingRef.current = true;
    setIsPickerActive(true);

    try {
      const hex = await pickColorWithEyeDropper();
      if (hex) {
        const newColor = createPickedColor(hex);
        // Prepend new color to top of history
        const updated = [newColor, ...pickedColors.filter((c) => c.hex.toLowerCase() !== hex.toLowerCase())];
        saveColors(updated);
      }
    } finally {
      isPickingRef.current = false;
      setIsPickerActive(false);
    }
  };

  // Keyboard shortcut listener: Esc to close if not picking, or Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPickerActive) {
        onClose();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onSwitchTool?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onSwitchTool, isPickerActive]);

  // Magic wand: scan webpage for color palette
  const handleExtractPalette = () => {
    const palette = extractPagePalette();
    if (palette.length > 0) {
      // Merge with existing
      const existingHexes = new Set(pickedColors.map((c) => c.hex.toLowerCase()));
      const newItems = palette.filter((c) => !existingHexes.has(c.hex.toLowerCase()));
      const combined = [...newItems, ...pickedColors];
      saveColors(combined);
      setMagicFeedback(`Found ${palette.length} page colors!`);
      setTimeout(() => setMagicFeedback(null), 2000);
    } else {
      setMagicFeedback('No distinct page colors detected');
      setTimeout(() => setMagicFeedback(null), 2000);
    }
  };

  // Delete single color
  const handleDeleteColor = (id: string) => {
    const remaining = pickedColors.filter((c) => c.id !== id);
    saveColors(remaining);
  };

  // Clear all colors
  const handleClearAll = () => {
    saveColors([]);
  };

  // Copy all colors
  const handleCopyAll = async () => {
    if (pickedColors.length === 0) return;
    const text = pickedColors.map((c) => formatColorString(c, format)).join('\n');
    const ok = await copyColorText(text);
    if (ok) {
      setCopyAllFeedback(true);
      setTimeout(() => setCopyAllFeedback(false), 1500);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: '100%',
        maxHeight: '100%',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        boxSizing: 'border-box',
        userSelect: 'none',
        background: '#141518',
        borderRadius: 'inherit',
        overflow: 'hidden',
      }}
    >
      {/* ================= 1. HEADER ================= */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#16171d',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        {/* Left: Icon & Title with Status Dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <Pipette size={17} strokeWidth={2} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ fontSize: 14.5, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.01em' }}>
              Color Picker
            </span>
            <span
              style={{
                width: 6.5,
                height: 6.5,
                borderRadius: '50%',
                background: '#22c55e',
                boxShadow: '0 0 8px #22c55e',
              }}
            />
          </div>
        </div>

        {/* Right Actions: Magic Wand, Pin, Close */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Magic Wand / Auto-Detect */}
          <button
            onClick={handleExtractPalette}
            title={magicFeedback || 'Auto-detect page color palette'}
            style={{
              background: magicFeedback ? 'rgba(34, 197, 94, 0.2)' : 'transparent',
              border: magicFeedback ? '1px solid rgba(34, 197, 94, 0.4)' : 'none',
              color: magicFeedback ? '#4ade80' : '#94a3b8',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (!magicFeedback) e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              if (!magicFeedback) e.currentTarget.style.color = '#94a3b8';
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

      {/* Main Content Area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          boxSizing: 'border-box',
        }}
      >
        {/* ================= 2. PICKER STATUS / ACTION PILL ================= */}
        <button
          onClick={handleStartPicker}
          style={{
            background: isPickerActive
              ? 'rgba(37, 99, 235, 0.18)'
              : 'rgba(255, 255, 255, 0.05)',
            border: isPickerActive
              ? '1px solid rgba(59, 130, 246, 0.5)'
              : '1px solid rgba(255, 255, 255, 0.12)',
            borderRadius: 14,
            padding: '11px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            cursor: 'pointer',
            textAlign: 'left',
            width: '100%',
            boxSizing: 'border-box',
            transition: 'all 0.15s ease',
            boxShadow: isPickerActive
              ? '0 0 16px rgba(59, 130, 246, 0.25)'
              : '0 2px 8px rgba(0, 0, 0, 0.15)',
          }}
          onMouseEnter={(e) => {
            if (!isPickerActive) {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.22)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isPickerActive) {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
            }
          }}
        >
          {/* Circular Badge Icon */}
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.25)',
            }}
          >
            <Pipette size={15} color="#0f172a" strokeWidth={2.4} />
          </div>

          {/* Description Text */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>
              {isPickerActive ? 'Picker active' : 'Pick color'}
            </span>
            <span style={{ color: '#94a3b8', fontWeight: 400 }}>
              {isPickerActive ? '· click any pixel · Esc to stop' : '· click any pixel · Esc to stop'}
            </span>
          </div>
        </button>

        {/* ================= 3. FORMAT SELECTOR ROW ================= */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: '#64748b',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            FORMAT
          </span>

          <div
            style={{
              background: '#16171d',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 20,
              padding: 3,
              display: 'flex',
              gap: 2,
            }}
          >
            {(['HEX', 'RGB', 'RGBA', 'HSL', 'HSLA'] as ColorFormat[]).map((fmt) => {
              const active = format === fmt;
              return (
                <button
                  key={fmt}
                  onClick={() => handleFormatChange(fmt)}
                  style={{
                    background: active ? '#232530' : 'transparent',
                    border: active
                      ? '1px solid rgba(255, 255, 255, 0.15)'
                      : '1px solid transparent',
                    color: active ? '#ffffff' : '#94a3b8',
                    fontWeight: active ? 700 : 500,
                    fontSize: 11,
                    padding: '3px 9px',
                    borderRadius: 16,
                    cursor: 'pointer',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!active) e.currentTarget.style.color = '#ffffff';
                  }}
                  onMouseLeave={(e) => {
                    if (!active) e.currentTarget.style.color = '#94a3b8';
                  }}
                >
                  {fmt}
                </button>
              );
            })}
          </div>
        </div>

        {/* ================= 4. PICKED HEADER & CONTROLS ================= */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: '#64748b',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            PICKED · {pickedColors.length}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Copy All */}
            {pickedColors.length > 0 && (
              <button
                onClick={handleCopyAll}
                title="Copy all colors as list"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: copyAllFeedback ? '#4ade80' : '#94a3b8',
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 4px',
                  borderRadius: 4,
                  transition: 'color 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  if (!copyAllFeedback) e.currentTarget.style.color = '#ffffff';
                }}
                onMouseLeave={(e) => {
                  if (!copyAllFeedback) e.currentTarget.style.color = '#94a3b8';
                }}
              >
                {copyAllFeedback ? (
                  <>
                    <Check size={12} strokeWidth={2.5} />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy size={12} />
                    Copy all
                  </>
                )}
              </button>
            )}

            {/* Clear */}
            {pickedColors.length > 0 && (
              <button
                onClick={handleClearAll}
                title="Clear all colors"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '2px 4px',
                  borderRadius: 4,
                  transition: 'color 0.12s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
              >
                <Trash2 size={12} />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* ================= 5. COLOR CARDS LIST ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {pickedColors.map((color) => (
            <ColorCard
              key={color.id}
              color={color}
              format={format}
              onDelete={handleDeleteColor}
            />
          ))}

          {pickedColors.length === 0 && (
            <div
              style={{
                padding: '36px 16px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                color: '#64748b',
                background: '#16171d',
                borderRadius: 14,
                border: '1px dashed rgba(255, 255, 255, 0.08)',
              }}
            >
              <Pipette size={26} strokeWidth={1.5} color="#475569" />
              <span style={{ fontSize: 13, color: '#94a3b8' }}>No colors picked yet</span>
              <span style={{ fontSize: 11, color: '#64748b', maxWidth: 220 }}>
                Click "Pick color" above or use the magic wand to detect colors from this page.
              </span>
            </div>
          )}
        </div>

        {/* ================= 6. EXPORT BUTTONS ROW ================= */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            paddingTop: 4,
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          {/* Text Export */}
          <button
            onClick={() => exportPaletteAsText(pickedColors, format)}
            disabled={pickedColors.length === 0}
            title="Export palette as plain text"
            style={{
              flex: 1,
              height: 34,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: pickedColors.length === 0 ? '#475569' : '#cbd5e1',
              fontSize: 12,
              fontWeight: 600,
              cursor: pickedColors.length === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (pickedColors.length > 0) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                e.currentTarget.style.color = '#ffffff';
              }
            }}
            onMouseLeave={(e) => {
              if (pickedColors.length > 0) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                e.currentTarget.style.color = '#cbd5e1';
              }
            }}
          >
            <FileText size={13} strokeWidth={1.8} />
            Text
          </button>

          {/* JSON Export */}
          <button
            onClick={() => exportPaletteAsJson(pickedColors, format)}
            disabled={pickedColors.length === 0}
            title="Download palette as JSON file"
            style={{
              flex: 1,
              height: 34,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: pickedColors.length === 0 ? '#475569' : '#cbd5e1',
              fontSize: 12,
              fontWeight: 600,
              cursor: pickedColors.length === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (pickedColors.length > 0) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                e.currentTarget.style.color = '#ffffff';
              }
            }}
            onMouseLeave={(e) => {
              if (pickedColors.length > 0) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                e.currentTarget.style.color = '#cbd5e1';
              }
            }}
          >
            <Download size={13} strokeWidth={1.8} />
            JSON
          </button>

          {/* PNG Export */}
          <button
            onClick={() => exportPaletteAsPng(pickedColors, format)}
            disabled={pickedColors.length === 0}
            title="Download palette as PNG color swatch"
            style={{
              flex: 1,
              height: 34,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: pickedColors.length === 0 ? '#475569' : '#cbd5e1',
              fontSize: 12,
              fontWeight: 600,
              cursor: pickedColors.length === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (pickedColors.length > 0) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
                e.currentTarget.style.color = '#ffffff';
              }
            }}
            onMouseLeave={(e) => {
              if (pickedColors.length > 0) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                e.currentTarget.style.color = '#cbd5e1';
              }
            }}
          >
            <ImageIcon size={13} strokeWidth={1.8} />
            PNG
          </button>
        </div>
      </div>

      {/* ================= 7. FOOTER BAR ================= */}
      <div
        style={{
          height: 36,
          background: '#0e0f12',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 14px',
          gap: 14,
          fontSize: 11,
          color: '#64748b',
          flexShrink: 0,
        }}
      >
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
            ⌘K
          </kbd>
          <span>switch tool</span>
        </div>
      </div>
    </div>
  );
};
