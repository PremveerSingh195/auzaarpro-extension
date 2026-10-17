import React, { useState, useEffect, useRef } from 'react';
import {
  Pin,
  PinOff,
  X,
  Upload,
  Link as LinkIcon,
  RotateCcw,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { ImageReplacerIcon } from './ImageReplacerIcon';
import { ImageReplacement, SelectedImageInfo } from './types';
import {
  loadSavedReplacements,
  saveReplacementsToStorage,
  applyImageReplacement,
  restoreSingleImageReplacement,
  restoreAllImageReplacements,
} from './imageReplacerEngine';
import { ImageReplacerOverlay } from './ImageReplacerOverlay';

interface ImageReplacerToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const ImageReplacerTool: React.FC<ImageReplacerToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [selectedImage, setSelectedImage] = useState<SelectedImageInfo | null>(null);
  const [replacements, setReplacements] = useState<ImageReplacement[]>([]);
  const [urlInput, setUrlInput] = useState<string>('');
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Load saved replacements on mount
  useEffect(() => {
    loadSavedReplacements().then((saved) => {
      if (saved && saved.length > 0) {
        setReplacements(saved);
        // Ensure DOM elements are replaced
        saved.forEach((r) => applyImageReplacement(r));
      }
    });
  }, []);

  // Save replacements when updated
  const updateReplacements = (newList: ImageReplacement[]) => {
    setReplacements(newList);
    saveReplacementsToStorage(newList);
  };

  // Perform replacement with a new source (dataUrl or remote URL)
  const handlePerformReplace = (
    replacementSrc: string,
    sourceType: 'local' | 'url',
    label: string
  ) => {
    if (!selectedImage) return;

    const newReplacement: ImageReplacement = {
      id: `repl_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      selector: selectedImage.selector,
      displaySelector: selectedImage.displaySelector,
      originalSrc: selectedImage.src,
      replacementSrc,
      sourceType,
      label,
      dimensions: {
        width: selectedImage.renderedWidth || selectedImage.naturalWidth,
        height: selectedImage.renderedHeight || selectedImage.naturalHeight,
      },
      timestamp: Date.now(),
      isBackground: selectedImage.isBackground,
    };

    // Apply to page DOM
    applyImageReplacement(newReplacement);

    // Update list: replace existing if same selector, else prepend
    const filtered = replacements.filter((r) => r.selector !== newReplacement.selector);
    const updated = [newReplacement, ...filtered];
    updateReplacements(updated);

    // Clear selected image and URL input
    setSelectedImage(null);
    setUrlInput('');
  };

  // File upload / drop handler
  const handleFileProcess = (file: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) {
        handlePerformReplace(dataUrl, 'local', 'Local file');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
    // Reset input value so same file can be re-selected if needed
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  // Single revert
  const handleRestoreSingle = (id: string) => {
    const target = replacements.find((r) => r.id === id);
    if (target) {
      restoreSingleImageReplacement(target);
      const remaining = replacements.filter((r) => r.id !== id);
      updateReplacements(remaining);
    }
  };

  // Restore all
  const handleRestoreAll = () => {
    restoreAllImageReplacements(replacements);
    updateReplacements([]);
  };

  // Format URL label
  const getUrlLabel = (url: string): string => {
    try {
      const parsed = new URL(url);
      return parsed.hostname;
    } catch {
      return url.length > 20 ? url.slice(0, 18) + '...' : url;
    }
  };

  // Keyboard shortcut listener (Esc to close/cancel)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedImage) {
          e.preventDefault();
          setSelectedImage(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImage, onClose]);

  return (
    <>
      {/* Live in-page highlighter & selector overlay */}
      <ImageReplacerOverlay
        isActive={true}
        isPaused={isPaused}
        selectedElement={selectedImage?.element || null}
        onSelectImage={(info) => {
          setSelectedImage(info);
          setUrlInput('');
        }}
      />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          maxHeight: '100%',
          background: '#141518',
          color: '#f8fafc',
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
          userSelect: 'none',
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {/* ================= 1. HEADER (Draggable) ================= */}
        <div
          data-popup-header="true"
          title="Click and drag to reposition • Double-click to reset"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 14px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            background: 'rgba(255, 255, 255, 0.02)',
            flexShrink: 0,
            cursor: 'grab',
            userSelect: 'none',
          }}
        >
          {/* Left: Icon + Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div
              style={{
                width: 28,
                height: 28,
                borderRadius: 8,
                background: 'rgba(192, 132, 252, 0.12)',
                border: '1px solid rgba(192, 132, 252, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#c084fc',
              }}
            >
              <ImageReplacerIcon size={17} color="#c084fc" />
            </div>
            <span
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: '#ffffff',
                letterSpacing: '-0.01em',
              }}
            >
              Image Replacer
            </span>
          </div>

          {/* Right: Pin + Close */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin panel' : 'Pin panel'}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: 'none',
                  background: isPinned ? 'rgba(192, 132, 252, 0.2)' : 'transparent',
                  color: isPinned ? '#c084fc' : '#94a3b8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
              </button>
            )}

            <button
              onClick={onClose}
              title="Close Image Replacer (Esc)"
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: 'none',
                background: 'transparent',
                color: '#94a3b8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#ffffff';
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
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

        {/* ================= 2. SUBHEADER: CLICK TO SELECT + PAUSE/RESUME ================= */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 14px 10px 14px',
            flexShrink: 0,
          }}
        >
          {/* Status Indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: isPaused ? '#64748b' : '#3b82f6',
                boxShadow: isPaused ? 'none' : '0 0 10px #3b82f6',
                transition: 'all 0.2s ease',
                display: 'inline-block',
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: isPaused ? '#94a3b8' : '#f1f5f9',
              }}
            >
              {isPaused ? 'Selection paused · click to resume' : 'Click any image to select'}
            </span>
          </div>

          {/* Pause / Resume Button matching Screenshot 2 */}
          <button
            onClick={() => setIsPaused((prev) => !prev)}
            title={isPaused ? 'Resume image selection' : 'Pause image selection'}
            style={{
              background: '#23242c',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 9999,
              padding: '4px 12px',
              color: '#f1f5f9',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#2c2e38';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#23242c';
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
            }}
          >
            <span style={{ fontStyle: 'italic', opacity: 0.8, fontSize: 11 }}>χ²</span>
            <span>{isPaused ? 'Resume' : 'Pause'}</span>
          </button>
        </div>

        {/* ================= SCROLLABLE CONTENT BODY ================= */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '0 14px 14px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* ================= 3. SELECTED IMAGE CARD (Matching Screenshot 3) ================= */}
          {selectedImage && (
            <div
              style={{
                background: '#1c1d24',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 14,
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                boxShadow: '0 4px 18px rgba(0, 0, 0, 0.3)',
              }}
            >
              {/* Card Header: Title + Close Button */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 13.5, fontWeight: 600, color: '#ffffff' }}>
                  Selected image
                </span>
                <button
                  onClick={() => setSelectedImage(null)}
                  title="Deselect image"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 9999,
                    background: '#282933',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ffffff';
                    e.currentTarget.style.background = '#353744';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.background = '#282933';
                  }}
                >
                  <X size={13} />
                </button>
              </div>

              {/* Selected Image Info Row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {/* Thumbnail Preview */}
                <div
                  style={{
                    width: 56,
                    height: 42,
                    borderRadius: 8,
                    overflow: 'hidden',
                    background: '#121318',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={selectedImage.src}
                    alt="Selected thumbnail"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                </div>

                {/* Dimensions and URL */}
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, gap: 2 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>
                    {selectedImage.renderedWidth || selectedImage.naturalWidth}×
                    {selectedImage.renderedHeight || selectedImage.naturalHeight}
                  </div>
                  <div
                    title={selectedImage.src}
                    style={{
                      fontSize: 11,
                      color: '#94a3b8',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: 240,
                    }}
                  >
                    {selectedImage.src}
                  </div>
                </div>
              </div>

              {/* Drag and Drop Zone */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleDrop}
                style={{
                  border: isDraggingFile
                    ? '1.5px dashed #c084fc'
                    : '1.5px dashed rgba(255, 255, 255, 0.14)',
                  borderRadius: 10,
                  background: isDraggingFile
                    ? 'rgba(192, 132, 252, 0.08)'
                    : 'rgba(255, 255, 255, 0.015)',
                  padding: '20px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <Upload size={18} color="#94a3b8" />
                <span style={{ fontSize: 12.5, color: '#94a3b8', fontWeight: 500 }}>
                  Drop an image or click to upload
                </span>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleFileInputChange}
                  style={{ display: 'none' }}
                />
              </div>

              {/* URL Input and Replace Button Row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    background: '#13141a',
                    border: '1px solid rgba(255, 255, 255, 0.09)',
                    borderRadius: 9999,
                    padding: '0 12px',
                    height: 36,
                  }}
                >
                  <LinkIcon size={14} color="#64748b" style={{ flexShrink: 0 }} />
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && urlInput.trim()) {
                        handlePerformReplace(urlInput.trim(), 'url', getUrlLabel(urlInput.trim()));
                      }
                    }}
                    placeholder="Paste image URL..."
                    style={{
                      width: '100%',
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: '#f8fafc',
                      fontSize: 12,
                    }}
                  />
                </div>

                <button
                  onClick={() => {
                    if (urlInput.trim()) {
                      handlePerformReplace(urlInput.trim(), 'url', getUrlLabel(urlInput.trim()));
                    }
                  }}
                  disabled={!urlInput.trim()}
                  style={{
                    background: urlInput.trim() ? '#2a2b35' : '#1f2027',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 9999,
                    padding: '0 18px',
                    height: 36,
                    color: urlInput.trim() ? '#f8fafc' : '#64748b',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: urlInput.trim() ? 'pointer' : 'default',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => {
                    if (urlInput.trim()) e.currentTarget.style.background = '#373844';
                  }}
                  onMouseLeave={(e) => {
                    if (urlInput.trim()) e.currentTarget.style.background = '#2a2b35';
                  }}
                >
                  Replace
                </button>
              </div>
            </div>
          )}

          {/* ================= 4. REPLACEMENTS CARD (Matching Screenshot 2 & 4) ================= */}
          <div
            style={{
              background: '#1c1d24',
              border: '1px solid rgba(255, 255, 255, 0.07)',
              borderRadius: 14,
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {/* Card Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontSize: 13.5, fontWeight: 600, color: '#ffffff' }}>
                Replacements · {replacements.length}
              </span>

              {/* Restore all button */}
              <button
                onClick={handleRestoreAll}
                disabled={replacements.length === 0}
                style={{
                  background: replacements.length > 0 ? '#262732' : 'transparent',
                  border:
                    replacements.length > 0
                      ? '1px solid rgba(255, 255, 255, 0.08)'
                      : '1px solid transparent',
                  borderRadius: 9999,
                  padding: '4px 12px',
                  color: replacements.length > 0 ? '#cbd5e1' : '#475569',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: replacements.length > 0 ? 'pointer' : 'default',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (replacements.length > 0) {
                    e.currentTarget.style.background = '#323340';
                    e.currentTarget.style.color = '#ffffff';
                  }
                }}
                onMouseLeave={(e) => {
                  if (replacements.length > 0) {
                    e.currentTarget.style.background = '#262732';
                    e.currentTarget.style.color = '#cbd5e1';
                  }
                }}
              >
                <RotateCcw size={12} />
                <span>Restore all</span>
              </button>
            </div>

            {/* Empty State */}
            {replacements.length === 0 ? (
              <div
                style={{
                  padding: '24px 0',
                  textAlign: 'center',
                  color: '#64748b',
                  fontSize: 13,
                }}
              >
                No replacements yet.
              </div>
            ) : (
              /* Populated List (Matching Screenshot 4) */
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {replacements.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: '#17181f',
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      borderRadius: 10,
                      padding: '8px 10px',
                      gap: 8,
                    }}
                  >
                    {/* Left: Original Thumb > New Thumb + Selector Info */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      {/* Old Thumbnail */}
                      <img
                        src={item.originalSrc}
                        alt="Original"
                        style={{
                          width: 32,
                          height: 24,
                          borderRadius: 4,
                          objectFit: 'cover',
                          background: '#121316',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          flexShrink: 0,
                        }}
                      />

                      <ChevronRight size={12} color="#64748b" style={{ flexShrink: 0 }} />

                      {/* Replacement Thumbnail */}
                      <img
                        src={item.replacementSrc}
                        alt="Replacement"
                        style={{
                          width: 32,
                          height: 24,
                          borderRadius: 4,
                          objectFit: 'cover',
                          background: '#121316',
                          border: '1px solid rgba(192, 132, 252, 0.25)',
                          flexShrink: 0,
                        }}
                      />

                      {/* Selector & Label */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          minWidth: 0,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          title={item.selector}
                          style={{
                            fontSize: 11.5,
                            fontFamily: "'JetBrains Mono', monospace",
                            color: '#f1f5f9',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.displaySelector}
                        </div>
                        <div
                          style={{
                            fontSize: 10.5,
                            color: '#64748b',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.label}
                        </div>
                      </div>
                    </div>

                    {/* Right: Single Restore Button */}
                    <button
                      onClick={() => handleRestoreSingle(item.id)}
                      title="Restore original image"
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 9999,
                        background: '#24252f',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease',
                        flexShrink: 0,
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#ffffff';
                        e.currentTarget.style.background = '#2f303a';
                        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = '#94a3b8';
                        e.currentTarget.style.background = '#23242c';
                        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)';
                      }}
                    >
                      <RotateCcw size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
