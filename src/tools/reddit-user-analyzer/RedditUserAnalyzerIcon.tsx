import React from 'react';

interface RedditUserAnalyzerIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const RedditUserAnalyzerIcon: React.FC<RedditUserAnalyzerIconProps> = ({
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
      {/* User Head */}
      <circle cx="12" cy="8" r="4" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      {/* User Shoulders */}
      <path
        d="M5 20C5 16.6863 7.68629 14 11 14H13C16.3137 14 19 16.6863 19 20"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
