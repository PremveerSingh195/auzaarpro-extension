import React from 'react';

interface CrossPostFinderIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const CrossPostFinderIcon: React.FC<CrossPostFinderIconProps> = ({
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
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      {/* Top Left Node */}
      <circle cx="6" cy="6" r="2.5" />
      {/* Top Right Node */}
      <circle cx="18" cy="6" r="2.5" />
      {/* Bottom Center Node */}
      <circle cx="12" cy="18.5" r="2.5" />
      {/* Bottom stem */}
      <path d="M12 16V13" />
      {/* Left branch */}
      <path d="M12 13C12 9.5 6 9.5 6 8.5" />
      {/* Right branch */}
      <path d="M12 13C12 9.5 18 9.5 18 8.5" />
    </svg>
  );
};
