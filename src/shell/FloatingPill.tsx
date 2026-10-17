import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';

interface FloatingPillProps {
  onOpen: () => void;
  position?: 'right' | 'left';
}

export const FloatingPill: React.FC<FloatingPillProps> = ({ onOpen, position = 'right' }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onClick={onOpen}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title="Open Auzaar Pro (⌘+Shift+A)"
      style={{
        position: 'fixed',
        top: '42%',
        right: position === 'right' ? 0 : 'auto',
        left: position === 'left' ? 0 : 'auto',
        zIndex: 2147483640,
        cursor: 'pointer',
        transform: isHovered
          ? position === 'right' ? 'translateX(-4px)' : 'translateX(4px)'
          : 'translateX(0)',
        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '8px 12px',
        borderTopLeftRadius: position === 'right' ? 12 : 0,
        borderBottomLeftRadius: position === 'right' ? 12 : 0,
        borderTopRightRadius: position === 'left' ? 12 : 0,
        borderBottomRightRadius: position === 'left' ? 12 : 0,
        background: 'linear-gradient(135deg, #0f111a 0%, #1e1b4b 100%)',
        border: '1px solid rgba(99, 102, 241, 0.4)',
        borderRight: position === 'right' ? 'none' : '1px solid rgba(99, 102, 241, 0.4)',
        borderLeft: position === 'left' ? 'none' : '1px solid rgba(99, 102, 241, 0.4)',
        boxShadow: isHovered
          ? '0 8px 24px rgba(99, 102, 241, 0.4), 0 0 12px rgba(99, 102, 241, 0.2)'
          : '0 4px 16px rgba(0, 0, 0, 0.4)',
        userSelect: 'none',
        fontFamily: "'Inter', -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          width: 22,
          height: 22,
          borderRadius: 6,
          background: 'rgba(99, 102, 241, 0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <img
          src={chrome.runtime.getURL('icons/icon32.png')}
          alt="Auzaar Pro"
          style={{ width: 18, height: 18, borderRadius: 4, objectFit: 'contain' }}
        />
      </div>

      <span
        style={{
          color: '#f8fafc',
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: '-0.01em',
          maxWidth: isHovered ? 110 : 0,
          opacity: isHovered ? 1 : 0,
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          transition: 'all 0.2s ease',
        }}
      >
        Auzaar Pro
      </span>
    </div>
  );
};
