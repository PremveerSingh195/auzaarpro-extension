import React from 'react';

interface DarkModeIconProps {
  size?: number;
  color?: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const DarkModeIcon: React.FC<DarkModeIconProps> = ({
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
      {/* Outer Moon disc */}
      <circle cx="12" cy="12" r="9" />
      {/* Three crater details matching screenshot */}
      <circle cx="9" cy="9" r="1.5" />
      <circle cx="15.5" cy="11.5" r="1.2" />
      <circle cx="11.5" cy="15.5" r="1.3" />
    </svg>
  );
};
