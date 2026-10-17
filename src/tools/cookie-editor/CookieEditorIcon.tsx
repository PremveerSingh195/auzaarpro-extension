import React from 'react';

interface CookieEditorIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const CookieEditorIcon: React.FC<CookieEditorIconProps> = ({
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
      <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5Z" />
      <path d="M8.5 8.5v.01" strokeWidth={strokeWidth + 1} />
      <path d="M12 12v.01" strokeWidth={strokeWidth + 1} />
      <path d="M8.5 15.5v.01" strokeWidth={strokeWidth + 1} />
      <path d="M15.5 15.5v.01" strokeWidth={strokeWidth + 1} />
    </svg>
  );
};
