import React, { useState } from 'react';
import { Pencil, ChevronUp, ChevronDown, X, Check } from 'lucide-react';
import { WorldCity, getCityTimeDetails } from './types';

interface CityCardProps {
  city: WorldCity;
  localTz: string;
  currentDate: Date;
  use24Hour: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onRename: (newName: string) => void;
}

export const CityCard: React.FC<CityCardProps> = ({
  city,
  localTz,
  currentDate,
  use24Hour,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onDelete,
  onRename,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(city.customName || city.name);
  const [isHovered, setIsHovered] = useState(false);

  const { timeStr, dateStr, gmtStr, relativeStr } = getCityTimeDetails(
    city.timezone,
    localTz,
    currentDate,
    use24Hour
  );

  const handleSaveRename = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = editName.trim();
    if (trimmed) {
      onRename(trimmed);
    }
    setIsEditing(false);
  };

  const displayName = city.customName || city.name;

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        background: '#16171d',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: 14,
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        boxSizing: 'border-box',
        transition: 'border-color 0.15s ease, transform 0.15s ease',
        transform: isHovered ? 'translateY(-1px)' : 'none',
        boxShadow: isHovered
          ? '0 6px 20px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.1)'
          : '0 2px 8px rgba(0, 0, 0, 0.2)',
      }}
    >
      {/* Left: Country Flag Badge & City Info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1 }}>
        {/* Country Flag Badge */}
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 22,
            flexShrink: 0,
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.2)',
          }}
        >
          {city.flag}
        </div>

        {/* City Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
          {/* City Name with Inline Edit */}
          {isEditing ? (
            <form onSubmit={handleSaveRename} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input
                type="text"
                value={editName}
                autoFocus
                onChange={(e) => setEditName(e.target.value)}
                onBlur={() => handleSaveRename()}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setEditName(displayName);
                    setIsEditing(false);
                  }
                }}
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid #3b82f6',
                  borderRadius: 4,
                  color: '#ffffff',
                  fontSize: 14,
                  fontWeight: 700,
                  padding: '2px 6px',
                  outline: 'none',
                  width: 130,
                  fontFamily: 'inherit',
                }}
              />
              <button
                type="submit"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#4ade80',
                  cursor: 'pointer',
                  padding: 2,
                }}
              >
                <Check size={14} />
              </button>
            </form>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: '#ffffff',
                  letterSpacing: '-0.01em',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 150,
                }}
                title={displayName}
              >
                {displayName}
              </span>

              {/* Edit Rename Button */}
              <button
                onClick={() => {
                  setEditName(displayName);
                  setIsEditing(true);
                }}
                title="Edit city label"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: 2,
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: isHovered ? 1 : 0.6,
                  transition: 'opacity 0.12s ease, color 0.12s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
              >
                <Pencil size={11} strokeWidth={2} />
              </button>
            </div>
          )}

          {/* Timezone & GMT Offset */}
          <div style={{ fontSize: 11.5, color: '#94a3b8', whiteSpace: 'nowrap' }}>
            {city.timezone} · {gmtStr}
          </div>

          {/* Relative to local time */}
          <div style={{ fontSize: 11.5, color: '#64748b', whiteSpace: 'nowrap' }}>
            {relativeStr}
          </div>
        </div>
      </div>

      {/* Right: Digital Time, Date & Reorder/Delete Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        {/* Digital Time & Date */}
        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span
            style={{
              fontFamily: "'SF Mono', 'JetBrains Mono', Consolas, monospace",
              fontSize: 22,
              fontWeight: 700,
              color: '#ffffff',
              letterSpacing: '-0.02em',
              lineHeight: 1.1,
            }}
          >
            {timeStr}
          </span>
          <span style={{ fontSize: 11, color: '#94a3b8' }}>
            {dateStr}
          </span>
        </div>

        {/* Vertical Action Column: Up, Down, Delete */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
            opacity: isHovered ? 1 : 0.6,
            transition: 'opacity 0.15s ease',
          }}
        >
          {/* Move Up */}
          <button
            onClick={onMoveUp}
            disabled={!canMoveUp}
            title="Move up"
            style={{
              background: 'transparent',
              border: 'none',
              color: canMoveUp ? '#94a3b8' : '#334155',
              cursor: canMoveUp ? 'pointer' : 'default',
              padding: 1,
              borderRadius: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (canMoveUp) e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              if (canMoveUp) e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <ChevronUp size={12} strokeWidth={2.5} />
          </button>

          {/* Move Down */}
          <button
            onClick={onMoveDown}
            disabled={!canMoveDown}
            title="Move down"
            style={{
              background: 'transparent',
              border: 'none',
              color: canMoveDown ? '#94a3b8' : '#334155',
              cursor: canMoveDown ? 'pointer' : 'default',
              padding: 1,
              borderRadius: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (canMoveDown) e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              if (canMoveDown) e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <ChevronDown size={12} strokeWidth={2.5} />
          </button>

          {/* Delete City */}
          <button
            onClick={onDelete}
            title="Remove city"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 1,
              borderRadius: 3,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.12s ease',
              marginTop: 1,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <X size={12} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
