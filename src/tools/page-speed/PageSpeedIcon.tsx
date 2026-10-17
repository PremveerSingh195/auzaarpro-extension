import React from 'react';

interface PageSpeedIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const PageSpeedIcon: React.FC<PageSpeedIconProps> = ({
  size = 18,
  color = 'currentColor',
  strokeWidth = 2,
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
      style={style}
    >
      {/* Semicircle dome arc on top */}
      <path d="M4 14a8 8 0 0 1 16 0" />
      {/* Vertical gauge indicator needle pointing up */}
      <line x1="12" y1="13" x2="12" y2="7.5" />
      {/* Center pivot point circle at bottom */}
      <circle cx="12" cy="15" r="2" />
    </svg>
  );
};
