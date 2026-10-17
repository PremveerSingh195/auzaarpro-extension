import React, { useState } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  ExternalLink,
  Eye,
  Maximize2,
} from 'lucide-react';
import { ExtractedImage } from './types';
import { copyImageUrl, downloadSingleImage, highlightElementOnPage } from './extractEngine';

interface ImagePreviewModalProps {
  image: ExtractedImage;
  onClose: () => void;
}

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({ image, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [imgSrc, setImgSrc] = useState(image.dataUrl || image.src);
  const [hasError, setHasError] = useState(false);

  const handleImageError = () => {
    if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage && !imgSrc.startsWith('data:')) {
      chrome.runtime.sendMessage({ type: 'FETCH_IMAGE_DATA', url: image.src }, (res) => {
        if (res?.dataUrl) {
          setImgSrc(res.dataUrl);
          setHasError(false);
        } else {
          setHasError(true);
        }
      });
    } else {
      setHasError(true);
    }
  };

  const handleCopy = async () => {
    const ok = await copyImageUrl(image.src);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(0, 0, 0, 0.75)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: '#f8fafc',
        animation: 'auzaar-fade-in 0.15s ease',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          background: '#16171d',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 16,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.06)',
          width: '100%',
          maxWidth: 640,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                padding: '2px 8px',
                borderRadius: 4,
                background:
                  image.type === 'favicon'
                    ? 'rgba(245, 158, 11, 0.2)'
                    : image.type === 'svg'
                    ? 'rgba(168, 85, 247, 0.2)'
                    : 'rgba(34, 197, 94, 0.2)',
                color:
                  image.type === 'favicon'
                    ? '#fbbf24'
                    : image.type === 'svg'
                    ? '#c084fc'
                    : '#4ade80',
                border: '1px solid currentColor',
              }}
            >
              {image.type}
            </span>
            <span
              style={{
                fontWeight: 600,
                fontSize: 13.5,
                color: '#ffffff',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={image.filename}
            >
              {image.filename}
            </span>
          </div>

          <button
            onClick={onClose}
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
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <X size={18} />
          </button>
        </div>

        {/* Image Preview Canvas */}
        <div
          style={{
            flex: 1,
            minHeight: 280,
            maxHeight: 440,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background:
              'repeating-conic-gradient(#1a1b22 0% 25%, #121318 0% 50%) 50% / 20px 20px',
            padding: 24,
            overflow: 'auto',
          }}
        >
          {hasError ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                color: '#64748b',
              }}
            >
              <Eye size={36} strokeWidth={1.5} />
              <span style={{ fontSize: 13, color: '#94a3b8' }}>
                Image preview unavailable (CORS or direct hotlink blocked)
              </span>
            </div>
          ) : (
            <img
              src={imgSrc}
              alt={image.alt}
              referrerPolicy="no-referrer"
              onError={handleImageError}
              style={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                borderRadius: 6,
                boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)',
              }}
            />
          )}
        </div>

        {/* Metadata Details */}
        <div
          style={{
            padding: '14px 18px',
            background: '#121318',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12, color: '#94a3b8' }}>
            <div style={{ display: 'flex', gap: 16 }}>
              <span>
                Dimensions: <strong style={{ color: '#ffffff' }}>{image.width && image.height ? `${image.width} × ${image.height} px` : 'Vector / Auto'}</strong>
              </span>
              <span>
                Format: <strong style={{ color: '#ffffff', textTransform: 'uppercase' }}>{image.format}</strong>
              </span>
            </div>

            {image.element && (
              <button
                onClick={() => {
                  highlightElementOnPage(image.element);
                  onClose();
                }}
                style={{
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#cbd5e1',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 11.5,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <Eye size={13} />
                <span>Scroll to on page</span>
              </button>
            )}
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', paddingTop: 4 }}>
            <button
              onClick={handleCopy}
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: copied ? '#4ade80' : '#ffffff',
                borderRadius: 8,
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied URL!' : 'Copy URL'}</span>
            </button>

            <a
              href={image.src}
              target="_blank"
              rel="noreferrer"
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#ffffff',
                borderRadius: 8,
                padding: '7px 14px',
                fontSize: 12,
                fontWeight: 500,
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <ExternalLink size={14} />
              <span>Open tab</span>
            </a>

            <button
              onClick={() => downloadSingleImage(image)}
              style={{
                background: '#2563eb',
                border: 'none',
                color: '#ffffff',
                borderRadius: 8,
                padding: '7px 16px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.4)',
              }}
            >
              <Download size={14} />
              <span>Download</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
