import React from 'react';

interface ApiTesterIconProps {
  size?: number;
  stroke?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const ApiTesterIcon: React.FC<ApiTesterIconProps> = ({
  size = 18,
  stroke = '#fb7185', // Rose / coral pink from screenshots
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
      {/* 3-node connected network ring matching the screenshot */}
      {/* Node 1: Top Center */}
      <circle cx="12" cy="5.5" r="2.5" stroke={stroke} strokeWidth="1.8" />
      {/* Node 2: Bottom Right */}
      <circle cx="17.5" cy="16.5" r="2.5" stroke={stroke} strokeWidth="1.8" />
      {/* Node 3: Bottom Left */}
      <circle cx="6.5" cy="16.5" r="2.5" stroke={stroke} strokeWidth="1.8" />

      {/* Curving interconnected links */}
      {/* Link: Top to Bottom-Right */}
      <path
        d="M13.8 7.3C15.6 9.6 16.8 12.2 16.5 14"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Link: Bottom-Right to Bottom-Left */}
      <path
        d="M15 17.5C12.5 18.5 9.5 18.5 9 17.5"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Link: Bottom-Left to Top */}
      <path
        d="M7.5 14C7.2 12.2 8.4 9.6 10.2 7.3"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Central connective core hub */}
      <circle cx="12" cy="13" r="1.2" fill={stroke} />
      <path
        d="M12 8.5V11.5M10.8 14.2L8.8 15.5M13.2 14.2L15.2 15.5"
        stroke={stroke}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};
