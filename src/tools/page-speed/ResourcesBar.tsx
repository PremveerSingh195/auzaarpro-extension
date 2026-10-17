import React from 'react';
import { ResourceCategorySummary, ResourceCategory } from './types';
import { formatBytes } from './speedEngine';

interface ResourcesBarProps {
  totalCount: number;
  totalBytes: number;
  breakdown: Record<ResourceCategory, ResourceCategorySummary>;
}

export const ResourcesBar: React.FC<ResourcesBarProps> = ({
  totalCount,
  totalBytes,
  breakdown,
}) => {
  const categories: ResourceCategory[] = ['other', 'script', 'css', 'iframe', 'xhr', 'image'];

  // Left column: other, css, xhr
  // Right column: script, iframe, image
  const leftCol: ResourceCategory[] = ['other', 'css', 'xhr'];
  const rightCol: ResourceCategory[] = ['script', 'iframe', 'image'];

  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.02)',
        border: '1px solid rgba(255, 255, 255, 0.07)',
        borderRadius: 14,
        padding: '12px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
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
            <path d="M5 12.55a11 11 0 0 1 14.08 0" />
            <path d="M1.42 9a16 16 0 0 1 21.16 0" />
            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
            <line x1="12" y1="20" x2="12.01" y2="20" />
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
            RESOURCES
          </span>
        </div>

        {/* Total pill */}
        <div
          style={{
            fontSize: 11,
            color: '#94a3b8',
            background: 'rgba(255, 255, 255, 0.06)',
            padding: '2px 8px',
            borderRadius: 10,
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          {totalCount} • {formatBytes(totalBytes)}
        </div>
      </div>

      {/* Stacked Progress Bar */}
      <div
        style={{
          height: 8,
          borderRadius: 4,
          background: 'rgba(255, 255, 255, 0.08)',
          display: 'flex',
          overflow: 'hidden',
          width: '100%',
        }}
      >
        {categories.map((cat) => {
          const item = breakdown[cat];
          const pct = totalBytes > 0 ? (item.totalBytes / totalBytes) * 100 : 0;
          if (pct <= 0) return null;
          return (
            <div
              key={cat}
              title={`${item.label}: ${formatBytes(item.totalBytes)} (${item.count})`}
              style={{
                width: `${pct}%`,
                backgroundColor: item.color,
                height: '100%',
                transition: 'width 0.3s ease',
              }}
            />
          );
        })}
      </div>

      {/* 2-Column Legend */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '8px 16px',
        }}
      >
        {/* Left Column (Other, Css, Xhr) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {leftCol.map((cat) => {
            const item = breakdown[cat];
            return (
              <div
                key={cat}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 2,
                      backgroundColor: item.color,
                    }}
                  />
                  <span style={{ color: '#cbd5e1' }}>{item.label}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      color: '#ffffff',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 11,
                    }}
                  >
                    {formatBytes(item.totalBytes)}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: '#64748b',
                      background: 'rgba(255, 255, 255, 0.05)',
                      padding: '1px 5px',
                      borderRadius: 4,
                      minWidth: 16,
                      textAlign: 'center',
                    }}
                  >
                    {item.count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column (Script, Iframe, Image) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {rightCol.map((cat) => {
            const item = breakdown[cat];
            return (
              <div
                key={cat}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 2,
                      backgroundColor: item.color,
                    }}
                  />
                  <span style={{ color: '#cbd5e1' }}>{item.label}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span
                    style={{
                      color: '#ffffff',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 11,
                    }}
                  >
                    {formatBytes(item.totalBytes)}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      color: '#64748b',
                      background: 'rgba(255, 255, 255, 0.05)',
                      padding: '1px 5px',
                      borderRadius: 4,
                      minWidth: 16,
                      textAlign: 'center',
                    }}
                  >
                    {item.count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
