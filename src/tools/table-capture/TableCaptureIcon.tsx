import React from 'react';

interface TableCaptureIconProps {
  size?: number;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const TableCaptureIcon: React.FC<TableCaptureIconProps> = ({
  size = 18,
  color = '#84cc16',
  className,
  style,
}) => {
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
      {/* Outer rounded table container */}
      <rect
        x="3"
        y="4"
        width="18"
        height="16"
        rx="3.5"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Horizontal divider */}
      <line
        x1="3"
        y1="12"
        x2="21"
        y2="12"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Top half vertical dividers */}
      <line
        x1="9"
        y1="4"
        x2="9"
        y2="12"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="15"
        y1="4"
        x2="15"
        y2="12"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Bottom half vertical dividers */}
      <line
        x1="9"
        y1="12"
        x2="9"
        y2="20"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="15"
        y1="12"
        x2="15"
        y2="20"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
};
