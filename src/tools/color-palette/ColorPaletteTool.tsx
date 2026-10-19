import React, { useState, useEffect, useMemo } from 'react';
import {
  Pin,
  X,
  RotateCcw,
  Copy,
  Check,
  Eye,
  EyeOff,
  Code,
  FileJson,
  Sparkles,
} from 'lucide-react';
import { ColorPaletteIcon } from './ColorPaletteIcon';
import { ExtractedColor, ColorUsageType, PaletteScanResult } from './types';
import { scanPageColorPalette, generateCssVariables, generateJsonPalette } from './paletteEngine';
import { PaletteHighlightOverlay } from './PaletteHighlightOverlay';

interface ColorPaletteToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

type FilterType = 'All' | ColorUsageType;

export const ColorPaletteTool: React.FC<ColorPaletteToolProps> = ({
  onClose,
  isPinned = true,
  onTogglePin,
}) => {
  const [scanResult, setScanResult] = useState<PaletteScanResult | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('All');
  const [expandedHex, setExpandedHex] = useState<string | null>(null);
  const [highlightedColor, setHighlightedColor] = useState<ExtractedColor | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  // Copy feedback states
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [copiedCss, setCopiedCss] = useState<boolean>(false);
  const [copiedJson, setCopiedJson] = useState<boolean>(false);

  const handleScan = () => {
    setIsScanning(true);
    setHighlightedColor(null);
    try {
      const res = scanPageColorPalette();
      setScanResult(res);
    } catch (err) {
      console.error('[Color Palette] Scan error:', err);
    } finally {
      setTimeout(() => setIsScanning(false), 200);
    }
  };

  useEffect(() => {
    handleScan();
  }, []);

  // Filter colors
  const filteredColors = useMemo(() => {
    if (!scanResult) return [];
    if (selectedFilter === 'All') return scanResult.colors;
    return scanResult.colors.filter((c) => c.types.includes(selectedFilter));
  }, [scanResult, selectedFilter]);

  const handleCopyValue = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(label);
    setTimeout(() => setCopiedType(null), 1600);
  };

  const handleCopyCss = () => {
    if (!scanResult) return;
    const css = generateCssVariables(filteredColors);
    navigator.clipboard.writeText(css);
    setCopiedCss(true);
    setTimeout(() => setCopiedCss(false), 1800);
  };

  const handleCopyJson = () => {
    if (!scanResult) return;
    const json = generateJsonPalette(filteredColors);
    navigator.clipboard.writeText(json);
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1800);
  };

  const handleToggleHighlight = (color: ExtractedColor, e: React.MouseEvent) => {
    e.stopPropagation();
    if (highlightedColor?.hex === color.hex) {
      setHighlightedColor(null);
    } else {
      setHighlightedColor(color);
    }
  };

  const filterOptions: FilterType[] = ['All', 'Text', 'Background', 'Border', 'Outline', 'Fill', 'Stroke'];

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
        {/* 1. Header Toolbar */}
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
                background: 'rgba(244, 63, 94, 0.12)',
                border: '1px solid rgba(244, 63, 94, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fb7185',
              }}
            >
              <ColorPaletteIcon size={16} color="#fb7185" />
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em', color: '#fff' }}>
                Color Palette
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

        {/* 2. Stats & Export Buttons Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px 8px 16px',
            flexShrink: 0,
          }}
        >
          {/* Total Colors Counter */}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 26, fontWeight: 700, color: '#ffffff', letterSpacing: '-0.02em', lineHeight: 1 }}>
              {scanResult ? scanResult.totalColors : '—'}
            </span>
            <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>colors</span>
          </div>

          {/* Action Buttons: Refresh, CSS, JSON */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Refresh Button */}
            <button
              onClick={handleScan}
              title="Rescan page colors"
              disabled={isScanning}
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                border: '1px solid rgba(255, 255, 255, 0.1)',
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#cbd5e1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isScanning ? 'wait' : 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.color = '#cbd5e1';
              }}
            >
              <RotateCcw size={13} style={{ transform: isScanning ? 'rotate(180deg)' : 'none', transition: 'transform 0.3s ease' }} />
            </button>

            {/* CSS Export */}
            <button
              onClick={handleCopyCss}
              title="Copy palette as CSS variables"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '0 10px',
                height: 30,
                borderRadius: 8,
                border: '1px solid rgba(255, 255, 255, 0.1)',
                background: 'rgba(255, 255, 255, 0.05)',
                color: copiedCss ? '#22c55e' : '#cbd5e1',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.color = copiedCss ? '#22c55e' : '#cbd5e1';
              }}
            >
              {copiedCss ? <Check size={12} /> : <Code size={12} />}
              <span>{copiedCss ? 'Copied' : 'CSS'}</span>
            </button>

            {/* JSON Export */}
            <button
              onClick={handleCopyJson}
              title="Copy palette as JSON array"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '0 10px',
                height: 30,
                borderRadius: 8,
                border: '1px solid rgba(255, 255, 255, 0.1)',
                background: 'rgba(255, 255, 255, 0.05)',
                color: copiedJson ? '#22c55e' : '#cbd5e1',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                e.currentTarget.style.color = copiedJson ? '#22c55e' : '#cbd5e1';
              }}
            >
              {copiedJson ? <Check size={12} /> : <FileJson size={12} />}
              <span>{copiedJson ? 'Copied' : 'JSON'}</span>
            </button>
          </div>
        </div>

        {/* 3. Filter Chips Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 16px 12px 16px',
            overflowX: 'auto',
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          {filterOptions.map((f) => {
            const count = scanResult?.typeCounts[f] ?? 0;
            const isSelected = selectedFilter === f;

            return (
              <button
                key={f}
                onClick={() => setSelectedFilter(f)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 9999,
                  border: isSelected
                    ? '1px solid rgba(255, 255, 255, 0.35)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  background: isSelected ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                  color: isSelected ? '#ffffff' : '#94a3b8',
                  fontSize: 11.5,
                  fontWeight: isSelected ? 600 : 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{f}</span>
                <span style={{ fontSize: 10, opacity: isSelected ? 0.9 : 0.65 }}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* 4. Color Swatches List */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {filteredColors.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '40px 16px',
                color: '#64748b',
                fontSize: 13,
                textAlign: 'center',
                gap: 8,
              }}
            >
              <Sparkles size={24} style={{ opacity: 0.5 }} />
              <span>No colors found for category "{selectedFilter}"</span>
            </div>
          ) : (
            filteredColors.map((color) => {
              const isExpanded = expandedHex === color.hex;
              const isHighlighted = highlightedColor?.hex === color.hex;
              const textColor = color.isDark ? '#ffffff' : '#090a0f';
              const secondaryColor = color.isDark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.65)';

              return (
                <div key={color.hex} style={{ width: '100%' }}>
                  {/* Swatch Bar */}
                  <div
                    onClick={() => setExpandedHex(isExpanded ? null : color.hex)}
                    style={{
                      position: 'relative',
                      width: '100%',
                      minHeight: 48,
                      padding: '12px 18px',
                      background: color.alpha < 1
                        ? `linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%), ${color.rgb}`
                        : color.hex,
                      backgroundSize: color.alpha < 1 ? '16px 16px' : 'auto',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      boxSizing: 'border-box',
                      borderBottom: '1px solid rgba(0, 0, 0, 0.08)',
                      transition: 'transform 0.1s ease',
                    }}
                  >
                    {/* Color Hex & Monospace Code */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          fontFamily: "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace",
                          fontSize: 14,
                          fontWeight: 800,
                          letterSpacing: '0.04em',
                          color: textColor,
                        }}
                      >
                        {color.hex}
                      </span>
                      {isHighlighted && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '1px 6px',
                            borderRadius: 4,
                            background: '#f43f5e',
                            color: '#ffffff',
                          }}
                        >
                          ACTIVE
                        </span>
                      )}
                    </div>

                    {/* Usage Count & Types */}
                    <div
                      style={{
                        fontSize: 11.5,
                        fontWeight: 500,
                        color: secondaryColor,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span style={{ fontWeight: 700 }}>{color.count}×</span>
                      <span>·</span>
                      <span>{color.types.join(', ')}</span>
                    </div>
                  </div>

                  {/* Expanded Action Bar */}
                  {isExpanded && (
                    <div
                      style={{
                        background: 'linear-gradient(180deg, #181b22, #111317)',
                        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                        padding: '8px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        overflowX: 'auto',
                        animation: 'auzaar-slide-in 0.15s ease',
                      }}
                    >
                      {/* Copy HEX */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyValue(color.hex, 'hex');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '5px 9px',
                          borderRadius: 6,
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: copiedType === 'hex' ? '#22c55e' : '#cbd5e1',
                          fontSize: 11,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span style={{ color: '#94a3b8', fontSize: 10 }}>HEX</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{color.hex}</span>
                        {copiedType === 'hex' ? <Check size={11} /> : <Copy size={11} />}
                      </button>

                      {/* Copy RGB */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyValue(color.rgb, 'rgb');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '5px 9px',
                          borderRadius: 6,
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: copiedType === 'rgb' ? '#22c55e' : '#cbd5e1',
                          fontSize: 11,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span style={{ color: '#94a3b8', fontSize: 10 }}>RGB</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                          {color.rgb.length > 13 ? color.rgb.slice(0, 11) + '…' : color.rgb}
                        </span>
                        {copiedType === 'rgb' ? <Check size={11} /> : <Copy size={11} />}
                      </button>

                      {/* Copy HSL */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyValue(color.hsl, 'hsl');
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '5px 9px',
                          borderRadius: 6,
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                          background: 'rgba(255, 255, 255, 0.05)',
                          color: copiedType === 'hsl' ? '#22c55e' : '#cbd5e1',
                          fontSize: 11,
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <span style={{ color: '#94a3b8', fontSize: 10 }}>HSL</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>
                          {color.hsl.length > 13 ? color.hsl.slice(0, 11) + '…' : color.hsl}
                        </span>
                        {copiedType === 'hsl' ? <Check size={11} /> : <Copy size={11} />}
                      </button>

                      {/* Highlight on Page Button */}
                      <button
                        onClick={(e) => handleToggleHighlight(color, e)}
                        title={isHighlighted ? 'Clear highlight' : `Highlight ${color.elements.length} elements on page`}
                        style={{
                          marginLeft: 'auto',
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          border: isHighlighted
                            ? '1px solid rgba(244, 63, 94, 0.5)'
                            : '1px solid rgba(255, 255, 255, 0.12)',
                          background: isHighlighted ? 'rgba(244, 63, 94, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                          color: isHighlighted ? '#fb7185' : '#cbd5e1',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          flexShrink: 0,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isHighlighted ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 5. Highlight Overlay */}
      <PaletteHighlightOverlay
        color={highlightedColor}
        onClear={() => setHighlightedColor(null)}
      />
    </>
  );
};
