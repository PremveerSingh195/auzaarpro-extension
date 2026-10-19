import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Globe,
  FileText,
  BookOpen,
  Crosshair,
  Image as ImageIcon,
  Filter,
  RotateCcw,
  ExternalLink,
  Download,
  Info,
  Pin,
  X,
  Check,
} from 'lucide-react';
import { getShadowRootMount } from '../screenshot/portalHelper';
import { SavePdfIcon } from './SavePdfIcon';
import {
  PdfConfig,
  PdfSource,
  PdfPaperSize,
  PdfOrientation,
  PdfDocumentData,
  DEFAULT_PDF_CONFIG,
} from './types';
import {
  extractPdfContent,
  downloadPdf,
  openPdfInNewTab,
} from './pdfEngine';
import { PdfElementPickerOverlay } from './PdfElementPickerOverlay';

interface SavePdfToolProps {
  onClose: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const SavePdfTool: React.FC<SavePdfToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  // Load saved preferences
  const [config, setConfig] = useState<PdfConfig>(() => {
    try {
      const saved = localStorage.getItem('auzaar_pdf_preferences');
      if (saved) {
        return { ...DEFAULT_PDF_CONFIG, ...JSON.parse(saved) };
      }
    } catch {
      // Fallback
    }
    return DEFAULT_PDF_CONFIG;
  });

  const [docData, setDocData] = useState<PdfDocumentData | null>(null);
  const [isPicking, setIsPicking] = useState<boolean>(false);
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  // Sync preferences
  useEffect(() => {
    try {
      localStorage.setItem('auzaar_pdf_preferences', JSON.stringify(config));
    } catch {
      // Ignore
    }
  }, [config]);

  // Extract content on config or source change
  const refreshContent = useCallback(() => {
    try {
      const data = extractPdfContent(document, config);
      setDocData(data);
    } catch (err) {
      console.error('[Auzaar Pro] PDF extraction error:', err);
    }
  }, [config]);

  useEffect(() => {
    refreshContent();
  }, [refreshContent]);

  // Handle Download PDF button click
  const handleDownloadPdf = () => {
    if (!docData) return;
    setIsDownloading(true);
    downloadPdf(docData, config);
    setTimeout(() => setIsDownloading(false), 2000);
  };

  // Handle Open in New Tab
  const handleOpenInNewTab = () => {
    if (!docData) return;
    openPdfInNewTab(docData, config);
  };

  // Keyboard shortcut Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPicking) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, isPicking]);

  // Element picker handlers
  const handleStartPicking = () => {
    setIsPicking(true);
  };

  const handleElementPicked = (html: string, selector: string) => {
    setIsPicking(false);
    setConfig((prev) => ({
      ...prev,
      source: 'pick',
      pickedHtml: html,
      pickedSelector: selector,
    }));
  };

  const handleCancelPicking = () => {
    setIsPicking(false);
  };

  // Calculate paper aspect ratio & dimensions
  const isLandscape = config.orientation === 'landscape';
  const paperWidth = isLandscape ? 940 : 720;
  const paperMinHeight = isLandscape ? 660 : 960;

  // Margin converted from mm to px (1mm ~ 3.78px)
  const marginPx = Math.round(config.marginMm * 2.8);

