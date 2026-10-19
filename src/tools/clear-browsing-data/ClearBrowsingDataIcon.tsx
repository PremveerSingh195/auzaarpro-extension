import React from 'react';

interface ClearBrowsingDataIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const ClearBrowsingDataIcon: React.FC<ClearBrowsingDataIconProps> = ({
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
      {/* Outer rounded tag with pointed tip */}
      <path
        d="M4.5 5.5H15.2C15.8 5.5 16.4 5.8 16.8 6.3L21.2 12L16.8 17.7C16.4 18.2 15.8 18.5 15.2 18.5H4.5C3.4 18.5 2.5 17.6 2.5 16.5V7.5C2.5 6.4 3.4 5.5 4.5 5.5Z"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* X / Cross centered inside */}
      <line
        x1="8"
        y1="9.5"
        x2="13"
        y2="14.5"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <line
        x1="13"
        y1="9.5"
        x2="8"
        y2="14.5"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
    </svg>
  );
};
