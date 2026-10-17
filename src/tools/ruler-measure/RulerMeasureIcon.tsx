import React from 'react';

interface RulerMeasureIconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const RulerMeasureIcon: React.FC<RulerMeasureIconProps> = ({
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
      <g transform="rotate(-45 12 12)">
        {/* Rounded ruler body */}
        <rect x="3" y="8" width="18" height="8" rx="2.5" />
        {/* Measurement tick marks along bottom-right edge */}
        <line x1="7" y1="16" x2="7" y2="13" strokeWidth={strokeWidth - 0.4} />
        <line x1="10" y1="16" x2="10" y2="13.8" strokeWidth={strokeWidth - 0.4} />
        <line x1="13" y1="16" x2="13" y2="13" strokeWidth={strokeWidth - 0.4} />
        <line x1="16" y1="16" x2="16" y2="13.8" strokeWidth={strokeWidth - 0.4} />
      </g>
    </svg>
  );
};
