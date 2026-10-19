import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Pin,
  X,
  Image as ImageIcon,
  Link2,
  Filter,
  RotateCcw,
  Download,
  Copy,
  Check,
  Eye,
  Columns2,
  FileCode2,
  MousePointer,
  Crosshair,
} from 'lucide-react';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { WebpageMarkdownIcon } from './WebpageMarkdownIcon';
import {
  MarkdownConfig,
  MarkdownSourceMode,
  MarkdownViewMode,
  PickedElementData,
  DEFAULT_MARKDOWN_CONFIG,
} from './types';
import {
  generatePageMarkdown,
  calculateMarkdownStats,
  downloadMarkdownFile,
  markdownToHtml,
  cleanPageTitle,
} from './markdownEngine';
import { MarkdownElementPickerOverlay } from './MarkdownElementPickerOverlay';

interface WebpageMarkdownToolProps {
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const WebpageMarkdownTool: React.FC<WebpageMarkdownToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [config, setConfig] = useState<MarkdownConfig>(() => {
    try {
      const saved = localStorage.getItem('auzaar_markdown_preferences');
      if (saved) {
        return { ...DEFAULT_MARKDOWN_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Fallback to default
    }
    return DEFAULT_MARKDOWN_CONFIG;
  });

  const [markdownText, setMarkdownText] = useState<string>('');
  const [pickedData, setPickedData] = useState<PickedElementData | null>(null);
  const [isPicking, setIsPicking] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Sync preferences
  useEffect(() => {
    try {
      localStorage.setItem('auzaar_markdown_preferences', JSON.stringify(config));
    } catch {
      // Ignore
    }
  }, [config]);

  // Extract and convert content when sourceMode or toggles change
  const refreshMarkdown = useCallback(() => {
    try {
      const md = generatePageMarkdown(document, config, pickedData?.html);
      setMarkdownText(md);
    } catch (err) {
      console.warn('[Auzaar Pro] Webpage to Markdown generation failed:', err);
    }
  }, [config, pickedData]);

  useEffect(() => {
    refreshMarkdown();
  }, [refreshMarkdown]);

  // Stats calculation
  const stats = useMemo(() => calculateMarkdownStats(markdownText), [markdownText]);

  // Rendered HTML preview
  const previewHtml = useMemo(() => markdownToHtml(markdownText), [markdownText]);

  // Handle Copy
  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(markdownText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Handle Download
  const handleDownload = () => {
    setIsDownloading(true);
    const title = document.title || 'webpage';
    downloadMarkdownFile(markdownText, title);
    setTimeout(() => setIsDownloading(false), 1500);
  };

  // Handle Mode Switch
  const handleSetMode = (mode: MarkdownSourceMode) => {
    if (mode === 'pick') {
      setIsPicking(true);
    } else {
      setConfig((prev) => ({ ...prev, sourceMode: mode }));
    }
  };

  // Handle Pick Complete
  const handlePickElement = (html: string, selector: string, tag: string) => {
    setPickedData({ html, selector, tag });
    setIsPicking(false);
    setConfig((prev) => ({ ...prev, sourceMode: 'pick' }));
  };

  // Keyboard shortcut Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPicking) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isPicking]);

  return (
    <>
      {/* Element Picker Overlay */}
      <MarkdownElementPickerOverlay
        isActive={isPicking}
        onPickElement={handlePickElement}
        onCancel={() => setIsPicking(false)}
      />

      {/* Main Modal Portal */}
      {!isPicking &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 2147483646,
              background: 'rgba(0, 0, 0, 0.65)',
              backdropFilter: 'blur(5px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              boxSizing: 'border-box',
              animation: 'auzaar-fade-in 0.18s ease-out',
            }}
            onClick={(e) => {
              if (!isPinned && e.target === e.currentTarget) {
                onClose();
              }
            }}
          >
            {/* Modal Dialog Container */}
            <div
              style={{
                width: '100%',
                maxWidth: 1360,
                height: 'calc(100vh - 32px)',
                background: '#141518',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 16,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxShadow: '0 25px 65px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05)',
                fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
                boxSizing: 'border-box',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* ================= 1. TOP HEADER BAR ================= */}
              <div
                data-popup-header="true"
                style={{
                  height: 48,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 16px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                  flexShrink: 0,
                  background: '#141518',
                }}
              >
                {/* Left: Icon & Title */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <WebpageMarkdownIcon size={18} stroke="#38bdf8" />
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#f8fafc',
                      letterSpacing: '-0.01em',
                    }}
                  >
                    Webpage → Markdown
                  </span>
                </div>

                {/* Right: Pin & Close Actions */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {onTogglePin && (
                    <button
                      onClick={onTogglePin}
                      title={isPinned ? 'Unpin' : 'Pin'}
                      style={{
                        background: isPinned ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                        border: isPinned ? '1px solid rgba(56, 189, 248, 0.35)' : 'none',
                        color: isPinned ? '#38bdf8' : '#94a3b8',
                        borderRadius: 6,
                        width: 28,
                        height: 28,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <Pin size={14} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
                    </button>
                  )}

                  <button
                    onClick={onClose}
                    title="Close (Esc)"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#94a3b8',
                      borderRadius: 6,
                      width: 28,
                      height: 28,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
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
                    <X size={15} />
                  </button>
                </div>
              </div>

              {/* ================= 2. CONTROLS HEADER BAR ================= */}
              <div
                style={{
                  padding: '12px 18px',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                  background: '#16171b',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                  flexShrink: 0,
                }}
              >
                {/* Mode Segmented Control: Main content | Full page | Pick... */}
                <div
                  style={{
                    display: 'flex',
                    background: '#1c1d22',
                    borderRadius: 20,
                    padding: 3,
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    width: '100%',
                  }}
                >
                  <button
                    onClick={() => handleSetMode('main')}
                    style={{
                      flex: 1,
                      padding: '6px 16px',
                      borderRadius: 18,
                      border: 'none',
                      background: config.sourceMode === 'main' ? '#2c2d33' : 'transparent',
                      color: config.sourceMode === 'main' ? '#ffffff' : '#94a3b8',
                      fontSize: 12,
                      fontWeight: config.sourceMode === 'main' ? 600 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow:
                        config.sourceMode === 'main' ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
                    }}
                  >
                    Main content
                  </button>

                  <button
                    onClick={() => handleSetMode('full')}
                    style={{
                      flex: 1,
                      padding: '6px 16px',
                      borderRadius: 18,
                      border: 'none',
                      background: config.sourceMode === 'full' ? '#2c2d33' : 'transparent',
                      color: config.sourceMode === 'full' ? '#ffffff' : '#94a3b8',
                      fontSize: 12,
                      fontWeight: config.sourceMode === 'full' ? 600 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow:
                        config.sourceMode === 'full' ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
                    }}
                  >
                    Full page
                  </button>

                  <button
                    onClick={() => handleSetMode('pick')}
                    style={{
                      flex: 1,
                      padding: '6px 16px',
                      borderRadius: 18,
                      border: 'none',
                      background: config.sourceMode === 'pick' ? '#2c2d33' : 'transparent',
                      color: config.sourceMode === 'pick' ? '#38bdf8' : '#94a3b8',
                      fontSize: 12,
                      fontWeight: config.sourceMode === 'pick' ? 600 : 500,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      transition: 'all 0.15s ease',
                      boxShadow:
                        config.sourceMode === 'pick' ? '0 1px 4px rgba(0,0,0,0.3)' : 'none',
                    }}
                  >
                    <Crosshair size={13} />
                    <span>
                      {config.sourceMode === 'pick' && pickedData
                        ? `Picked (<${pickedData.tag}>)`
                        : 'Pick...'}
                    </span>
                  </button>
                </div>

                {/* Sub-bar: Toggles + Stats + View Mode + Action Buttons */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  {/* Left: Toggles & Stats */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    {/* Option Toggles (Images, Links, Strip nav/footer) */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {/* Images Toggle */}
                      <button
                        onClick={() =>
                          setConfig((prev) => ({ ...prev, includeImages: !prev.includeImages }))
                        }
                        style={{
                          height: 28,
                          padding: '0 10px',
                          borderRadius: 14,
                          background: config.includeImages ? '#25272e' : '#1c1d22',
                          border: config.includeImages
                            ? '1px solid rgba(56, 189, 248, 0.4)'
                            : '1px solid rgba(255, 255, 255, 0.06)',
                          color: config.includeImages ? '#ffffff' : '#94a3b8',
                          fontSize: 11,
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <ImageIcon size={12} color={config.includeImages ? '#38bdf8' : '#64748b'} />
                        <span>Images</span>
                      </button>

                      {/* Links Toggle */}
                      <button
                        onClick={() =>
                          setConfig((prev) => ({ ...prev, includeLinks: !prev.includeLinks }))
                        }
                        style={{
                          height: 28,
                          padding: '0 10px',
                          borderRadius: 14,
                          background: config.includeLinks ? '#25272e' : '#1c1d22',
                          border: config.includeLinks
                            ? '1px solid rgba(56, 189, 248, 0.4)'
                            : '1px solid rgba(255, 255, 255, 0.06)',
                          color: config.includeLinks ? '#ffffff' : '#94a3b8',
                          fontSize: 11,
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Link2 size={12} color={config.includeLinks ? '#38bdf8' : '#64748b'} />
                        <span>Links</span>
                      </button>

                      {/* Strip nav / footer Toggle */}
                      <button
                        onClick={() =>
                          setConfig((prev) => ({ ...prev, stripNavFooter: !prev.stripNavFooter }))
                        }
                        style={{
                          height: 28,
                          padding: '0 10px',
                          borderRadius: 14,
                          background: config.stripNavFooter ? '#25272e' : '#1c1d22',
                          border: config.stripNavFooter
                            ? '1px solid rgba(56, 189, 248, 0.4)'
                            : '1px solid rgba(255, 255, 255, 0.06)',
                          color: config.stripNavFooter ? '#ffffff' : '#94a3b8',
                          fontSize: 11,
                          fontWeight: 500,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Filter size={12} color={config.stripNavFooter ? '#38bdf8' : '#64748b'} />
                        <span>Strip nav / footer</span>
                      </button>
                    </div>

                    {/* Stats matching Screenshot: 51 words 403 chars 0 img 1 links */}
                    <div
                      style={{
                        fontSize: 11,
                        color: '#94a3b8',
                        fontFamily: "'JetBrains Mono', monospace",
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <span>
                        <strong style={{ color: '#f8fafc', fontWeight: 600 }}>
                          {stats.words.toLocaleString()}
                        </strong>{' '}
                        words
                      </span>
                      <span>
                        <strong style={{ color: '#f8fafc', fontWeight: 600 }}>
                          {stats.chars.toLocaleString()}
                        </strong>{' '}
                        chars
                      </span>
                      <span>
                        <strong style={{ color: '#f8fafc', fontWeight: 600 }}>
                          {stats.images}
                        </strong>{' '}
                        img
                      </span>
                      <span>
                        <strong style={{ color: '#f8fafc', fontWeight: 600 }}>
                          {stats.links}
                        </strong>{' '}
                        links
                      </span>
                    </div>
                  </div>

                  {/* Right: View Mode + Actions (Refresh, Download, Copy) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {/* View Mode Switcher: Raw | Split | Preview */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        background: '#1c1d22',
                        borderRadius: 8,
                        padding: 2,
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        marginRight: 4,
                      }}
                    >
                      {/* Raw Editor Mode */}
                      <button
                        onClick={() => setConfig((prev) => ({ ...prev, viewMode: 'raw' }))}
                        title="Editor only"
                        style={{
                          width: 28,
                          height: 26,
                          borderRadius: 6,
                          border: 'none',
                          background: config.viewMode === 'raw' ? '#2c2d33' : 'transparent',
                          color: config.viewMode === 'raw' ? '#38bdf8' : '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <FileCode2 size={13} />
                      </button>

                      {/* Split View Mode (Default in screenshot) */}
                      <button
                        onClick={() => setConfig((prev) => ({ ...prev, viewMode: 'split' }))}
                        title="Split view"
                        style={{
                          width: 28,
                          height: 26,
                          borderRadius: 6,
                          border: 'none',
                          background: config.viewMode === 'split' ? '#2c2d33' : 'transparent',
                          color: config.viewMode === 'split' ? '#38bdf8' : '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Columns2 size={13} />
                      </button>

                      {/* Preview Only Mode */}
                      <button
                        onClick={() => setConfig((prev) => ({ ...prev, viewMode: 'preview' }))}
                        title="Preview only"
                        style={{
                          width: 28,
                          height: 26,
                          borderRadius: 6,
                          border: 'none',
                          background: config.viewMode === 'preview' ? '#2c2d33' : 'transparent',
                          color: config.viewMode === 'preview' ? '#38bdf8' : '#64748b',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        <Eye size={13} />
                      </button>
                    </div>

                    {/* Rescan / Refresh Button */}
                    <button
                      onClick={refreshMarkdown}
                      title="Refresh & regenerate Markdown"
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        background: '#1c1d22',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        color: '#94a3b8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#ffffff';
                        e.currentTarget.style.background = '#2c2d33';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = '#94a3b8';
                        e.currentTarget.style.background = '#1c1d22';
                      }}
                    >
                      <RotateCcw size={13} />
                    </button>

                    {/* Download .md Button */}
                    <button
                      onClick={handleDownload}
                      disabled={isDownloading || !markdownText.trim()}
                      title="Download Markdown file"
                      style={{
                        height: 30,
                        padding: '0 12px',
                        borderRadius: 15,
                        background: '#1c1d22',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        color: '#f8fafc',
                        fontSize: 12,
                        fontWeight: 500,
                        cursor: !markdownText.trim() ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = '#2c2d33';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = '#1c1d22';
                      }}
                    >
                      <Download size={13} />
                      <span>.md</span>
                    </button>

                    {/* Copy Markdown Button (White pill button from screenshot) */}
                    <button
                      onClick={handleCopyMarkdown}
                      disabled={!markdownText.trim()}
                      style={{
                        height: 30,
                        padding: '0 14px',
                        borderRadius: 15,
                        background: '#ffffff',
                        border: 'none',
                        color: '#0f172a',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: !markdownText.trim() ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.25)',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'scale(1.02)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'scale(1)';
                      }}
                    >
                      {isCopied ? (
                        <>
                          <Check size={13} color="#16a34a" />
                          <span style={{ color: '#16a34a' }}>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} fill="#0f172a" />
                          <span>Copy markdown</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* ================= 3. MAIN CONTENT: SPLIT / RAW / PREVIEW ================= */}
              <div
                style={{
                  flex: 1,
                  display: 'grid',
                  gridTemplateColumns:
                    config.viewMode === 'split'
                      ? '1fr 1fr'
                      : config.viewMode === 'raw'
                      ? '1fr'
                      : '1fr',
                  overflow: 'hidden',
                  background: '#141518',
                  padding: 16,
                  gap: 16,
                  boxSizing: 'border-box',
                }}
              >
                {/* LEFT PANE: Editable Markdown Editor */}
                {(config.viewMode === 'split' || config.viewMode === 'raw') && (
                  <div
                    style={{
                      height: '100%',
                      background: '#141518',
                      borderRadius: 12,
                      border: '1px solid rgba(255, 255, 255, 0.06)',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'hidden',
                    }}
                  >
                    <textarea
                      value={markdownText}
                      onChange={(e) => setMarkdownText(e.target.value)}
                      placeholder="# Markdown content will appear here..."
                      spellCheck={false}
                      style={{
                        flex: 1,
                        width: '100%',
                        height: '100%',
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        color: '#f8fafc',
                        fontFamily: "'JetBrains Mono', 'Fira Code', 'Courier New', monospace",
                        fontSize: 13,
                        lineHeight: 1.6,
                        padding: 16,
                        boxSizing: 'border-box',
                        resize: 'none',
                        overflowY: 'auto',
                      }}
                    />
                  </div>
                )}

                {/* RIGHT PANE: Rendered Preview Card (White Card in Screenshots 2 & 3) */}
                {(config.viewMode === 'split' || config.viewMode === 'preview') && (
                  <div
                    style={{
                      height: '100%',
                      background: '#ffffff',
                      borderRadius: 12,
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      overflowY: 'auto',
                      padding: '24px 28px',
                      boxSizing: 'border-box',
                      color: '#0f172a',
                      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
                    }}
                  >
                    <div
                      dangerouslySetInnerHTML={{ __html: previewHtml }}
                      style={{
                        maxWidth: '100%',
                        wordBreak: 'break-word',
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>,
          getShadowRootMount() || document.body
        )}
    </>
  );
};
