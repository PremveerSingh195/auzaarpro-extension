import React from 'react';

interface SubredditInsightsIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const SubredditInsightsIcon: React.FC<SubredditInsightsIconProps> = ({
  size = 18,
  color,
  stroke,
  strokeWidth = 1.8,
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
      {/* Rounded container border */}
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="5"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Smooth Analytics Trend Wave Curve */}
      <path
        d="M7 13.5C8.5 13.5 9 11 10.5 11C12 11 12.5 15 14 15C15.5 15 16 9.5 17.5 9.5"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
