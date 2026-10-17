import React from 'react';

interface PageOutlinerIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const PageOutlinerIcon: React.FC<PageOutlinerIconProps> = ({
  size = 18,
  color,
  stroke,
  className = '',
  strokeWidth = 2,
  style,
}) => {
  const strokeColor = stroke || color || '#10b981';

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
      {/* Top parent node */}
      <rect x="9" y="3" width="6" height="5" rx="1.5" />
      {/* Connecting branch tree lines */}
      <path d="M12 8v4" />
      <path d="M5 16v-2.5a1.5 1.5 0 0 1 1.5-1.5h11a1.5 1.5 0 0 1 1.5 1.5V16" />
      {/* Bottom child nodes */}
      <rect x="2" y="16" width="6" height="5" rx="1.5" />
      <rect x="16" y="16" width="6" height="5" rx="1.5" />
    </svg>
  );
};