  return (
    <>
      {/* Element Picker Overlay when Pick mode is active */}
      <PdfElementPickerOverlay
        isActive={isPicking}
        onPickElement={handleElementPicked}
        onCancel={handleCancelPicking}
      />

      {/* Main Save as PDF Modal (Hidden during pick mode) */}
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
                {/* Left Title */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <SavePdfIcon size={18} stroke="#f97316" />
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc', letterSpacing: '-0.01em' }}>
                    Save as PDF
                  </span>
                </div>

                {/* Right Pin & Close Icons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {onTogglePin && (
                    <button
                      onClick={onTogglePin}
                      title={isPinned ? 'Unpin' : 'Pin'}
                      style={{
                        background: isPinned ? 'rgba(249, 115, 22, 0.15)' : 'transparent',
                        border: isPinned ? '1px solid rgba(249, 115, 22, 0.35)' : 'none',
                        color: isPinned ? '#f97316' : '#94a3b8',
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
                  {/* SOURCE SECTION */}
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        color: '#94a3b8',
                        marginBottom: 8,
                      }}
                    >
                      Source
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      {/* Full page */}
                      <button
                        onClick={() => setConfig((c) => ({ ...c, source: 'full' }))}
                        style={{
                          height: 36,
                          borderRadius: 8,
                          border:
                            config.source === 'full'
                              ? '1px solid rgba(59, 130, 246, 0.45)'
                              : '1px solid rgba(255, 255, 255, 0.06)',
                          background: config.source === 'full' ? 'rgba(59, 130, 246, 0.12)' : '#1c1d22',
                          color: config.source === 'full' ? '#ffffff' : '#94a3b8',
                          fontWeight: config.source === 'full' ? 600 : 500,
                          fontSize: 12,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Globe size={13} />
                        <span>Full page</span>
                      </button>

                      {/* Body */}
                      <button
                        onClick={() => setConfig((c) => ({ ...c, source: 'body' }))}
                        style={{
                          height: 36,
                          borderRadius: 8,
                          border:
                            config.source === 'body'
                              ? '1px solid rgba(59, 130, 246, 0.45)'
                              : '1px solid rgba(255, 255, 255, 0.06)',
                          background: config.source === 'body' ? 'rgba(59, 130, 246, 0.12)' : '#1c1d22',
                          color: config.source === 'body' ? '#ffffff' : '#94a3b8',
                          fontWeight: config.source === 'body' ? 600 : 500,
                          fontSize: 12,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <FileText size={13} />
                        <span>Body</span>
                      </button>

                      {/* Reader */}
                      <button
                        onClick={() => setConfig((c) => ({ ...c, source: 'reader' }))}
                        style={{
                          height: 36,
                          borderRadius: 8,
                          border:
                            config.source === 'reader'
                              ? '1px solid rgba(59, 130, 246, 0.45)'
                              : '1px solid rgba(255, 255, 255, 0.06)',
                          background: config.source === 'reader' ? 'rgba(59, 130, 246, 0.12)' : '#1c1d22',
                          color: config.source === 'reader' ? '#ffffff' : '#94a3b8',
                          fontWeight: config.source === 'reader' ? 600 : 500,
                          fontSize: 12,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <BookOpen size={13} />
                        <span>Reader</span>
                      </button>

                      {/* Pick */}
                      <button
                        onClick={handleStartPicking}
                        style={{
                          height: 36,
                          borderRadius: 8,
                          border:
                            config.source === 'pick'
                              ? '1px solid rgba(249, 115, 22, 0.5)'
                              : '1px solid rgba(255, 255, 255, 0.06)',
                          background: config.source === 'pick' ? 'rgba(249, 115, 22, 0.15)' : '#1c1d22',
                          color: config.source === 'pick' ? '#f97316' : '#94a3b8',
                          fontWeight: config.source === 'pick' ? 600 : 500,
                          fontSize: 12,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Crosshair size={13} />
                        <span>Pick</span>
                      </button>
                    </div>
                  </div>

                  {/* CONTENT SECTION */}
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        color: '#94a3b8',
                        marginBottom: 8,
                      }}
                    >
                      Content
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {/* Images toggle chip */}
                      <button
                        onClick={() => setConfig((c) => ({ ...c, includeImages: !c.includeImages }))}
                        style={{
                          height: 30,
                          borderRadius: 6,
                          border: config.includeImages
                            ? '1px solid rgba(255, 255, 255, 0.18)'
                            : '1px solid rgba(255, 255, 255, 0.06)',
                          background: config.includeImages ? '#2c2d33' : '#1c1d22',
                          color: config.includeImages ? '#ffffff' : '#64748b',
                          fontSize: 11,
                          fontWeight: config.includeImages ? 600 : 400,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '0 10px',
                          cursor: 'pointer',
                          transition: 'all 0.12s ease',
                        }}
                      >
                        <ImageIcon size={12} />
                        <span>Images</span>
                      </button>

                      {/* Strip nav / footer toggle chip */}
                      <button
                        onClick={() => setConfig((c) => ({ ...c, stripNavFooter: !c.stripNavFooter }))}
                        style={{
                          height: 30,
                          borderRadius: 6,
                          border: config.stripNavFooter
                            ? '1px solid rgba(255, 255, 255, 0.18)'
                            : '1px solid rgba(255, 255, 255, 0.06)',
                          background: config.stripNavFooter ? '#2c2d33' : '#1c1d22',
                          color: config.stripNavFooter ? '#ffffff' : '#64748b',
                          fontSize: 11,
                          fontWeight: config.stripNavFooter ? 600 : 400,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '0 10px',
                          cursor: 'pointer',
                          transition: 'all 0.12s ease',
                        }}
                      >
                        <Filter size={12} />
                        <span>Strip nav / footer</span>
                      </button>
                    </div>
                  </div>

                  {/* PAGE SECTION */}
                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        color: '#94a3b8',
                        marginBottom: 10,
                      }}
                    >
                      Page
                    </div>

                    {/* Size Subsection */}
                    <div style={{ marginBottom: 12 }}>
                      <div
                        style={{
                          fontSize: 11,
                          color: '#64748b',
                          marginBottom: 5,
                        }}
                      >
                        Size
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
                        {(['auto', 'a4', 'letter'] as PdfPaperSize[]).map((s) => (
                          <button
                            key={s}
                            onClick={() => setConfig((c) => ({ ...c, paperSize: s }))}
                            style={{
                              height: 28,
                              borderRadius: 6,
                              border:
                                config.paperSize === s
                                  ? '1px solid rgba(255, 255, 255, 0.18)'
                                  : '1px solid transparent',
                              background: config.paperSize === s ? '#2c2d33' : 'transparent',
                              color: config.paperSize === s ? '#ffffff' : '#94a3b8',
                              fontSize: 11,
                              fontWeight: config.paperSize === s ? 600 : 400,
                              cursor: 'pointer',
                              textTransform: s === 'auto' ? 'capitalize' : 'uppercase',
                              transition: 'all 0.12s ease',
                            }}
                          >
                            {s === 'auto' ? 'Auto' : s.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Orientation Subsection */}
                    <div style={{ marginBottom: 12 }}>
                      <div
                        style={{
                          fontSize: 11,
                          color: '#64748b',
                          marginBottom: 5,
                        }}
                      >
                        Orientation
                      </div>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          background: '#1c1d22',
                          border: '1px solid rgba(255, 255, 255, 0.06)',
                          borderRadius: 8,
                          padding: 3,
                          gap: 2,
                        }}
                      >
                        {(['portrait', 'landscape'] as PdfOrientation[]).map((o) => (
                          <button
                            key={o}
                            onClick={() => setConfig((c) => ({ ...c, orientation: o }))}
                            style={{
                              height: 28,
                              borderRadius: 6,
                              border:
                                config.orientation === o
                                  ? '1px solid rgba(255, 255, 255, 0.18)'
                                  : '1px solid transparent',
                              background: config.orientation === o ? '#2c2d33' : 'transparent',
                              color: config.orientation === o ? '#ffffff' : '#94a3b8',
                              fontSize: 11,
                              fontWeight: config.orientation === o ? 600 : 400,
                              cursor: 'pointer',
                              textTransform: 'capitalize',
                              transition: 'all 0.12s ease',
                            }}
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Margin Subsection */}
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: 11,
                          color: '#64748b',
                          marginBottom: 6,
                        }}
                      >
                        <span>Margin</span>
                        <span style={{ color: '#94a3b8', fontWeight: 600 }}>{config.marginMm}mm</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="32"
                        step="2"
                        value={config.marginMm}
                        onChange={(e) => setConfig((c) => ({ ...c, marginMm: Number(e.target.value) }))}
                        style={{
                          width: '100%',
                          accentColor: '#3b82f6',
                          cursor: 'pointer',
                        }}
                      />
                    </div>
                  </div>

                  {/* BOTTOM HELPER NOTE (Screenshot 2: In the Print dialog, set Destination to Save as PDF) */}
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: 16,
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 6,
                      fontSize: 11,
                      lineHeight: 1.45,
                      color: '#64748b',
                    }}
                  >
                    <Info size={13} style={{ flexShrink: 0, marginTop: 1, color: '#94a3b8' }} />
                    <span>
                      In the Print dialog, set <strong style={{ color: '#94a3b8' }}>Destination</strong> to{' '}
                      <strong style={{ color: '#ffffff' }}>Save as PDF</strong>.
                    </span>
                  </div>
                </div>

                {/* RIGHT PREVIEW & ACTION CANVAS (Screenshot 2 reference) */}
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    background: '#191a1e',
                    overflow: 'hidden',
                  }}
                >
                  {/* Top Bar (Filename + Refresh, New tab, Download PDF buttons) */}
                  <div
                    style={{
                      height: 48,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '0 20px',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
                      background: '#141518',
                      flexShrink: 0,
                    }}
                  >
                    {/* Filename Preview */}
                    <div
                      style={{
                        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                        fontSize: 12,
                        color: '#94a3b8',
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {docData?.filename || 'document.pdf'}
                    </div>

                    {/* Action buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      {/* Refresh button */}
                      <button
                        onClick={refreshContent}
                        title="Re-render preview"
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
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

                      {/* New Tab button */}
                      <button
                        onClick={handleOpenInNewTab}
                        style={{
                          height: 32,
                          borderRadius: 8,
                          background: '#1c1d22',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          color: '#e2e8f0',
                          fontSize: 12,
                          fontWeight: 500,
                          padding: '0 12px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#ffffff';
                          e.currentTarget.style.background = '#2c2d33';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = '#e2e8f0';
                          e.currentTarget.style.background = '#1c1d22';
                        }}
                      >
                        <ExternalLink size={12} />
                        <span>New tab</span>
                      </button>

                      {/* Download PDF button (Prominent white pill button) */}
                      <button
                        onClick={handleDownloadPdf}
                        style={{
                          height: 34,
                          borderRadius: 20,
                          background: '#ffffff',
                          border: 'none',
                          color: '#0f172a',
                          fontSize: 12,
                          fontWeight: 600,
                          padding: '0 16px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                          cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = 'translateY(-1px)';
                          e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.45)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.35)';
                        }}
                      >
                        {isDownloading ? <Check size={14} color="#16a34a" /> : <Download size={14} />}
                        <span>{isDownloading ? 'Opening Print...' : 'Download PDF'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Main Preview Surface with White Paper Sheet (Screenshot 2 reference) */}
                  <div
                    style={{
                      flex: 1,
                      overflowY: 'auto',
                      padding: '36px 24px',
                      display: 'flex',
                      justifyContent: 'center',
                      background: '#18191d',
                      boxSizing: 'border-box',
                    }}
                  >
                    {/* Realistic White Paper Sheet */}
                    <div
                      style={{
                        width: '100%',
                        maxWidth: paperWidth,
                        minHeight: paperMinHeight,
                        background: '#ffffff',
                        color: '#111827',
                        padding: `${marginPx}px`,
                        borderRadius: 4,
                        boxShadow: '0 12px 45px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.08)',
                        boxSizing: 'border-box',
                        position: 'relative',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {/* Document Header (Title + Metadata divider) */}
                      <div
                        style={{
                          marginBottom: 20,
                          paddingBottom: 14,
                          borderBottom: '1px solid #e5e7eb',
                        }}
                      >
                        <h1
                          style={{
                            fontSize: 26,
                            fontWeight: 700,
                            lineHeight: 1.25,
                            margin: '0 0 8px 0',
                            color: '#0f172a',
                            fontFamily: "'Merriweather', Georgia, 'Times New Roman', serif",
                          }}
                        >
                          {docData?.title || 'Document'}
                        </h1>
                        <div
                          style={{
                            fontSize: 11,
                            color: '#64748b',
                            lineHeight: 1.4,
                            wordBreak: 'break-all',
                          }}
                        >
                          Saved from{' '}
                          <a
                            href={docData?.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#2563eb', textDecoration: 'underline' }}
                          >
                            {docData?.sourceUrl}
                          </a>{' '}
                          · {docData?.formattedTimestamp}
                        </div>
                      </div>

                      {/* Content Preview Body */}
                      <div
                        className="auzaar-pdf-body"
                        style={{
                          fontSize: 14,
                          lineHeight: 1.6,
                          color: '#1f2937',
                        }}
                        dangerouslySetInnerHTML={{
                          __html: docData?.contentHtml || '<p>No content extracted.</p>',
                        }}
                      />

                      {/* Scoped CSS for preview content */}
                      <style>{`
                        .auzaar-pdf-body h1,
                        .auzaar-pdf-body h2,
                        .auzaar-pdf-body h3,
                        .auzaar-pdf-body h4 {
                          color: #0f172a;
                          font-weight: 700;
                          margin-top: 20px;
                          margin-bottom: 8px;
                        }
                        .auzaar-pdf-body h2 { font-size: 1.3em; }
                        .auzaar-pdf-body h3 { font-size: 1.15em; }
                        .auzaar-pdf-body p { margin-top: 0; margin-bottom: 12px; }
                        .auzaar-pdf-body ul, .auzaar-pdf-body ol { margin-top: 0; margin-bottom: 12px; padding-left: 24px; }
                        .auzaar-pdf-body li { margin-bottom: 6px; }
                        .auzaar-pdf-body blockquote {
                          border-left: 3px solid #cbd5e1;
                          padding-left: 14px;
                          margin: 14px 0;
                          color: #475569;
                          font-style: italic;
                        }
                        .auzaar-pdf-body code {
                          background: #f1f5f9;
                          padding: 2px 4px;
                          border-radius: 4px;
                          font-size: 0.9em;
                          font-family: 'Courier New', Courier, monospace;
                        }
                        .auzaar-pdf-body pre {
                          background: #f8fafc;
                          border: 1px solid #e2e8f0;
                          padding: 12px;
                          border-radius: 6px;
                          font-size: 0.9em;
                          overflow-x: auto;
                          margin: 14px 0;
                        }
                        .auzaar-pdf-body table {
                          width: 100%;
                          border-collapse: collapse;
                          margin: 16px 0;
                          font-size: 0.95em;
                        }
                        .auzaar-pdf-body th, .auzaar-pdf-body td {
                          border: 1px solid #d1d5db;
                          padding: 6px 10px;
                          text-align: left;
                        }
                        .auzaar-pdf-body th { background: #f3f4f6; }
                        .auzaar-pdf-body a { color: #2563eb; text-decoration: underline; }
                        ${
                          !config.includeImages
                            ? `
                        .auzaar-pdf-body img,
                        .auzaar-pdf-body picture,
                        .auzaar-pdf-body svg,
                        .auzaar-pdf-body figure {
                          display: none !important;
                        }
                        `
                            : `
                        .auzaar-pdf-body img {
                          max-width: 100%;
                          height: auto;
                          display: block;
                          margin: 14px auto;
                          border-radius: 4px;
                        }
                        `
                        }
                      `}</style>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          getShadowRootMount()
        )}
    </>
  );
};
