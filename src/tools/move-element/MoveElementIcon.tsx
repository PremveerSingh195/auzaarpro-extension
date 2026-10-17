import React from 'react';

interface MoveElementIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const MoveElementIcon: React.FC<MoveElementIconProps> = ({
  size = 18,
  color,
  stroke,
  className = '',
  strokeWidth = 2,
  style,
}) => {
  const strokeColor = stroke || color || '#f59e0b';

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
      {/* Hand with pointing index finger */}
      <path d="M10 12.5V5.5a1.5 1.5 0 0 0-3 0V14" />
      <path d="M7 11.5a1.5 1.5 0 0 0-3 0v4a6 6 0 0 0 6 6h2a6 6 0 0 0 6-6v-3.5a1.5 1.5 0 0 0-3 0V11a1.5 1.5 0 0 0-3 0" />

      {/* 4-way move cross arrows at top-right */}
      <path d="M19 1.5v6" />
      <path d="M16 4.5h6" />
      <path d="M17.5 3L19 1.5 20.5 3" />
      <path d="M17.5 6L19 7.5 20.5 6" />
      <path d="M17.5 3L16 4.5 17.5 6" />
      <path d="M20.5 3L22 4.5 20.5 6" />
    </svg>
  );
};
