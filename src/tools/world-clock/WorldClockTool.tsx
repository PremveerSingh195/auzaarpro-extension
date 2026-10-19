import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Wand2, Pin, X, Plus, RotateCcw } from 'lucide-react';
import {
  WorldCity,
  DEFAULT_CITIES,
  getLocalTimezone,
  getLocalGmtString,
} from './types';
import { CityCard } from './CityCard';
import { AddCityModal } from './AddCityModal';

interface WorldClockToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

const STORAGE_KEY = 'auzaar_world_clock_cities';
const FORMAT_24H_KEY = 'auzaar_world_clock_24h';

export const WorldClockTool: React.FC<WorldClockToolProps> = ({
  onClose,
  onSwitchTool,
  isPinned = false,
  onTogglePin,
}) => {
  const [cities, setCities] = useState<WorldCity[]>(DEFAULT_CITIES);
  const [use24Hour, setUse24Hour] = useState<boolean>(true);
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const localTz = useMemo(() => getLocalTimezone(), []);
  const localGmt = useMemo(() => getLocalGmtString(localTz, currentDate), [localTz, currentDate]);

  // Live timer interval (every 1 second)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Load saved cities & 24h preference from chrome.storage.local
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.get([STORAGE_KEY, FORMAT_24H_KEY], (res) => {
        if (res?.[STORAGE_KEY] && Array.isArray(res[STORAGE_KEY]) && res[STORAGE_KEY].length > 0) {
          setCities(res[STORAGE_KEY]);
        }
        if (typeof res?.[FORMAT_24H_KEY] === 'boolean') {
          setUse24Hour(res[FORMAT_24H_KEY]);
        }
      });
    }
  }, []);

  // Save cities helper
  const saveCities = (newCities: WorldCity[]) => {
    setCities(newCities);
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.set({ [STORAGE_KEY]: newCities }).catch(() => {});
    }
  };

  const handleAddCity = (city: WorldCity) => {
    if (cities.some((c) => c.id === city.id)) {
      setFeedbackMsg(`"${city.name}" is already added`);
      setTimeout(() => setFeedbackMsg(null), 2500);
      return;
    }
    const updated = [...cities, city];
    saveCities(updated);
    setFeedbackMsg(`Added ${city.name}`);
    setTimeout(() => setFeedbackMsg(null), 2000);
  };

  const handleDeleteCity = (id: string) => {
    const updated = cities.filter((c) => c.id !== id);
    saveCities(updated);
  };

  const handleMoveUp = (index: number) => {
    if (index <= 0) return;
    const updated = [...cities];
    const temp = updated[index];
    updated[index] = updated[index - 1];
    updated[index - 1] = temp;
    saveCities(updated);
  };

  const handleMoveDown = (index: number) => {
    if (index >= cities.length - 1) return;
    const updated = [...cities];
    const temp = updated[index];
    updated[index] = updated[index + 1];
    updated[index + 1] = temp;
    saveCities(updated);
  };

  const handleRenameCity = (id: string, newName: string) => {
    const updated = cities.map((c) => (c.id === id ? { ...c, customName: newName } : c));
    saveCities(updated);
  };

  const handleResetToDefault = () => {
    saveCities(DEFAULT_CITIES);
    setFeedbackMsg('Reset to default cities');
    setTimeout(() => setFeedbackMsg(null), 2000);
  };

  // Keyboard shortcut for Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isAddModalOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAddModalOpen, onClose]);

  const existingCityIds = useMemo(() => new Set(cities.map((c) => c.id)), [cities]);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        background: '#121318',
        color: '#e2e8f0',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        userSelect: 'none',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* ================= 1. HEADER ================= */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          height: 48,
          padding: '0 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          flexShrink: 0,
          background: '#14151b',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        {/* Left: Icon + Title + Status dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: '#1c1d25',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <Clock size={16} strokeWidth={2.2} />
          </div>

          <span style={{ fontWeight: 700, fontSize: 14, color: '#ffffff', letterSpacing: '-0.01em' }}>
            World Clock
          </span>

          {/* Glowing Green Status Dot */}
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 8px #22c55e',
              display: 'inline-block',
            }}
          />
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Reset / Wand button */}
          <button
            onClick={handleResetToDefault}
            title={feedbackMsg || 'Reset default cities (double-click card also resets)'}
            style={{
              background: feedbackMsg ? 'rgba(34, 197, 94, 0.2)' : 'transparent',
              border: feedbackMsg ? '1px solid rgba(34, 197, 94, 0.4)' : 'none',
              color: feedbackMsg ? '#4ade80' : '#94a3b8',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (!feedbackMsg) e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              if (!feedbackMsg) e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <Wand2 size={16} strokeWidth={1.8} />
          </button>

          {/* Pin */}
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin panel' : 'Pin panel open'}
              style={{
                background: isPinned ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                border: 'none',
                color: isPinned ? '#60a5fa' : '#94a3b8',
                cursor: 'pointer',
                padding: 6,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                if (!isPinned) e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                if (!isPinned) e.currentTarget.style.color = '#94a3b8';
              }}
            >
              <Pin size={16} strokeWidth={1.8} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
            </button>
          )}

          {/* Close */}
          <button
            onClick={onClose}
            title="Close (Esc)"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* ================= 2. MAIN SCROLLABLE CONTENT ================= */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Drag pill tip */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div
            style={{
              alignSelf: 'flex-start',
              background: '#0a0b0e',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: 6,
              padding: '2px 8px',
              fontSize: 10.5,
              fontWeight: 500,
              color: '#94a3b8',
              letterSpacing: '-0.01em',
            }}
          >
            Drag to move · double-click to reset
          </div>

          {/* Multi-Timezone Clock Banner Card */}
          <div
            onDoubleClick={handleResetToDefault}
            title="Double-click to reset to default cities"
            style={{
              background: '#16171e',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 14,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
              cursor: 'default',
            }}
          >
            {/* Left: Clock Icon Badge + Labels */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: '#1f212a',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#cbd5e1',
                  flexShrink: 0,
                }}
              >
                <Clock size={18} strokeWidth={1.8} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: '#ffffff',
                    letterSpacing: '-0.01em',
                    lineHeight: 1.25,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  Multi-Timezone Clock
                </span>
                <span
                  style={{
                    fontSize: 11,
                    color: '#94a3b8',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  Local: {localTz} · {localGmt}
                </span>
              </div>
            </div>

            {/* Right: + Add city Button */}
            <button
              onClick={() => setIsAddModalOpen(true)}
              style={{
                background: '#2563eb',
                border: 'none',
                borderRadius: 8,
                padding: '7px 12px',
                color: '#ffffff',
                fontSize: 12.5,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'background 0.12s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = '#1d4ed8')}
              onMouseLeave={(e) => (e.currentTarget.style.background = '#2563eb')}
            >
              <Plus size={14} strokeWidth={2.4} />
              <span>Add city</span>
            </button>
          </div>
        </div>

        {/* Feedback message banner if any */}
        {feedbackMsg && (
          <div
            style={{
              padding: '6px 12px',
              borderRadius: 8,
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid rgba(34, 197, 94, 0.3)',
              color: '#4ade80',
              fontSize: 11.5,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              animation: 'auzaar-fade-in 0.15s ease',
            }}
          >
            {feedbackMsg}
          </div>
        )}

        {/* ================= 3. CITY CARDS LIST ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {cities.map((city, index) => (
            <CityCard
              key={city.id}
              city={city}
              localTz={localTz}
              currentDate={currentDate}
              use24Hour={use24Hour}
              canMoveUp={index > 0}
              canMoveDown={index < cities.length - 1}
              onMoveUp={() => handleMoveUp(index)}
              onMoveDown={() => handleMoveDown(index)}
              onDelete={() => handleDeleteCity(city.id)}
              onRename={(newName) => handleRenameCity(city.id, newName)}
            />
          ))}

          {cities.length === 0 && (
            <div
              style={{
                padding: '36px 16px',
                textAlign: 'center',
                color: '#64748b',
                background: '#16171e',
                borderRadius: 14,
                border: '1px dashed rgba(255, 255, 255, 0.1)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Clock size={28} color="#475569" />
              <div style={{ fontSize: 13, fontWeight: 500 }}>No cities added yet</div>
              <button
                onClick={handleResetToDefault}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#cbd5e1',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: 12,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <RotateCcw size={12} />
                <span>Restore default cities</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ================= 4. FOOTER BAR ================= */}
      <div
        style={{
          height: 36,
          background: '#0e0f12',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
          fontSize: 11,
          color: '#64748b',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <kbd
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 4,
                padding: '1px 5px',
                color: '#cbd5e1',
                fontSize: 10,
                fontFamily: 'inherit',
              }}
            >
              Esc
            </kbd>
            <span>close</span>
          </div>

          <div
            onClick={onSwitchTool}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              cursor: onSwitchTool ? 'pointer' : 'default',
            }}
          >
            <kbd
              style={{
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: 4,
                padding: '1px 5px',
                color: '#cbd5e1',
                fontSize: 10,
                fontFamily: 'inherit',
              }}
            >
              ⌘K
            </kbd>
            <span>switch tool</span>
          </div>
        </div>

        {/* 24H format toggle switch */}
        <button
          onClick={() => {
            const next = !use24Hour;
            setUse24Hour(next);
            if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
              chrome.storage.local.set({ [FORMAT_24H_KEY]: next }).catch(() => {});
            }
          }}
          title="Toggle 24-hour / 12-hour display format"
          style={{
            background: 'transparent',
            border: 'none',
            color: '#64748b',
            cursor: 'pointer',
            fontSize: 10.5,
            fontWeight: 600,
            padding: '2px 6px',
            borderRadius: 4,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#cbd5e1')}
          onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
        >
          {use24Hour ? '24h' : '12h'}
        </button>
      </div>

      {/* ================= 5. ADD CITY MODAL ================= */}
      {isAddModalOpen && (
        <AddCityModal
          existingCityIds={existingCityIds}
          onAddCity={handleAddCity}
          onClose={() => setIsAddModalOpen(false)}
        />
      )}
    </div>
  );
};
