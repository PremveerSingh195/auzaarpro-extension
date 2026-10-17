import React from 'react';

interface ListFontsIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const ListFontsIcon: React.FC<ListFontsIconProps> = ({
  size = 16,
  color = 'currentColor',
  strokeWidth = 2,
  className,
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
      style={style}
    >
      {/* Three horizontal text lines */}
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="11" y2="18" />
      
      {/* Small gear in bottom right */}
      <circle cx="18" cy="18" r="2.8" strokeWidth={strokeWidth - 0.2} />
      <path d="M18 13.8v1.4M18 20.8v1.4M13.8 18h1.4M20.8 18h1.4M15 15l1 1M20 20l1 1M15 21l1-1M20 15l1 1" strokeWidth={strokeWidth - 0.3} />
    </svg>
  );
};
