import React from 'react';

interface ImageReplacerIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const ImageReplacerIcon: React.FC<ImageReplacerIconProps> = ({
  size = 18,
  color,
  stroke,
  className,
  strokeWidth = 2,
  style,
}) => {
  const strokeColor = stroke || color || '#c084fc';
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
    style={style}
  >
    {/* Rounded frame with gap at top-right for incoming arrow */}
    <path d="M14 3H7a4 4 0 0 0-4 4v10a4 4 0 0 0 4 4h10a4 4 0 0 0 4-4v-7" />
    {/* Inside hill / image arc */}
    <path d="M4 17.5l4.5-4.5a2 2 0 0 1 2.8 0L17 18.5" />
    {/* Downward replacement arrow at top-right */}
    <path d="M19 2.5v6" />
    <path d="M16.5 6l2.5 2.5 2.5-2.5" />
    </svg>
  );
};
