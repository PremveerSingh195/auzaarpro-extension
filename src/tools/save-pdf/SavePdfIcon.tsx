import React from 'react';

interface SavePdfIconProps {
  size?: number;
  color?: string;
  stroke?: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}

export const SavePdfIcon: React.FC<SavePdfIconProps> = ({
  size = 18,
  color,
  stroke,
  className = '',
  strokeWidth = 2,
  style,
}) => {
  const orange = stroke || color || '#f97316'; // Orange accent matching screenshots

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={orange}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0, ...style }}
    >
      {/* Document outline with folded top-right corner */}
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      {/* PDF text label */}
      <text
        x="12"
        y="17"
        fill={orange}
        stroke="none"
        fontSize="6.2"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
        textAnchor="middle"
      >
        PDF
      </text>
    </svg>
  );
};
