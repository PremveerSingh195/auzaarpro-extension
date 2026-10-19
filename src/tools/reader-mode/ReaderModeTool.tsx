import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Sun,
  Moon,
  Coffee,
  Copy,
  Check,
  Printer,
  RotateCcw,
  Pin,
  X,
  Type,
  AlignLeft,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { ReaderModeIcon } from './ReaderModeIcon';
import {
  ReaderTheme,
  ReaderFont,
  ReaderSize,
  ReaderWidth,
  ReaderPreferences,
  DEFAULT_READER_PREFERENCES,
  ArticleData,
} from './types';
import {
  extractArticle,
  formatArticleAsText,
  printArticle,
} from './readerEngine';

interface ReaderModeToolProps {
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const ReaderModeTool: React.FC<ReaderModeToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  // Load preferences from storage
  const [prefs, setPrefs] = useState<ReaderPreferences>(() => {
    try {
      const saved = localStorage.getItem('auzaar_reader_preferences');
      if (saved) {
        return { ...DEFAULT_READER_PREFERENCES, ...JSON.parse(saved) };
      }
    } catch {
      // Fallback
    }
    return DEFAULT_READER_PREFERENCES;
  });

  const [article, setArticle] = useState<ArticleData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const readingContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync preferences with storage
  useEffect(() => {
    try {
      localStorage.setItem('auzaar_reader_preferences', JSON.stringify(prefs));
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ auzaar_reader_preferences: prefs }).catch(() => {});
      }
    } catch {
      // Ignore
    }
  }, [prefs]);

  // Initial load from chrome storage if available
  useEffect(() => {
    if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
      chrome.storage.local.get(['auzaar_reader_preferences'], (res) => {
        if (res?.auzaar_reader_preferences && typeof res.auzaar_reader_preferences === 'object') {
          setPrefs((prev) => ({ ...prev, ...(res.auzaar_reader_preferences as Partial<ReaderPreferences>) }));
        }
      });
    }
  }, []);

  // Content extraction
  const handleExtract = useCallback(() => {
    setIsLoading(true);
    // Slight tick to allow spinner and smooth rendering
    setTimeout(() => {
      try {
        const extracted = extractArticle(document);
        setArticle(extracted);
      } catch (err) {
        console.error('[Auzaar Pro] Reader Mode extraction error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 40);
  }, []);

  useEffect(() => {
    handleExtract();
  }, [handleExtract]);

  // Escape key to close reader mode (unless pinned)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Copy text handler
  const handleCopyText = async () => {
    if (!article) return;
    try {
      const formatted = formatArticleAsText(article);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = formatted;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('[Auzaar Pro] Copy failed:', err);
    }
  };

  // Print handler
  const handlePrint = () => {
    if (!article) return;
    printArticle(article, prefs);
  };

  // Font family resolution
  const fontFamilies: Record<ReaderFont, string> = {
    serif: `'Merriweather', Georgia, 'Times New Roman', serif`,
    sans: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`,
    mono: `'JetBrains Mono', 'Fira Code', 'Courier New', monospace`,
  };

  // Font size specs
  const fontSizeMap: Record<ReaderSize, { body: string; title: string; line: number }> = {
    S: { body: '14px', title: '28px', line: 1.6 },
    M: { body: '17px', title: '34px', line: 1.7 },
    L: { body: '20px', title: '40px', line: 1.75 },
    XL: { body: '24px', title: '46px', line: 1.8 },
  };

  // Theme palettes
  const themeStyles: Record<
    ReaderTheme,
    {
      bg: string;
      text: string;
      heading: string;
      muted: string;
      cardBg: string;
      codeBg: string;
      border: string;
      link: string;
      quoteBorder: string;
    }
  > = {
    light: {
      bg: '#ffffff',
      text: '#1f2937',
      heading: '#111827',
      muted: '#64748b',
      cardBg: '#f8fafc',
      codeBg: '#f1f5f9',
      border: '#e2e8f0',
      link: '#2563eb',
      quoteBorder: '#cbd5e1',
    },
    sepia: {
      bg: '#fbf7ee',
      text: '#3b2e25',
      heading: '#2c221a',
      muted: '#78716c',
      cardBg: '#f4ebd8',
      codeBg: '#ebdcc5',
      border: '#e7d8be',
      link: '#a16207',
      quoteBorder: '#d6c4a5',
    },
    dark: {
      bg: '#18191c',
      text: '#e2e8f0',
      heading: '#ffffff',
      muted: '#94a3b8',
      cardBg: '#212227',
      codeBg: '#26282f',
      border: '#2e3038',
      link: '#60a5fa',
      quoteBorder: '#3b82f6',
    },
  };

  const currentTheme = themeStyles[prefs.theme];
  const currentFont = fontFamilies[prefs.font];
  const currentSize = fontSizeMap[prefs.size];

  return createPortal(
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
      {/* Main Reader Mode Modal Window */}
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
          {/* Left Title */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ReaderModeIcon size={18} stroke="#eab308" />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc', letterSpacing: '-0.01em' }}>
              Reader Mode
            </span>
          </div>

          {/* Right Action Icons (Pin, Close) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin Reader Mode' : 'Pin Reader Mode'}
                style={{
                  background: isPinned ? 'rgba(234, 179, 8, 0.15)' : 'transparent',
                  border: isPinned ? '1px solid rgba(234, 179, 8, 0.35)' : 'none',
                  color: isPinned ? '#eab308' : '#94a3b8',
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
              title="Close Reader Mode (Esc)"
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
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ================= 2. MAIN SPLIT BODY ================= */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* LEFT SIDEBAR CONTROLS (Screenshot 2 reference) */}
          <div
            style={{
              width: 248,
              flexShrink: 0,
              padding: '16px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              background: '#141518',
              borderRight: '1px solid rgba(255, 255, 255, 0.05)',
              boxSizing: 'border-box',
              overflowY: 'auto',
            }}
          >
            {/* THEME CONTROL */}
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#94a3b8',
                  marginBottom: 8,
                }}
              >
                Theme
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                {/* Light */}
                <button
                  onClick={() => setPrefs((p) => ({ ...p, theme: 'light' }))}
                  style={{
                    height: 38,
                    borderRadius: 8,
                    border:
                      prefs.theme === 'light'
                        ? '1px solid #e2e8f0'
                        : '1px solid rgba(255, 255, 255, 0.06)',
                    background: prefs.theme === 'light' ? '#ffffff' : '#1c1d22',
                    color: prefs.theme === 'light' ? '#0f172a' : '#94a3b8',
                    fontWeight: prefs.theme === 'light' ? 600 : 500,
                    fontSize: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    cursor: 'pointer',
                    boxShadow:
                      prefs.theme === 'light'
                        ? '0 2px 8px rgba(0, 0, 0, 0.25)'
                        : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Sun size={13} />
                  <span>Light</span>
                </button>

                {/* Sepia */}
                <button
                  onClick={() => setPrefs((p) => ({ ...p, theme: 'sepia' }))}
                  style={{
                    height: 38,
                    borderRadius: 8,
                    border:
                      prefs.theme === 'sepia'
                        ? '1px solid #e7d8be'
                        : '1px solid rgba(255, 255, 255, 0.06)',
                    background: prefs.theme === 'sepia' ? '#f6f0e2' : '#1c1d22',
                    color: prefs.theme === 'sepia' ? '#452c1e' : '#94a3b8',
                    fontWeight: prefs.theme === 'sepia' ? 600 : 500,
                    fontSize: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    cursor: 'pointer',
                    boxShadow:
                      prefs.theme === 'sepia'
                        ? '0 2px 8px rgba(0, 0, 0, 0.25)'
                        : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Coffee size={13} />
                  <span>Sepia</span>
                </button>

                {/* Dark */}
                <button
                  onClick={() => setPrefs((p) => ({ ...p, theme: 'dark' }))}
                  style={{
                    height: 38,
                    borderRadius: 8,
                    border:
                      prefs.theme === 'dark'
                        ? '1px solid rgba(255, 255, 255, 0.22)'
                        : '1px solid rgba(255, 255, 255, 0.06)',
                    background: prefs.theme === 'dark' ? '#26282f' : '#1c1d22',
                    color: prefs.theme === 'dark' ? '#f8fafc' : '#94a3b8',
                    fontWeight: prefs.theme === 'dark' ? 600 : 500,
                    fontSize: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    cursor: 'pointer',
                    boxShadow:
                      prefs.theme === 'dark'
                        ? '0 2px 8px rgba(0, 0, 0, 0.4)'
                        : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Moon size={13} />
                  <span>Dark</span>
                </button>
              </div>
            </div>

            {/* TEXT CONTROLS */}
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#94a3b8',
                  marginBottom: 10,
                }}
              >
                Text
              </div>

              {/* Font Subsection */}
              <div style={{ marginBottom: 12 }}>
                <div
                  style={{
                    fontSize: 11,
                    color: '#64748b',
                    marginBottom: 5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 600 }}>Aa</span> Font
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    background: '#1c1d22',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                    padding: 3,
                    gap: 2,
                  }}
                >
                  {(['serif', 'sans', 'mono'] as ReaderFont[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => setPrefs((p) => ({ ...p, font: f }))}
                      style={{
                        height: 28,
                        borderRadius: 6,
                        border:
                          prefs.font === f
                            ? '1px solid rgba(255, 255, 255, 0.18)'
                            : '1px solid transparent',
                        background: prefs.font === f ? '#2c2d33' : 'transparent',
                        color: prefs.font === f ? '#ffffff' : '#94a3b8',
                        fontSize: 12,
                        fontWeight: prefs.font === f ? 600 : 400,
                        cursor: 'pointer',
                        textTransform: 'capitalize',
                        transition: 'all 0.12s ease',
                      }}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Size Subsection */}
              <div style={{ marginBottom: 12 }}>
                <div
                  style={{
                    fontSize: 11,
                    color: '#64748b',
                    marginBottom: 5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Type size={11} /> Size
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    background: '#1c1d22',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                    padding: 3,
                    gap: 2,
                  }}
                >
                  {(['S', 'M', 'L', 'XL'] as ReaderSize[]).map((s) => (
                    <button
                      key={s}
                      onClick={() => setPrefs((p) => ({ ...p, size: s }))}
                      style={{
                        height: 28,
                        borderRadius: 6,
                        border:
                          prefs.size === s
                            ? '1px solid rgba(255, 255, 255, 0.18)'
                            : '1px solid transparent',
                        background: prefs.size === s ? '#2c2d33' : 'transparent',
                        color: prefs.size === s ? '#ffffff' : '#94a3b8',
                        fontSize: 11,
                        fontWeight: prefs.size === s ? 600 : 400,
                        cursor: 'pointer',
                        transition: 'all 0.12s ease',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Width Subsection */}
              <div>
                <div
                  style={{
                    fontSize: 11,
                    color: '#64748b',
                    marginBottom: 5,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <AlignLeft size={11} /> Width
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    background: '#1c1d22',
                    border: '1px solid rgba(255, 255, 255, 0.06)',
                    borderRadius: 8,
                    padding: 3,
                    gap: 2,
                  }}
                >
                  {(['Narrow', 'Wide'] as ReaderWidth[]).map((w) => (
                    <button
                      key={w}
                      onClick={() => setPrefs((p) => ({ ...p, width: w }))}
                      style={{
                        height: 28,
                        borderRadius: 6,
                        border:
                          prefs.width === w
                            ? '1px solid rgba(255, 255, 255, 0.18)'
                            : '1px solid transparent',
                        background: prefs.width === w ? '#2c2d33' : 'transparent',
                        color: prefs.width === w ? '#ffffff' : '#94a3b8',
                        fontSize: 11,
                        fontWeight: prefs.width === w ? 600 : 400,
                        cursor: 'pointer',
                        transition: 'all 0.12s ease',
                      }}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* BOTTOM ACTIONS (Screenshot 2: Copy text, Print, Re-extract) */}
            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 12 }}>
              {/* Copy Text Button (Prominent pill) */}
              <button
                onClick={handleCopyText}
                style={{
                  height: 38,
                  borderRadius: 20,
                  background: '#ffffff',
                  border: 'none',
                  color: '#0f172a',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
                  transition: 'all 0.15s ease',
                }}
              >
                {isCopied ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                <span>{isCopied ? 'Copied!' : 'Copy text'}</span>
              </button>

              {/* Print Button */}
              <button
                onClick={handlePrint}
                style={{
                  height: 38,
                  borderRadius: 20,
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#e2e8f0',
                  fontWeight: 500,
                  fontSize: 13,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.13)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.08)';
                }}
              >
                <Printer size={14} />
                <span>Print</span>
              </button>

              {/* Re-extract Button */}
              <button
                onClick={handleExtract}
                style={{
                  height: 34,
                  borderRadius: 20,
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  color: '#94a3b8',
                  fontWeight: 400,
                  fontSize: 12,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = '#ffffff';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = '#94a3b8';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <RotateCcw size={12} />
                <span>Re-extract</span>
              </button>
            </div>
          </div>

          {/* RIGHT READING SURFACE (Screenshot 2 & 3 reference) */}
          <div
            ref={readingContainerRef}
            style={{
              flex: 1,
              margin: '8px 8px 8px 8px',
              borderRadius: 14,
              background: currentTheme.bg,
              color: currentTheme.text,
              overflowY: 'auto',
              boxSizing: 'border-box',
              position: 'relative',
              transition: 'background-color 0.2s ease, color 0.2s ease',
            }}
          >
            {isLoading ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  gap: 12,
                  color: currentTheme.muted,
                }}
              >
                <RotateCcw size={28} className="auzaar-spin" style={{ animation: 'auzaar-spin 1s linear infinite' }} />
                <span style={{ fontSize: 14, fontWeight: 500 }}>Extracting article content...</span>
              </div>
            ) : !article || !article.hasSubstantialContent ? (
              /* Sparse or Non-article page notice */
              <div
                style={{
                  maxWidth: 600,
                  margin: '80px auto',
                  padding: 32,
                  textAlign: 'center',
                  background: currentTheme.cardBg,
                  borderRadius: 16,
                  border: `1px solid ${currentTheme.border}`,
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    background: 'rgba(234, 179, 8, 0.12)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px auto',
                  }}
                >
                  <BookOpen size={24} color="#eab308" />
                </div>
                <h2
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    color: currentTheme.heading,
                    marginBottom: 8,
                  }}
                >
                  No Article Content Found
                </h2>
                <p
                  style={{
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: currentTheme.muted,
                    marginBottom: 20,
                  }}
                >
                  Reader Mode works best on articles, blog posts, and documentation pages. This page does not appear to contain substantial article text.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
                  <button
                    onClick={handleExtract}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 8,
                      background: '#eab308',
                      color: '#000000',
                      border: 'none',
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <RotateCcw size={13} />
                    <span>Try Re-extracting</span>
                  </button>
                  <button
                    onClick={onClose}
                    style={{
                      padding: '8px 16px',
                      borderRadius: 8,
                      background: currentTheme.bg,
                      color: currentTheme.text,
                      border: `1px solid ${currentTheme.border}`,
                      fontWeight: 500,
                      fontSize: 13,
                      cursor: 'pointer',
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              /* Clean Reading View */
              <div
                style={{
                  maxWidth: prefs.width === 'Narrow' ? 720 : 980,
                  margin: '0 auto',
                  padding: '48px 36px',
                  boxSizing: 'border-box',
                  fontFamily: currentFont,
                  transition: 'max-width 0.25s ease',
                }}
              >
                {/* Featured / Lead Image (Screenshot 2 reference) */}
                {article.featuredImage && (
                  <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <img
                      src={article.featuredImage}
                      alt={article.title}
                      style={{
                        maxWidth: '100%',
                        maxHeight: 400,
                        objectFit: 'contain',
                        borderRadius: 18,
                        boxShadow: '0 8px 30px rgba(0, 0, 0, 0.08)',
                        display: 'inline-block',
                      }}
                      onError={(e) => {
                        // Hide failed image gracefully
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}

                {/* Article Title */}
                <h1
                  style={{
                    fontSize: currentSize.title,
                    fontWeight: 700,
                    lineHeight: 1.25,
                    color: currentTheme.heading,
                    letterSpacing: '-0.02em',
                    marginBottom: 12,
                    fontFamily: currentFont,
                  }}
                >
                  {article.title}
                </h1>

                {/* Metadata Row (Screenshot 2: @ 17 Oct 2026 · 🕒 4 min · 936 words) */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    fontSize: 13,
                    color: currentTheme.muted,
                    marginBottom: 36,
                    paddingBottom: 14,
                    borderBottom: `1px solid ${currentTheme.border}`,
                  }}
                >
                  {article.formattedDate && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <span>@</span> {article.formattedDate}
                    </span>
                  )}
                  <span>·</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={13} /> {article.readingTimeMinutes} min
                  </span>
                  <span>·</span>
                  <span>{article.wordCount} words</span>
                  {article.byline && (
                    <>
                      <span>·</span>
                      <span>By {article.byline}</span>
                    </>
                  )}
                </div>

                {/* Article Content Rendered Safely with scoped reader styles */}
                <div
                  className="auzaar-reader-body"
                  style={{
                    fontSize: currentSize.body,
                    lineHeight: currentSize.line,
                    color: currentTheme.text,
                    fontFamily: currentFont,
                  }}
                  dangerouslySetInnerHTML={{ __html: article.contentHtml }}
                />

                {/* Reader CSS Scoped Styles */}
                <style>{`
                  .auzaar-reader-body h1,
                  .auzaar-reader-body h2,
                  .auzaar-reader-body h3,
                  .auzaar-reader-body h4,
                  .auzaar-reader-body h5,
                  .auzaar-reader-body h6 {
                    color: ${currentTheme.heading};
                    font-family: ${currentFont};
                    font-weight: 700;
                    line-height: 1.3;
                    margin-top: 32px;
                    margin-bottom: 12px;
                  }
                  .auzaar-reader-body h2 { font-size: 1.45em; }
                  .auzaar-reader-body h3 { font-size: 1.25em; }
                  .auzaar-reader-body h4 { font-size: 1.1em; }
                  
                  .auzaar-reader-body p {
                    margin-top: 0;
                    margin-bottom: 20px;
                  }
                  
                  .auzaar-reader-body ul,
                  .auzaar-reader-body ol {
                    margin-top: 0;
                    margin-bottom: 20px;
                    padding-left: 28px;
                  }
                  
                  .auzaar-reader-body li {
                    margin-bottom: 8px;
                  }
                  
                  .auzaar-reader-body blockquote {
                    border-left: 3px solid ${currentTheme.quoteBorder};
                    padding-left: 18px;
                    margin: 24px 0;
                    color: ${currentTheme.muted};
                    font-style: italic;
                  }
                  
                  .auzaar-reader-body code {
                    background: ${currentTheme.codeBg};
                    color: ${currentTheme.heading};
                    padding: 2px 6px;
                    border-radius: 4px;
                    font-size: 0.88em;
                    font-family: 'JetBrains Mono', 'Fira Code', monospace;
                  }
                  
                  .auzaar-reader-body pre {
                    background: ${currentTheme.cardBg};
                    border: 1px solid ${currentTheme.border};
                    padding: 16px;
                    border-radius: 8px;
                    overflow-x: auto;
                    margin: 24px 0;
                  }
                  
                  .auzaar-reader-body pre code {
                    background: transparent;
                    padding: 0;
                  }
                  
                  .auzaar-reader-body img {
                    max-width: 100%;
                    height: auto;
                    border-radius: 10px;
                    display: block;
                    margin: 24px auto;
                  }
                  
                  .auzaar-reader-body a {
                    color: ${currentTheme.link};
                    text-decoration: underline;
                    text-underline-offset: 3px;
                  }
                  
                  .auzaar-reader-body table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 24px 0;
                    font-size: 0.95em;
                  }
                  
                  .auzaar-reader-body th,
                  .auzaar-reader-body td {
                    border: 1px solid ${currentTheme.border};
                    padding: 10px 14px;
                    text-align: left;
                  }
                  
                  .auzaar-reader-body th {
                    background: ${currentTheme.cardBg};
                    color: ${currentTheme.heading};
                    font-weight: 600;
                  }

                  @keyframes auzaar-fade-in {
                    from { opacity: 0; transform: scale(0.985); }
                    to { opacity: 1; transform: scale(1); }
                  }
                `}</style>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    getShadowRootMount()
  );
};
