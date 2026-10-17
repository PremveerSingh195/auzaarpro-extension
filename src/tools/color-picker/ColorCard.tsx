import React, { useState } from 'react';
import { Copy, Check, Trash2 } from 'lucide-react';
import { PickedColor, ColorFormat, formatColorString, getContrastTextColor } from './types';
import { copyColorText } from './colorEngine';

interface ColorCardProps {
  color: PickedColor;
  format: ColorFormat;
  onDelete: (id: string) => void;
}

export const ColorCard: React.FC<ColorCardProps> = ({ color, format, onDelete }) => {
  const [copied, setCopied] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const formattedValue = formatColorString(color, format);
  const textColor = getContrastTextColor(color.rgb.r, color.rgb.g, color.rgb.b);

  const handleCopy = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const ok = await copyColorText(formattedValue);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    }
  };

  const isLight = textColor === '#0f172a';
  const buttonBg = isLight ? 'rgba(0, 0, 0, 0.08)' : 'rgba(255, 255, 255, 0.12)';
  const buttonHoverBg = isLight ? 'rgba(0, 0, 0, 0.18)' : 'rgba(255, 255, 255, 0.25)';

  return (
    <div
      onClick={() => handleCopy()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title="Click to copy color"
      style={{
        background: color.hex,
        borderRadius: 14,
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer',
        position: 'relative',
        boxShadow: isHovered
          ? '0 8px 24px rgba(0, 0, 0, 0.35), 0 0 0 1.5px rgba(255, 255, 255, 0.15)'
          : '0 4px 14px rgba(0, 0, 0, 0.22)',
        transition: 'transform 0.14s ease, box-shadow 0.14s ease',
        transform: isHovered ? 'translateY(-1px)' : 'none',
        minHeight: 64,
        boxSizing: 'border-box',
        userSelect: 'none',
      }}
    >
      {/* Color Text Value (Bold Monospace) */}
      <span
        style={{
          fontFamily: "'JetBrains Mono', 'SF Mono', Consolas, Menlo, monospace",
          fontSize: 18,
          fontWeight: 700,
          color: textColor,
          letterSpacing: '-0.02em',
        }}
      >
        {formattedValue}
      </span>

      {/* Action Buttons (Copy / Copied Indicator & Delete) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          opacity: copied || isHovered ? 1 : 0.85,
          transition: 'opacity 0.12s ease',
        }}
      >
        {copied ? (
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 12,
              fontWeight: 700,
              color: textColor,
              background: buttonBg,
              padding: '4px 10px',
              borderRadius: 8,
              animation: 'auzaar-scale-in 0.12s ease',
            }}
          >
            <Check size={13} strokeWidth={2.8} />
            Copied!
          </span>
        ) : (
          <>
            {/* Copy Button */}
            <button
              onClick={handleCopy}
              title="Copy color value"
              style={{
                background: buttonBg,
                border: 'none',
                color: textColor,
                cursor: 'pointer',
                padding: '6px 8px',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.12s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = buttonHoverBg)}
              onMouseLeave={(e) => (e.currentTarget.style.background = buttonBg)}
            >
              <Copy size={14} strokeWidth={2} />
            </button>

            {/* Delete Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDelete(color.id);
              }}
              title="Remove color"
              style={{
                background: buttonBg,
                border: 'none',
                color: textColor,
                cursor: 'pointer',
                padding: '6px 8px',
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.12s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = buttonHoverBg)}
              onMouseLeave={(e) => (e.currentTarget.style.background = buttonBg)}
            >
              <Trash2 size={14} strokeWidth={2} />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
