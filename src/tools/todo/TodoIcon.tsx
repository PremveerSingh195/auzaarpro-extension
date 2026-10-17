import React from 'react';

interface TodoIconProps {
  size?: number;
  stroke?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const TodoIcon: React.FC<TodoIconProps> = ({
  size = 18,
  stroke = '#22c55e', // Emerald / Green from screenshot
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
      {/* Rounded square container */}
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="5"
        stroke={stroke}
        strokeWidth="2.1"
      />
      {/* Checkmark inside */}
      <path
        d="M8.5 12.2l2.3 2.3 4.7-4.7"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
