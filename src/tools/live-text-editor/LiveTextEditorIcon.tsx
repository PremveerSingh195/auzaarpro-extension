import React from 'react';

interface LiveTextEditorIconProps {
  size?: number;
  color?: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const LiveTextEditorIcon: React.FC<LiveTextEditorIconProps> = ({
  size = 18,
  color = 'currentColor',
  className = '',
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
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
    >
      {/* Horizontal pill capsule */}
      <rect x="5" y="8" width="14" height="8" rx="4" />
      {/* I-Beam top cap */}
      <line x1="8.5" y1="4" x2="15.5" y2="4" />
      {/* I-Beam vertical stem */}
      <line x1="12" y1="4" x2="12" y2="20" />
      {/* I-Beam bottom cap */}
      <line x1="8.5" y1="20" x2="15.5" y2="20" />
    </svg>
  );
};
