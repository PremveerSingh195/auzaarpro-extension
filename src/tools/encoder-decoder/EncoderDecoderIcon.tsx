import React from 'react';

interface EncoderDecoderIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const EncoderDecoderIcon: React.FC<EncoderDecoderIconProps> = ({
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
      {/* Padlock Body */}
      <rect
        x="5"
        y="11"
        width="14"
        height="10"
        rx="2.5"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Padlock Shackle */}
      <path
        d="M8 11V7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7V11"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Keyhole dot & slot */}
      <circle cx="12" cy="15" r="1.25" fill={strokeColor} />
      <path d="M12 16.25V18" stroke={strokeColor} strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
};
