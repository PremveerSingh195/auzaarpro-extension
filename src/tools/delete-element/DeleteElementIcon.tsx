import React from 'react';

interface DeleteElementIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const DeleteElementIcon: React.FC<DeleteElementIconProps> = ({
  size = 18,
  color,
  stroke,
  className = '',
  strokeWidth = 2,
  style,
}) => {
  const strokeColor = stroke || color || '#ef4444';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
    >
      {/* Top handle loop */}
      <path d="M9 3h6a1 1 0 0 1 1 1v2H8V4a1 1 0 0 1 1-1z" />
      {/* Main lid crossbar */}
      <path d="M4 6h16" />
      {/* Bin body with rounded bottom */}
      <path d="M19 6v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      {/* Interior vertical ribs */}
      <line x1="10" y1="10" x2="10" y2="17" />
      <line x1="14" y1="10" x2="14" y2="17" />
    </svg>
  );
};
