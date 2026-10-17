import React from 'react';

interface AccessibilityIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const AccessibilityIcon: React.FC<AccessibilityIconProps> = ({
  size = 18,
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
      <circle cx="12" cy="7" r="3" />
      <path d="M6 19v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" />
      <circle cx="5" cy="9" r="2" />
      <path d="M2 19v-1a3 3 0 0 1 3-3" />
      <circle cx="19" cy="9" r="2" />
      <path d="M22 19v-1a3 3 0 0 0-3-3" />
    </svg>
  );
};
