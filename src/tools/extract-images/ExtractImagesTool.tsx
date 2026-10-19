import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Image as ImageIcon,
  Search,
  Pin,
  X,
  Sparkles,
  Download,
  Copy,
  Check,
  ExternalLink,
  RotateCcw,
  CheckSquare,
  Square,
  Layers,
  Eye,
  Loader2,
} from 'lucide-react';
import { ExtractedImage, ImageType, SizeFilter } from './types';
import {
  extractImagesFromPage,
  observePageImages,
  downloadSingleImage,
  downloadImagesAsZip,
  copyImageUrl,
  highlightElementOnPage,
} from './extractEngine';
import { ImagePreviewModal } from './ImagePreviewModal';

interface ImageCardItemProps {
  image: ExtractedImage;
  isSelected: boolean;
  isCopied: boolean;
  onToggleSelect: () => void;
  onPreview: () => void;
  onCopy: (e: React.MouseEvent) => void;
}

const ImageCardItem: React.FC<ImageCardItemProps> = ({
  image,
  isSelected,
  isCopied,
  onToggleSelect,
  onPreview,
  onCopy,
}) => {
  const [imgSrc, setImgSrc] = useState<string>(image.dataUrl || image.src);
  const [hasError, setHasError] = useState<boolean>(false);
  const attemptedBypassRef = useRef<boolean>(false);

  useEffect(() => {
    setImgSrc(image.dataUrl || image.src);
    setHasError(false);
    attemptedBypassRef.current = false;
  }, [image.src, image.dataUrl]);

  const handleImageError = () => {
    if (!attemptedBypassRef.current && typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage && !imgSrc.startsWith('data:')) {
      attemptedBypassRef.current = true;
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

  return (
    <div
      onClick={onToggleSelect}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onPreview();
      }}
      onMouseEnter={() => {
        if (image.element) highlightElementOnPage(image.element);
      }}
      style={{
        background: '#181920',
        border: isSelected
          ? '1.5px solid #3b82f6'
          : '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: 10,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: 156,
        minHeight: 156,
        maxHeight: 156,
        flexShrink: 0,
        cursor: 'pointer',
        transition: 'border-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease',
        position: 'relative',
        boxShadow: isSelected
          ? '0 4px 18px rgba(59, 130, 246, 0.25)'
          : '0 2px 8px rgba(0, 0, 0, 0.2)',
        boxSizing: 'border-box',
      }}
    >
      {/* Top Image Preview Container */}
      <div
        style={{
          position: 'relative',
          height: 122,
          minHeight: 122,
          maxHeight: 122,
          flexShrink: 0,
          width: '100%',
          background:
            'repeating-conic-gradient(#1e2029 0% 25%, #14151c 0% 50%) 50% / 14px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          padding: 6,
          boxSizing: 'border-box',
        }}
      >
        {/* Top-Left: Type Badge (IMAGE / FAVICON / SVG / BG) */}
        <div
          style={{
            position: 'absolute',
            top: 6,
            left: 6,
            zIndex: 2,
            fontSize: 9.5,
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            padding: '2px 6px',
            borderRadius: 4,
            background:
              image.type === 'favicon'
                ? 'rgba(245, 158, 11, 0.25)'
                : image.type === 'svg'
                ? 'rgba(168, 85, 247, 0.25)'
                : image.type === 'background'
                ? 'rgba(59, 130, 246, 0.25)'
                : 'rgba(34, 197, 94, 0.25)',
            color:
              image.type === 'favicon'
                ? '#fbbf24'
                : image.type === 'svg'
                ? '#c084fc'
                : image.type === 'background'
                ? '#60a5fa'
                : '#4ade80',
            border: '1px solid currentColor',
          }}
        >
          {image.type}
        </div>

        {/* Top-Right: Selection Checkbox */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect();
          }}
          title={isSelected ? 'Deselect image' : 'Select image'}
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            zIndex: 3,
            width: 18,
            height: 18,
            borderRadius: 4,
            background: isSelected ? '#3b82f6' : 'rgba(0, 0, 0, 0.65)',
            border: isSelected
              ? '1.5px solid #3b82f6'
              : '1.5px solid rgba(255, 255, 255, 0.38)',
            color: '#ffffff',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(4px)',
            boxShadow: isSelected
              ? '0 2px 8px rgba(59, 130, 246, 0.45)'
              : '0 2px 6px rgba(0, 0, 0, 0.3)',
            transition: 'all 0.15s ease',
            padding: 0,
          }}
          onMouseEnter={(e) => {
            if (!isSelected) {
              e.currentTarget.style.borderColor = '#ffffff';
              e.currentTarget.style.background = 'rgba(0, 0, 0, 0.85)';
            }
          }}
          onMouseLeave={(e) => {
            if (!isSelected) {
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.38)';
              e.currentTarget.style.background = 'rgba(0, 0, 0, 0.65)';
            }
          }}
        >
          {isSelected && <Check size={12} strokeWidth={2.8} color="#ffffff" />}
        </button>

        {/* Actual Image Thumbnail */}
        {hasError ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              color: '#64748b',
            }}
          >
            <ImageIcon size={22} strokeWidth={1.5} />
            <span style={{ fontSize: 9.5, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {image.format || 'Asset'}
            </span>
          </div>
        ) : (
          <img
            src={imgSrc}
            alt={image.alt}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={handleImageError}
            style={{
              width: '100%',
              height: '100%',
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
              display: 'block',
            }}
          />
        )}
      </div>

      {/* Bottom Metadata & Action Bar */}
      <div
        style={{
          height: 34,
          minHeight: 34,
          maxHeight: 34,
          flexShrink: 0,
          background: '#13141a',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          padding: '0 8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
        }}
      >
        {/* Filename truncated */}
        <span
          style={{
            fontSize: 11,
            color: '#cbd5e1',
            fontWeight: 500,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            maxWidth: 62,
          }}
          title={image.filename}
        >
          {image.filename}
        </span>

        {/* Actions: Preview, Copy, Open External, Download */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Full Preview */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPreview();
            }}
            title="Preview full size & details"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 3,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <Eye size={12} />
          </button>
          {/* Copy */}
          <button
            onClick={onCopy}
            title={isCopied ? 'Copied URL!' : 'Copy image URL'}
            style={{
              background: 'transparent',
              border: 'none',
              color: isCopied ? '#4ade80' : '#94a3b8',
              cursor: 'pointer',
              padding: 4,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (!isCopied) e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              if (!isCopied) e.currentTarget.style.color = '#94a3b8';
            }}
          >
            {isCopied ? <Check size={12} /> : <Copy size={12} />}
          </button>

          {/* Open in new tab */}
          <a
            href={image.src}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            title="Open in new tab"
            style={{
              color: '#94a3b8',
              padding: 4,
              borderRadius: 4,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <ExternalLink size={12} />
          </a>

          {/* Single Download */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              downloadSingleImage(image);
            }}
            title="Download this image"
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
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <Download size={12} />
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExtractImagesToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const ExtractImagesTool: React.FC<ExtractImagesToolProps> = ({
  onClose,
  onSwitchTool,
  isPinned = false,
  onTogglePin,
}) => {
  // All scanned images from current page
  const [images, setImages] = useState<ExtractedImage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Selected image IDs for batch downloading
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Filter States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<'all' | ImageType>('all');
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>('all');

  // Preview Modal state
  const [previewImage, setPreviewImage] = useState<ExtractedImage | null>(null);

  // Batch download state
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<{ current: number; total: number } | null>(null);

  // Copied item feedback state (mapping of image id -> boolean)
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Initial Extraction & Live DOM Observation
  useEffect(() => {
    setIsLoading(true);
    const initialImages = extractImagesFromPage();
    setImages(initialImages);
    setIsLoading(false);

    // Live update when new images are lazy-loaded or inserted dynamically
    const unsubscribe = observePageImages((updated) => {
      setImages(updated);
    });

    return () => unsubscribe();
  }, []);

  // Keyboard Shortcuts (Esc to close, ⌘K to switch tool)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        if (e.key === 'Escape') {
          target.blur();
          return;
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (previewImage) {
          setPreviewImage(null);
        } else {
          onClose();
        }
      } else if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        onSwitchTool?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImage, onClose, onSwitchTool]);

  // Dynamic counts for Type filters
  const typeCounts = useMemo(() => {
    const counts = { all: images.length, image: 0, favicon: 0, svg: 0, background: 0 };
    images.forEach((img) => {
      if (counts[img.type] !== undefined) {
        counts[img.type]++;
      }
    });
    return counts;
  }, [images]);

  // Dynamic counts for Size filters
  const sizeCounts = useMemo(() => {
    const counts = { all: images.length, small: 0, medium: 0, large: 0 };
    images.forEach((img) => {
      if (counts[img.sizeCategory] !== undefined) {
        counts[img.sizeCategory]++;
      }
    });
    return counts;
  }, [images]);

  // Filtered Image List
  const filteredImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return images.filter((img) => {
      // 1. Search Query filter (matches url, filename, or alt text)
      if (q) {
        const matchesUrl = img.src.toLowerCase().includes(q);
        const matchesFilename = img.filename.toLowerCase().includes(q);
        const matchesAlt = img.alt.toLowerCase().includes(q);
        if (!matchesUrl && !matchesFilename && !matchesAlt) return false;
      }

      // 2. Type Filter
      if (typeFilter !== 'all' && img.type !== typeFilter) {
        return false;
      }

      // 3. Size Filter
      if (sizeFilter !== 'all' && img.sizeCategory !== sizeFilter) {
        return false;
      }

      return true;
    });
  }, [images, searchQuery, typeFilter, sizeFilter]);

  // Toggle selection for an individual image
  const handleToggleSelect = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Toggle Select All / Deselect All
  const areAllFilteredSelected =
    filteredImages.length > 0 &&
    filteredImages.every((img) => selectedIds.has(img.id));

  const handleSelectAllToggle = () => {
    if (areAllFilteredSelected) {
      // Deselect all filtered
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredImages.forEach((img) => next.delete(img.id));
        return next;
      });
    } else {
      // Select all filtered
      setSelectedIds((prev) => {
        const next = new Set(prev);
        filteredImages.forEach((img) => next.add(img.id));
        return next;
      });
    }
  };

  // Handle Batch ZIP Download
  const handleDownloadZip = async () => {
    if (isDownloadingZip) return;

    // If some images selected, download selected; otherwise download all filtered
    const targetImages =
      selectedIds.size > 0
        ? filteredImages.filter((img) => selectedIds.has(img.id))
        : filteredImages;

    if (!targetImages.length) return;

    setIsDownloadingZip(true);
    setDownloadProgress({ current: 0, total: targetImages.length });

    try {
      await downloadImagesAsZip(targetImages, (current, total) => {
        setDownloadProgress({ current, total });
      });
    } finally {
      setIsDownloadingZip(false);
      setDownloadProgress(null);
    }
  };

  // Copy single image URL
  const handleCopy = async (img: ExtractedImage, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyImageUrl(img.src);
    if (ok) {
      setCopiedId(img.id);
      setTimeout(() => setCopiedId(null), 1500);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: '100%',
        maxHeight: '100%',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        boxSizing: 'border-box',
        userSelect: 'none',
        background: '#141518',
        borderRadius: 'inherit',
        overflow: 'hidden',
      }}
    >
      {/* High-Resolution Preview Modal */}
      {previewImage && (
        <ImagePreviewModal
          image={previewImage}
          onClose={() => setPreviewImage(null)}
        />
      )}

      {/* ================= 1. HEADER (Image 2) ================= */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.01)',
          flexShrink: 0,
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        {/* Left: Icon + Title + Live Dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.09)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#f8fafc',
            }}
          >
            <ImageIcon size={15} strokeWidth={1.9} />
          </div>

          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#ffffff',
              letterSpacing: '-0.01em',
            }}
          >
            Extract Images
          </span>

          {/* Glowing Green Live Dot */}
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 8px rgba(34, 197, 94, 0.8)',
              display: 'inline-block',
            }}
            title="Live image detection active"
          />
        </div>

        {/* Right Action Icons: Sparkles/Inspect, Pin, Close */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Re-scan / Refresh Sparkles */}
          <button
            onClick={() => {
              setIsLoading(true);
              const refreshed = extractImagesFromPage();
              setImages(refreshed);
              setIsLoading(false);
            }}
            title="Rescan page for images"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 5,
              borderRadius: 6,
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
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <Sparkles size={14} />
          </button>

          {/* Pin Button */}
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin panel' : 'Pin panel open'}
              style={{
                background: isPinned ? 'rgba(59, 130, 246, 0.18)' : 'transparent',
                border: 'none',
                color: isPinned ? '#60a5fa' : '#94a3b8',
                cursor: 'pointer',
                padding: 5,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!isPinned) {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isPinned) {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'transparent';
                }
              }}
            >
              <Pin size={14} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
            </button>
          )}

          {/* Close Button */}
          <button
            onClick={onClose}
            title="Close · Esc"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 5,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* ================= 2. SEARCH & LIVE BADGE (Image 2) ================= */}
      <div
        style={{
          padding: '12px 16px 8px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            background: '#191a21',
            border: '1px solid rgba(255, 255, 255, 0.09)',
            borderRadius: 8,
            height: 34,
            padding: '0 10px',
            gap: 8,
            transition: 'border-color 0.15s ease',
          }}
        >
          <Search size={13} color="#64748b" style={{ flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Filter by URL or alt text..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#f8fafc',
              fontSize: 12,
              fontFamily: 'inherit',
            }}
          />

          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                padding: 0,
                display: 'flex',
              }}
            >
              <X size={12} />
            </button>
          )}

          {/* ● LIVE indicator badge */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              background: 'rgba(34, 197, 94, 0.12)',
              border: '1px solid rgba(34, 197, 94, 0.28)',
              borderRadius: 6,
              padding: '2px 7px',
              color: '#4ade80',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '0.05em',
              flexShrink: 0,
            }}
          >
            <span
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: '#22c55e',
                boxShadow: '0 0 6px #22c55e',
              }}
            />
            <span>LIVE</span>
          </div>
        </div>

        {/* ================= 3. FILTER PILLS (Type & Size) ================= */}
        {/* Row 1: Type Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
          {/* All */}
          <button
            onClick={() => setTypeFilter('all')}
            style={{
              background: typeFilter === 'all' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
              border: typeFilter === 'all' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
              color: typeFilter === 'all' ? '#ffffff' : '#94a3b8',
              borderRadius: 14,
              padding: '3px 9px',
              fontSize: 11.5,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
              transition: 'all 0.12s ease',
            }}
          >
            <span>All</span>
            <span
              style={{
                background: typeFilter === 'all' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                color: typeFilter === 'all' ? '#0f172a' : '#cbd5e1',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {typeCounts.all}
            </span>
          </button>

          {/* Image */}
          <button
            onClick={() => setTypeFilter('image')}
            style={{
              background: typeFilter === 'image' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
              border: typeFilter === 'image' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
              color: typeFilter === 'image' ? '#ffffff' : '#94a3b8',
              borderRadius: 14,
              padding: '3px 9px',
              fontSize: 11.5,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
              transition: 'all 0.12s ease',
            }}
          >
            <span>Image</span>
            <span
              style={{
                background: typeFilter === 'image' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                color: typeFilter === 'image' ? '#0f172a' : '#cbd5e1',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {typeCounts.image}
            </span>
          </button>

          {/* Favicon */}
          <button
            onClick={() => setTypeFilter('favicon')}
            style={{
              background: typeFilter === 'favicon' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
              border: typeFilter === 'favicon' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
              color: typeFilter === 'favicon' ? '#ffffff' : '#94a3b8',
              borderRadius: 14,
              padding: '3px 9px',
              fontSize: 11.5,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
              transition: 'all 0.12s ease',
            }}
          >
            <span>Favicon</span>
            <span
              style={{
                background: typeFilter === 'favicon' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                color: typeFilter === 'favicon' ? '#0f172a' : '#cbd5e1',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {typeCounts.favicon}
            </span>
          </button>

          {/* SVG (if present) */}
          {typeCounts.svg > 0 && (
            <button
              onClick={() => setTypeFilter('svg')}
              style={{
                background: typeFilter === 'svg' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
                border: typeFilter === 'svg' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
                color: typeFilter === 'svg' ? '#ffffff' : '#94a3b8',
                borderRadius: 14,
                padding: '3px 9px',
                fontSize: 11.5,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap',
              }}
            >
              <span>SVG</span>
              <span
                style={{
                  background: typeFilter === 'svg' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                  color: typeFilter === 'svg' ? '#0f172a' : '#cbd5e1',
                  borderRadius: 10,
                  padding: '0 5px',
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                {typeCounts.svg}
              </span>
            </button>
          )}

          {/* Background (if present) */}
          {typeCounts.background > 0 && (
            <button
              onClick={() => setTypeFilter('background')}
              style={{
                background: typeFilter === 'background' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
                border: typeFilter === 'background' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
                color: typeFilter === 'background' ? '#ffffff' : '#94a3b8',
                borderRadius: 14,
                padding: '3px 9px',
                fontSize: 11.5,
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                whiteSpace: 'nowrap',
              }}
            >
              <span>Background</span>
              <span
                style={{
                  background: typeFilter === 'background' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                  color: typeFilter === 'background' ? '#0f172a' : '#cbd5e1',
                  borderRadius: 10,
                  padding: '0 5px',
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                {typeCounts.background}
              </span>
            </button>
          )}
        </div>

        {/* Row 2: Size Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
          {/* All sizes */}
          <button
            onClick={() => setSizeFilter('all')}
            style={{
              background: sizeFilter === 'all' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
              border: sizeFilter === 'all' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
              color: sizeFilter === 'all' ? '#ffffff' : '#94a3b8',
              borderRadius: 14,
              padding: '3px 9px',
              fontSize: 11.5,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
            }}
          >
            <span>All sizes</span>
            <span
              style={{
                background: sizeFilter === 'all' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                color: sizeFilter === 'all' ? '#0f172a' : '#cbd5e1',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {sizeCounts.all}
            </span>
          </button>

          {/* Small */}
          <button
            onClick={() => setSizeFilter('small')}
            style={{
              background: sizeFilter === 'small' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
              border: sizeFilter === 'small' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
              color: sizeFilter === 'small' ? '#ffffff' : '#94a3b8',
              borderRadius: 14,
              padding: '3px 9px',
              fontSize: 11.5,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
            }}
          >
            <span>Small</span>
            <span
              style={{
                background: sizeFilter === 'small' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                color: sizeFilter === 'small' ? '#0f172a' : '#cbd5e1',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {sizeCounts.small}
            </span>
          </button>

          {/* Medium */}
          <button
            onClick={() => setSizeFilter('medium')}
            style={{
              background: sizeFilter === 'medium' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
              border: sizeFilter === 'medium' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
              color: sizeFilter === 'medium' ? '#ffffff' : '#94a3b8',
              borderRadius: 14,
              padding: '3px 9px',
              fontSize: 11.5,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
            }}
          >
            <span>Medium</span>
            <span
              style={{
                background: sizeFilter === 'medium' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                color: sizeFilter === 'medium' ? '#0f172a' : '#cbd5e1',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {sizeCounts.medium}
            </span>
          </button>

          {/* Large */}
          <button
            onClick={() => setSizeFilter('large')}
            style={{
              background: sizeFilter === 'large' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
              border: sizeFilter === 'large' ? '1px solid rgba(255, 255, 255, 0.2)' : '1px solid rgba(255, 255, 255, 0.08)',
              color: sizeFilter === 'large' ? '#ffffff' : '#94a3b8',
              borderRadius: 14,
              padding: '3px 9px',
              fontSize: 11.5,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
            }}
          >
            <span>Large</span>
            <span
              style={{
                background: sizeFilter === 'large' ? '#ffffff' : 'rgba(255, 255, 255, 0.1)',
                color: sizeFilter === 'large' ? '#0f172a' : '#cbd5e1',
                borderRadius: 10,
                padding: '0 5px',
                fontSize: 10,
                fontWeight: 700,
              }}
            >
              {sizeCounts.large}
            </span>
          </button>
        </div>
      </div>

      {/* ================= 4. ACTION SUBHEADER (2 IMAGES, Select all, Download all ZIP) ================= */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 16px 8px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            textTransform: 'uppercase',
            color: '#64748b',
            letterSpacing: '0.06em',
          }}
        >
          {filteredImages.length} {filteredImages.length === 1 ? 'IMAGE' : 'IMAGES'}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Select all button */}
          <button
            onClick={handleSelectAllToggle}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              fontSize: 11.5,
              fontWeight: 500,
              cursor: 'pointer',
              padding: 0,
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            {areAllFilteredSelected ? 'Deselect all' : 'Select all'}
          </button>

          {/* Download all (ZIP) */}
          <button
            onClick={handleDownloadZip}
            disabled={isDownloadingZip || filteredImages.length === 0}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#ffffff',
              borderRadius: 7,
              padding: '5px 11px',
              fontSize: 11.5,
              fontWeight: 600,
              cursor: isDownloadingZip || filteredImages.length === 0 ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              opacity: filteredImages.length === 0 ? 0.5 : 1,
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (!isDownloadingZip && filteredImages.length > 0) {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.14)';
              }
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
            }}
          >
            {isDownloadingZip ? (
              <Loader2 size={13} style={{ animation: 'spin 0.8s linear infinite' }} />
            ) : (
              <Download size={13} />
            )}
            <span>
              {isDownloadingZip
                ? downloadProgress
                  ? `Zipping (${downloadProgress.current}/${downloadProgress.total})...`
                  : 'Zipping...'
                : selectedIds.size > 0
                ? `Download (${selectedIds.size}) (ZIP)`
                : 'Download all (ZIP)'}
            </span>
          </button>
        </div>
      </div>

      {/* ================= 5. IMAGE CARDS GRID (Image 2) ================= */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          padding: '12px 16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gridAutoRows: 'max-content',
          gap: 12,
          alignContent: 'flex-start',
        }}
      >
        {filteredImages.map((image) => (
          <ImageCardItem
            key={image.id}
            image={image}
            isSelected={selectedIds.has(image.id)}
            isCopied={copiedId === image.id}
            onToggleSelect={() => handleToggleSelect(image.id)}
            onPreview={() => setPreviewImage(image)}
            onCopy={(e) => handleCopy(image, e)}
          />
        ))}

        {/* Empty State */}
        {!isLoading && filteredImages.length === 0 && (
          <div
            style={{
              gridColumn: 'span 2',
              padding: '36px 16px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
              color: '#64748b',
            }}
          >
            <ImageIcon size={28} strokeWidth={1.5} color="#475569" />
            <span style={{ fontSize: 13, color: '#94a3b8' }}>
              {searchQuery || typeFilter !== 'all' || sizeFilter !== 'all'
                ? 'No images match the active filters.'
                : 'No images detected on this webpage.'}
            </span>
            {(searchQuery || typeFilter !== 'all' || sizeFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('all');
                  setSizeFilter('all');
                }}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  color: '#ffffff',
                  borderRadius: 6,
                  padding: '5px 12px',
                  fontSize: 11.5,
                  cursor: 'pointer',
                }}
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* ================= 6. FOOTER SHORTCUTS (Image 2) ================= */}
      <footer
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '10px 16px',
          borderTop: '1px solid rgba(255, 255, 255, 0.08)',
          background: 'rgba(255, 255, 255, 0.01)',
          flexShrink: 0,
        }}
      >
        <span
          onClick={onClose}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            color: '#94a3b8',
            cursor: 'pointer',
          }}
        >
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 4,
              padding: '1px 5px',
              fontSize: 10,
              fontFamily: 'monospace',
              color: '#cbd5e1',
            }}
          >
            Esc
          </kbd>
          close
        </span>

        <span
          onClick={onSwitchTool}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
            color: '#94a3b8',
            cursor: 'pointer',
          }}
        >
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 4,
              padding: '1px 5px',
              fontSize: 10,
              fontFamily: 'monospace',
              color: '#cbd5e1',
            }}
          >
            ⌘K
          </kbd>
          switch tool
        </span>
      </footer>
    </div>
  );
};
