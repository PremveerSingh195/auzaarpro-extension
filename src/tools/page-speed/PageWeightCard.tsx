import React from 'react';
import { PageWeightStats } from './types';

interface PageWeightCardProps {
  stats: PageWeightStats;
}

export const PageWeightCard: React.FC<PageWeightCardProps> = ({ stats }) => {
  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid rgba(255, 255, 255, 0.07)',
        borderRadius: 14,
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            color: '#94a3b8',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          PAGE WEIGHT
        </span>
      </div>

      {/* 2-Column Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px 20px',
          fontSize: 12,
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        {/* Left Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#94a3b8' }}>DOM nodes</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>
              {stats.domNodes.toLocaleString()}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#94a3b8' }}>stylesheets</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>{stats.stylesheets}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#94a3b8' }}>&lt;iframe&gt;</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>{stats.iframes}</span>
          </div>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#94a3b8' }}>&lt;script&gt;</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>{stats.scripts}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#94a3b8' }}>&lt;img&gt;</span>
            <span style={{ color: '#ffffff', fontWeight: 600 }}>{stats.images}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#94a3b8' }}>JS heap</span>
            <span
              style={{
                color: '#ffffff',
                fontWeight: 600,
                fontSize: 10.5,
                textAlign: 'right',
                whiteSpace: 'nowrap',
              }}
            >
              {stats.jsHeapUsedMb && stats.jsHeapTotalMb
                ? `${stats.jsHeapUsedMb} MB / ${stats.jsHeapTotalMb} MB`
                : 'Active'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
