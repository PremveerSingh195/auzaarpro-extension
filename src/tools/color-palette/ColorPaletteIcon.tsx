import React from 'react';

interface ColorPaletteIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const ColorPaletteIcon: React.FC<ColorPaletteIconProps> = ({
  size = 16,
  color = 'currentColor',
  strokeWidth = 2,
  className,
  style,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      <circle cx="12" cy="8.2" r="4.2" />
      <circle cx="7.8" cy="15.2" r="4.2" />
      <circle cx="16.2" cy="15.2" r="4.2" />
    </svg>
  );
};
