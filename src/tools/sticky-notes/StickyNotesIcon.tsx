import React from 'react';

interface StickyNotesIconProps {
  size?: number;
  stroke?: string;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const StickyNotesIcon: React.FC<StickyNotesIconProps> = ({
  size = 18,
  stroke,
  color,
  className,
  style,
}) => {
  const iconStroke = color || stroke || '#facc15';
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
      {/* Note body with rounded corners */}
      <rect
        x="4"
        y="5.5"
        width="16"
        height="15.5"
        rx="4"
        stroke={iconStroke}
        strokeWidth="2"
      />
      {/* Paperclip / hanger at the top */}
      <path
        d="M10 5.5V3.5a2 2 0 1 1 4 0v2"
        stroke={iconStroke}
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Horizontal text lines inside note */}
      <path
        d="M8 11.5h8"
        stroke={iconStroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M8 15h5"
        stroke={iconStroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
};
