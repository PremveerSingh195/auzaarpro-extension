import React from 'react';

interface TabManagerIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const TabManagerIcon: React.FC<TabManagerIconProps> = ({
  size = 18,
  color,
  stroke,
  strokeWidth = 2,
  className,
  style,
}) => {
  const strokeColor = color || stroke || 'currentColor';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
    >
      {/* Outer rounded window / tab container */}
      <rect
        x="3"
        y="4"
        width="18"
        height="16"
        rx="4.5"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
      />
      {/* Top tab header divider line */}
      <line
        x1="3"
        y1="9.5"
        x2="21"
        y2="9.5"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
};
