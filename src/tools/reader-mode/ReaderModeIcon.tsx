import React from 'react';

interface ReaderModeIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const ReaderModeIcon: React.FC<ReaderModeIconProps> = ({
  size = 18,
  color,
  stroke,
  className = '',
  strokeWidth = 2,
  style,
}) => {
  const strokeColor = stroke || color || '#eab308'; // Golden yellow matching screenshot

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
      {/* Left page */}
      <path d="M2 4.5C2 4.5 5 4 8.5 4C10.5 4 12 5.5 12 5.5V20C12 20 10.5 18.5 8.5 18.5C5 18.5 2 19 2 19V4.5Z" />
      {/* Right page */}
      <path d="M22 4.5C22 4.5 19 4 15.5 4C13.5 4 12 5.5 12 5.5V20C12 20 13.5 18.5 15.5 18.5C19 18.5 22 19 22 19V4.5Z" />
    </svg>
  );
};
