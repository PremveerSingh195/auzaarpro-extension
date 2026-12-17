import React, { useState } from 'react';
import { Heart, ExternalLink } from 'lucide-react';
import { SPONSOR_URL, openSponsorPage } from '../licensing/licenseEngine';

export type SponsorButtonVariant = 'compact-pill' | 'icon' | 'row' | 'cta' | 'sidebar-card';

export interface SponsorButtonProps {
  variant?: SponsorButtonVariant;
  isDark?: boolean;
  size?: number;
  iconSize?: number;
  itemHeight?: number;
  itemIconSize?: number;
  label?: string;
  title?: string;
  onAfterClick?: () => void;
}

const PINK_PRIMARY = '#ec4899';
const PINK_LIGHT = '#f472b6';
const PINK_DARK_TEXT = '#db2777';

/**
 * Shared GitHub Sponsors button used across the popup, sidebar dock,
 * tools catalog, and settings panel.
 */
export const SponsorButton: React.FC<SponsorButtonProps> = ({
  variant = 'compact-pill',
  isDark = true,
  size = 38,
  iconSize = 18,
  itemHeight = 32,
  itemIconSize = 15,
  label,
  title = 'Sponsor Auzaar Pro on GitHub',
  onAfterClick,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    e.stopPropagation();
    openSponsorPage(SPONSOR_URL);
    onAfterClick?.();
  };

  const pinkAccent = isDark ? PINK_LIGHT : PINK_DARK_TEXT;

  if (variant === 'icon') {
    return (
      <a
        href={SPONSOR_URL}
        target="_blank"
        rel="noopener noreferrer"
        title={title}
        aria-label={title}
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          width: size,
          height: size,
          borderRadius: 10,
          background: isHovered ? 'rgba(236, 72, 153, 0.16)' : 'transparent',
          border: isHovered ? '1px solid rgba(236, 72, 153, 0.35)' : '1px solid transparent',
          color: pinkAccent,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.15s ease',
          textDecoration: 'none',
          boxSizing: 'border-box',
          flexShrink: 0,
        }}
      >
        <Heart
          size={iconSize}
          strokeWidth={1.9}
          fill={isHovered ? pinkAccent : 'none'}
          color={pinkAccent}
        />
      </a>
    );
  }

  if (variant === 'row') {
    return (
      <a
        href={SPONSOR_URL}
        target="_blank"
        rel="noopener noreferrer"
        title={title}
        aria-label={title}
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          height: itemHeight,
          padding: '0 8px',
          borderRadius: 8,
          border: isHovered
            ? '1px solid rgba(236, 72, 153, 0.35)'
            : '1px solid rgba(236, 72, 153, 0.18)',
          background: isHovered ? 'rgba(236, 72, 153, 0.16)' : 'rgba(236, 72, 153, 0.08)',
          color: pinkAccent,
          cursor: 'pointer',
          textAlign: 'left',
          textDecoration: 'none',
          boxSizing: 'border-box',
          transition: 'background 0.12s ease, border-color 0.12s ease',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <Heart
            size={itemIconSize}
            strokeWidth={1.9}
            fill={isHovered ? pinkAccent : 'none'}
            color={pinkAccent}
            style={{ flexShrink: 0 }}
          />
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {label || 'Sponsor'}
          </span>
        </div>
        <ExternalLink size={11} style={{ opacity: isHovered ? 0.95 : 0.65, flexShrink: 0 }} />
      </a>
    );
  }

  if (variant === 'sidebar-card') {
    return (
      <a
        href={SPONSOR_URL}
        target="_blank"
        rel="noopener noreferrer"
        title={title}
        aria-label={title}
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          width: '100%',
          padding: '9px 10px',
          borderRadius: 10,
          border: isHovered
            ? '1px solid rgba(236, 72, 153, 0.45)'
            : '1px solid rgba(236, 72, 153, 0.24)',
          background: isHovered
            ? 'rgba(236, 72, 153, 0.16)'
            : 'rgba(236, 72, 153, 0.08)',
          color: pinkAccent,
          cursor: 'pointer',
          textDecoration: 'none',
          boxSizing: 'border-box',
          transition: 'all 0.15s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <Heart
            size={15}
            strokeWidth={2}
            fill={pinkAccent}
            color={pinkAccent}
            style={{ flexShrink: 0 }}
          />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.2 }}>
              {label || 'Sponsor'}
            </div>
            <div
              style={{
                fontSize: 10.5,
                opacity: 0.78,
                marginTop: 2,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              GitHub Sponsors
            </div>
          </div>
        </div>
        <ExternalLink size={12} style={{ opacity: 0.75, flexShrink: 0 }} />
      </a>
    );
  }

  if (variant === 'cta') {
    return (
      <a
        href={SPONSOR_URL}
        target="_blank"
        rel="noopener noreferrer"
        title={title}
        aria-label={title}
        onClick={handleClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          height: 36,
          padding: '0 16px',
          borderRadius: 9,
          border: '1px solid rgba(244, 114, 182, 0.35)',
          background: isHovered
            ? 'linear-gradient(135deg, #f43f5e 0%, #db2777 100%)'
            : `linear-gradient(135deg, ${PINK_PRIMARY} 0%, #db2777 100%)`,
          color: '#ffffff',
          fontSize: 12.5,
          fontWeight: 600,
          cursor: 'pointer',
          textDecoration: 'none',
          boxSizing: 'border-box',
          boxShadow: isHovered
            ? '0 6px 18px rgba(236, 72, 153, 0.4)'
            : '0 3px 12px rgba(236, 72, 153, 0.25)',
          transform: isHovered ? 'translateY(-1px)' : 'translateY(0)',
          transition: 'all 0.15s ease',
          flexShrink: 0,
        }}
      >
        <Heart size={14} fill="#ffffff" color="#ffffff" />
        <span>{label || 'Sponsor on GitHub'}</span>
        <ExternalLink size={12} style={{ opacity: 0.9 }} />
      </a>
    );
  }

  // Default: 'compact-pill'
  return (
    <a
      href={SPONSOR_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={title}
      aria-label={title}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        height: 26,
        padding: '0 10px',
        borderRadius: 9999,
        border: isHovered
          ? '1px solid rgba(236, 72, 153, 0.5)'
          : '1px solid rgba(236, 72, 153, 0.3)',
        background: isHovered ? 'rgba(236, 72, 153, 0.24)' : 'rgba(236, 72, 153, 0.14)',
        color: pinkAccent,
        fontSize: 11,
        fontWeight: 600,
        cursor: 'pointer',
        textDecoration: 'none',
        boxSizing: 'border-box',
        transition: 'all 0.15s ease',
        whiteSpace: 'nowrap',
        flexShrink: 0,
      }}
    >
      <Heart size={11} fill={pinkAccent} color={pinkAccent} />
      <span>{label || 'Sponsor'}</span>
    </a>
  );
};
