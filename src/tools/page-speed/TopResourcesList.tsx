import React, { useState, useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { ResourceItem, ResourceSortMode } from './types';
import { CATEGORY_COLORS, formatBytes } from './speedEngine';

interface TopResourcesListProps {
  resources: ResourceItem[];
}

export const TopResourcesList: React.FC<TopResourcesListProps> = ({ resources }) => {
  const [sortMode, setSortMode] = useState<ResourceSortMode>('earliest');

  const sortedResources = useMemo(() => {
    const list = [...resources];
    if (sortMode === 'largest') {
      list.sort((a, b) => b.sizeBytes - a.sizeBytes);
    } else if (sortMode === 'slowest') {
      list.sort((a, b) => b.durationMs - a.durationMs);
    } else {
      // earliest
      list.sort((a, b) => a.startTimeMs - b.startTimeMs);
    }
    return list.slice(0, 15);
  }, [resources, sortMode]);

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
      {/* Header and Filter Pills */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 700,
            color: '#94a3b8',
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
          }}
        >
          TOP RESOURCES
        </span>

        {/* Sort Filter Pills */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: 'rgba(0, 0, 0, 0.35)',
            padding: 2,
            borderRadius: 7,
            border: '1px solid rgba(255, 255, 255, 0.07)',
          }}
        >
          {(['largest', 'slowest', 'earliest'] as ResourceSortMode[]).map((mode) => {
            const isActive = sortMode === mode;
            const label = mode === 'largest' ? 'Largest' : mode === 'slowest' ? 'Slowest' : 'Earliest';
            return (
              <button
                key={mode}
                onClick={() => setSortMode(mode)}
                style={{
                  padding: '2px 8px',
                  fontSize: 11,
                  fontWeight: isActive ? 600 : 400,
                  color: isActive ? '#ffffff' : '#94a3b8',
                  background: isActive ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                  border: 'none',
                  borderRadius: 5,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Resource Items */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 7,
          maxHeight: 260,
          overflowY: 'auto',
          paddingRight: 2,
        }}
      >
        {sortedResources.map((item) => {
          const catColor = CATEGORY_COLORS[item.category] || '#94a3b8';
          return (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '3px 4px',
                borderRadius: 6,
                fontSize: 11.5,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                transition: 'background 0.15s ease',
              }}
              className="top-res-row"
            >
              {/* Left: Type dot & file name */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  overflow: 'hidden',
                  marginRight: 10,
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 2,
                    backgroundColor: catColor,
                    flexShrink: 0,
                  }}
                />
                <span
                  title={item.name}
                  style={{
                    color: '#e2e8f0',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {item.displayName}
                </span>
              </div>

              {/* Right: Size, ms & open link */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  flexShrink: 0,
                }}
              >
                <span style={{ color: '#cbd5e1' }}>{formatBytes(item.sizeBytes)}</span>
                <span style={{ color: '#64748b' }}>{item.durationMs}ms</span>
                <a
                  href={item.name}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open resource"
                  style={{
                    color: '#64748b',
                    display: 'flex',
                    alignItems: 'center',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#38bdf8')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                >
                  <ExternalLink size={11} />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
