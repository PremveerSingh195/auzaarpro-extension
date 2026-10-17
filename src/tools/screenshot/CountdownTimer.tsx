import React, { useState, useEffect } from 'react';

interface CountdownTimerProps {
  seconds: number;
  onComplete: () => void;
  onCancel: () => void;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  seconds,
  onComplete,
  onCancel,
}) => {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (remaining <= 0) {
      onComplete();
      return;
    }

    const timer = setTimeout(() => {
      setRemaining((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [remaining, onComplete]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483646,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0, 0, 0, 0.25)',
        backdropFilter: 'blur(2px)',
        userSelect: 'none',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <div
          style={{
            width: 90,
            height: 90,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '44px',
            fontWeight: 800,
            color: '#ffffff',
            boxShadow: '0 0 40px rgba(99, 102, 241, 0.6), inset 0 2px 4px rgba(255,255,255,0.3)',
            animation: 'auzaar-pulse 1s infinite alternate',
          }}
        >
          {remaining}
        </div>
        <div
          style={{
            background: 'rgba(15, 17, 26, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.15)',
            padding: '6px 14px',
            borderRadius: '20px',
            color: '#f8fafc',
            fontSize: '13px',
            fontWeight: 500,
          }}
        >
          Capturing in {remaining}s ·{' '}
          <button
            onClick={onCancel}
            style={{
              background: 'none',
              border: 'none',
              color: '#f43f5e',
              cursor: 'pointer',
              fontWeight: 600,
              padding: 0,
              textDecoration: 'underline',
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
