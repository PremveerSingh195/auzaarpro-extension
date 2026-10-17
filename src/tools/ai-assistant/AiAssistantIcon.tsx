import React from 'react';

interface AiAssistantIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const AiAssistantIcon: React.FC<AiAssistantIconProps> = ({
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
      {/* Primary 4-pointed sparkle */}
      <path d="M15 4c0 3.866 3.134 7 7 7-3.866 0-7 3.134-7 7 0-3.866-3.134-7-7-7 3.866 0 7-3.134 7-7z" />
      {/* Secondary smaller 4-pointed sparkle */}
      <path d="M7 14c0 2.209 1.791 4 4 4-2.209 0-4 1.791-4 4 0-2.209-1.791-4-4-4 2.209 0 4-1.791 4-4z" />
    </svg>
  );
};
