import React from 'react';

export const SpeedTestIcon: React.FC<{
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}> = ({ size = 18, color = 'currentColor', strokeWidth = 2, style }) => (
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
    <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z" opacity="0.4" />
    <path d="M12 6v2" />
    <path d="M6 12H4" />
    <path d="M20 12h-2" />
    <path d="m16.24 7.76-1.42 1.42" />
    <path d="m7.76 7.76 1.42 1.42" />
    <path d="m12 12 4-2" strokeWidth={strokeWidth + 0.5} />
    <circle cx="12" cy="12" r="2" fill={color} />
  </svg>
);
