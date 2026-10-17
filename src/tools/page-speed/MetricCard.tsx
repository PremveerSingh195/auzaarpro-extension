import React from 'react';
import { PerformanceMetric } from './types';

interface MetricCardProps {
  metric: PerformanceMetric;
}

export const MetricCard: React.FC<MetricCardProps> = ({ metric }) => {
  const isGood = metric.status === 'good';
  const isNeedsWork = metric.status === 'needs-work';

  const color = isGood ? '#10b981' : isNeedsWork ? '#f59e0b' : '#ef4444';
  const statusLabel = isGood ? 'GOOD' : isNeedsWork ? 'NEEDS WORK' : 'POOR';
  const borderColor = isGood
    ? 'rgba(16, 185, 129, 0.28)'
    : isNeedsWork
    ? 'rgba(245, 158, 11, 0.32)'
    : 'rgba(239, 68, 68, 0.32)';

  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.025)',
        border: `1px solid ${borderColor}`,
        borderRadius: 12,
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        boxSizing: 'border-box',
        transition: 'all 0.15s ease',
      }}
    >
      {/* Header: Label and Colored Dot */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 4,
        }}
      >
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: '#94a3b8',
            textTransform: 'uppercase',
          }}
        >
          {metric.label}
        </span>
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            backgroundColor: color,
            boxShadow: `0 0 6px ${color}88`,
          }}
        />
      </div>

      {/* Main Metric Value */}
      <div
        style={{
          fontSize: 19,
          fontWeight: 700,
          color: '#ffffff',
          fontFamily: "'Inter', -apple-system, sans-serif",
          letterSpacing: '-0.02em',
          margin: '2px 0 4px 0',
        }}
      >
        {metric.value}
      </div>

      {/* Status Badge Text */}
      <div
        style={{
          fontSize: 9.5,
          fontWeight: 700,
          letterSpacing: '0.05em',
          color: color,
        }}
      >
        {statusLabel}
      </div>
    </div>
  );
};
