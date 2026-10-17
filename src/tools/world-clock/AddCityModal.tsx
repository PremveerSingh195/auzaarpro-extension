import React, { useState, useMemo } from 'react';
import { Search, X, Check, Globe } from 'lucide-react';
import { WorldCity, searchWorldCities, getCityTimeDetails, getLocalTimezone } from './types';

interface AddCityModalProps {
  existingCityIds: Set<string>;
  onAddCity: (city: WorldCity) => void;
  onClose: () => void;
}

export const AddCityModal: React.FC<AddCityModalProps> = ({
  existingCityIds,
  onAddCity,
  onClose,
}) => {
  const [query, setSearchQuery] = useState('');
  const localTz = useMemo(() => getLocalTimezone(), []);
  const now = useMemo(() => new Date(), []);

  const filteredCities = useMemo(() => {
    return searchWorldCities(query);
  }, [query]);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(0, 0, 0, 0.72)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 380,
          background: '#16171d',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 16,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.8)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'auzaar-scale-in 0.14s ease',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe size={16} color="#3b82f6" />
            <span style={{ fontSize: 14, fontWeight: 700, color: '#ffffff' }}>
              Add World City
            </span>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 4,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <X size={16} />
          </button>
        </div>

        {/* Search Bar */}
        <div style={{ padding: '12px 16px', borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: '#111216',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 8,
              padding: '8px 10px',
            }}
          >
            <Search size={14} color="#64748b" style={{ flexShrink: 0 }} />
            <input
              type="text"
              autoFocus
              placeholder="Search city, country or timezone..."
              value={query}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                background: 'transparent',
                border: 'none',
                outline: 'none',
                color: '#ffffff',
                fontSize: 12.5,
                width: '100%',
                fontFamily: 'inherit',
              }}
            />
          </div>
        </div>

        {/* City List */}
        <div
          style={{
            maxHeight: 320,
            overflowY: 'auto',
            padding: '8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {filteredCities.map((city) => {
            const isAdded = existingCityIds.has(city.id);
            const { timeStr, gmtStr } = getCityTimeDetails(city.timezone, localTz, now);

            return (
              <div
                key={city.id}
                onClick={() => {
                  if (!isAdded) {
                    onAddCity(city);
                    onClose();
                  }
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: isAdded ? 'default' : 'pointer',
                  background: 'transparent',
                  opacity: isAdded ? 0.5 : 1,
                  transition: 'background 0.12s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isAdded) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                }}
                onMouseLeave={(e) => {
                  if (!isAdded) e.currentTarget.style.background = 'transparent';
                }}
              >
                {/* Left: Flag & Name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 20 }}>{city.flag}</span>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: '#ffffff' }}>
                      {city.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      {city.country} · {gmtStr}
                    </div>
                  </div>
                </div>

                {/* Right: Time / Added Status */}
                <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span
                    style={{
                      fontFamily: "'SF Mono', Consolas, monospace",
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#cbd5e1',
                    }}
                  >
                    {timeStr}
                  </span>

                  {isAdded ? (
                    <span
                      style={{
                        fontSize: 11,
                        color: '#4ade80',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                        fontWeight: 600,
                      }}
                    >
                      <Check size={12} strokeWidth={2.5} /> Added
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}

          {filteredCities.length === 0 && (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: '#64748b', fontSize: 12.5 }}>
              No cities match "{query}"
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
