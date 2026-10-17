import React from 'react';

interface FontChangerIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const FontChangerIcon: React.FC<FontChangerIconProps> = ({
  size = 18,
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
      {/* Capital A */}
      <path d="M3.5 19L9.5 5l6 14" />
      <path d="M5.5 14.5h8" />
      {/* Lowercase a */}
      <circle cx="18" cy="15" r="3" />
      <path d="M21 12v6" />
    </svg>
  );
};
