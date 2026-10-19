import React from 'react';
import { createPortal } from 'react-dom';
import { Lock, Sparkles, X, KeyRound, ArrowRight } from 'lucide-react';
import { getShadowRootMount } from '../tools/screenshot/portalHelper';

interface LockedFeatureOverlayProps {
  toolName: string;
  onClose: () => void;
  onOpenSettings: () => void;
}

export const LockedFeatureOverlay: React.FC<LockedFeatureOverlayProps> = ({
  toolName,
  onClose,
  onOpenSettings,
}) => {
  return createPortal(
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        boxSizing: 'border-box',
        animation: 'auzaar-fade-in 0.18s ease-out',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 440,
          background: '#18181b',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 16,
          boxShadow: '0 25px 65px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          title="Close (Esc)"
          style={{
            position: 'absolute',
            top: 14,
            right: 14,
            width: 28,
            height: 28,
            borderRadius: 6,
            background: 'transparent',
            border: 'none',
            color: '#9ca3af',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = '#ffffff';
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = '#9ca3af';
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <X size={16} />
        </button>

        <div style={{ padding: '28px 24px 20px', textAlign: 'center' }}>
          {/* Lock Icon badge */}
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(249, 115, 22, 0.15))',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              color: '#ef4444',
            }}
          >
            <Lock size={24} />
          </div>

          <h3
            style={{
              fontSize: 17,
              fontWeight: 700,
              color: '#f4f4f5',
              margin: '0 0 8px',
              letterSpacing: '-0.01em',
            }}
          >
            Free Trial Expired
          </h3>

          <p
            style={{
              fontSize: 13,
              lineHeight: 1.5,
              color: '#a1a1aa',
              margin: '0 0 20px',
            }}
          >
            Your 7-day free trial has ended. To continue using{' '}
            <strong style={{ color: '#ffffff' }}>{toolName}</strong> and unlock the complete suite of
            developer tools, activate your Auzaar Pro license.
          </p>

          <div
            style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              borderRadius: 10,
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 20,
              textAlign: 'left',
            }}
          >
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#f4f4f5' }}>
                Have a license key?
              </div>
              <div style={{ fontSize: 11, color: '#71717a' }}>
                Activate directly in Settings
              </div>
            </div>
            <KeyRound size={16} style={{ color: '#a1a1aa' }} />
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              style={{
                width: '100%',
                height: 40,
                borderRadius: 9999,
                background: '#ffffff',
                border: 'none',
                color: '#18181b',
                fontSize: 13,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                cursor: 'pointer',
                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.4)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <Sparkles size={14} />
              <span>Activate License in Settings</span>
              <ArrowRight size={14} />
            </button>

            <button
              onClick={onClose}
              style={{
                width: '100%',
                height: 36,
                borderRadius: 9999,
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: '#9ca3af',
                fontSize: 12.5,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = '#9ca3af';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              Maybe Later
            </button>
          </div>
        </div>
      </div>
    </div>,
    getShadowRootMount()
  );
};
