import React, { useState } from 'react';
import {
  Pin,
  X,
  ExternalLink,
  Copy,
  Check,
  MousePointerClick,
  Code2,
  FileCode,
  Palette,
  Sparkles,
  Settings2,
} from 'lucide-react';
import { ExportElementIcon } from './ExportElementIcon';
import { ExtractedElementData, ExportOptions } from './types';
import { exportToCodePen } from './cssExtractEngine';

interface ExportElementToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
  onStartPicker: () => void;
  lastExported: ExtractedElementData | null;
}

export const ExportElementTool: React.FC<ExportElementToolProps> = ({
  onClose,
  isPinned = true,
  onTogglePin,
  onStartPicker,
  lastExported,
}) => {
  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'settings'>('html');
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [copiedCss, setCopiedCss] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const [options, setOptions] = useState<ExportOptions>({
    includeInherited: true,
    includeCentering: true,
    includeWebFonts: true,
  });

  const handleCopy = (text: string, type: 'html' | 'css' | 'all') => {
    navigator.clipboard.writeText(text);
    if (type === 'html') {
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 1800);
    } else if (type === 'css') {
      setCopiedCss(true);
      setTimeout(() => setCopiedCss(false), 1800);
    } else {
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 1800);
    }
  };

  const handleReExport = () => {
    if (!lastExported) return;
    exportToCodePen({
      title: lastExported.title,
      html: lastExported.html,
      css: lastExported.css,
      externalCssUrls: lastExported.externalCssUrls,
    });
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        width: '100%',
        background: '#121316',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* 1. Header Toolbar */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          background: '#141518',
          flexShrink: 0,
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#38bdf8',
            }}
          >
            <ExportElementIcon size={16} color="#38bdf8" />
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em', color: '#fff' }}>
              Export Element
            </div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>
              Pick · HTML + matched CSS → CodePen
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin Panel' : 'Pin Panel'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 6,
                border: 'none',
                background: isPinned ? 'rgba(56, 189, 248, 0.15)' : 'transparent',
                color: isPinned ? '#38bdf8' : '#94a3b8',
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
            title="Close Panel"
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
            onMouseEnter={(e) => (e.currentTarget.style.color = '#fff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* 2. Main Body Content */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        {/* Interactive Pick CTA Button */}
        <button
          onClick={onStartPicker}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            width: '100%',
            padding: '12px 16px',
            borderRadius: 12,
            border: '1px solid rgba(56, 189, 248, 0.4)',
            background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.18), rgba(2, 132, 199, 0.28))',
            color: '#ffffff',
            fontSize: 13.5,
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 4px 18px rgba(14, 165, 233, 0.25)',
            transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.7)';
            e.currentTarget.style.boxShadow = '0 6px 24px rgba(14, 165, 233, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.borderColor = 'rgba(56, 189, 248, 0.4)';
            e.currentTarget.style.boxShadow = '0 4px 18px rgba(14, 165, 233, 0.25)';
          }}
        >
          <MousePointerClick size={18} color="#38bdf8" />
          <span>Select Element on Page</span>
        </button>

        {/* Info or Last Exported Card */}
        {lastExported ? (
          <div
            style={{
              background: '#161922',
              borderRadius: 12,
              border: '1px solid rgba(56, 189, 248, 0.2)',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {/* Status Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    background: 'rgba(34, 197, 94, 0.2)',
                    color: '#22c55e',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  ✓
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc' }}>
                  Exported to CodePen
                </span>
              </div>
              <button
                onClick={handleReExport}
                title="Open in CodePen again"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  background: 'rgba(56, 189, 248, 0.1)',
                  color: '#38bdf8',
                  fontSize: 11.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>Open CodePen</span>
                <ExternalLink size={12} />
              </button>
            </div>

            {/* Target Element Specs */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 8,
                padding: '8px 10px',
                background: 'rgba(0, 0, 0, 0.25)',
                borderRadius: 8,
                fontSize: 11,
              }}
            >
              <div>
                <div style={{ color: '#64748b', fontSize: 10 }}>ELEMENT</div>
                <div style={{ color: '#38bdf8', fontWeight: 600, fontFamily: 'monospace' }}>
                  {lastExported.selector}
                </div>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: 10 }}>SIZE</div>
                <div style={{ color: '#f1f5f9', fontWeight: 500 }}>
                  {lastExported.dimensions.width} × {lastExported.dimensions.height}
                </div>
              </div>
              <div>
                <div style={{ color: '#64748b', fontSize: 10 }}>DOM NODES</div>
                <div style={{ color: '#f1f5f9', fontWeight: 500 }}>
                  {lastExported.elementCount} nodes
                </div>
              </div>
            </div>

            {/* Code Tabs */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: 6 }}>
              <button
                onClick={() => setActiveTab('html')}
                style={{
                  background: activeTab === 'html' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                  color: activeTab === 'html' ? '#ffffff' : '#94a3b8',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <Code2 size={13} />
                <span>HTML</span>
              </button>
              <button
                onClick={() => setActiveTab('css')}
                style={{
                  background: activeTab === 'css' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                  color: activeTab === 'css' ? '#ffffff' : '#94a3b8',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <FileCode size={13} />
                <span>CSS</span>
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                style={{
                  background: activeTab === 'settings' ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
                  color: activeTab === 'settings' ? '#ffffff' : '#94a3b8',
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 10px',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  marginLeft: 'auto',
                }}
              >
                <Settings2 size={13} />
                <span>Options</span>
              </button>
            </div>

            {/* Code Preview or Settings View */}
            {activeTab === 'html' && (
              <div style={{ position: 'relative' }}>
                <pre
                  style={{
                    maxHeight: 180,
                    overflowY: 'auto',
                    background: '#0a0d14',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 8,
                    padding: '10px',
                    fontSize: 11,
                    fontFamily: 'monospace',
                    color: '#e2e8f0',
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                  }}
                >
                  {lastExported.html}
                </pre>
                <button
                  onClick={() => handleCopy(lastExported.html, 'html')}
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    padding: '4px 8px',
                    borderRadius: 5,
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    background: 'rgba(20, 24, 38, 0.85)',
                    color: copiedHtml ? '#22c55e' : '#cbd5e1',
                    fontSize: 10.5,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  {copiedHtml ? <Check size={11} /> : <Copy size={11} />}
                  <span>{copiedHtml ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}

            {activeTab === 'css' && (
              <div style={{ position: 'relative' }}>
                <pre
                  style={{
                    maxHeight: 180,
                    overflowY: 'auto',
                    background: '#0a0d14',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 8,
                    padding: '10px',
                    fontSize: 11,
                    fontFamily: 'monospace',
                    color: '#e2e8f0',
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                  }}
                >
                  {lastExported.css}
                </pre>
                <button
                  onClick={() => handleCopy(lastExported.css, 'css')}
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    padding: '4px 8px',
                    borderRadius: 5,
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    background: 'rgba(20, 24, 38, 0.85)',
                    color: copiedCss ? '#22c55e' : '#cbd5e1',
                    fontSize: 10.5,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  {copiedCss ? <Check size={11} /> : <Copy size={11} />}
                  <span>{copiedCss ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            )}

            {activeTab === 'settings' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 12 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={options.includeCentering}
                    onChange={(e) => setOptions({ ...options, includeCentering: e.target.checked })}
                    style={{ accentColor: '#38bdf8' }}
                  />
                  <span>Center component on CodePen canvas</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={options.includeInherited}
                    onChange={(e) => setOptions({ ...options, includeInherited: e.target.checked })}
                    style={{ accentColor: '#38bdf8' }}
                  />
                  <span>Include inherited body fonts &amp; colors</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={options.includeWebFonts}
                    onChange={(e) => setOptions({ ...options, includeWebFonts: e.target.checked })}
                    style={{ accentColor: '#38bdf8' }}
                  />
                  <span>Detect external Google Fonts / CDNs</span>
                </label>
              </div>
            )}

            {/* Copy Full Pen */}
            <button
              onClick={() =>
                handleCopy(
                  `/* HTML */\n${lastExported.html}\n\n/* CSS */\n${lastExported.css}`,
                  'all'
                )
              }
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                padding: '8px 12px',
                borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: copiedAll ? '#22c55e' : '#cbd5e1',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {copiedAll ? <Check size={13} /> : <Copy size={13} />}
              <span>{copiedAll ? 'Copied Full Code!' : 'Copy HTML + CSS'}</span>
            </button>
          </div>
        ) : (
          /* Empty / Initial State */
          <div
            style={{
              padding: '24px 16px',
              textAlign: 'center',
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px dashed rgba(255, 255, 255, 0.1)',
              borderRadius: 12,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: 'rgba(56, 189, 248, 0.08)',
                border: '1px solid rgba(56, 189, 248, 0.2)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#38bdf8',
              }}
            >
              <ExportElementIcon size={22} color="#38bdf8" />
            </div>

            <div>
              <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f1f5f9', marginBottom: 4 }}>
                Instant Component to CodePen
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', lineHeight: 1.5, maxWidth: 280 }}>
                Click the button above to highlight and pick any button, card, navbar, or UI section on the page. Auzaar Pro will extract its HTML and matching CSS, then immediately launch CodePen with the live pen ready.
              </div>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px',
                borderRadius: 9999,
                background: 'rgba(255, 255, 255, 0.04)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                fontSize: 11,
                color: '#94a3b8',
              }}
            >
              <span>Shortcut:</span>
              <kbd style={{ fontFamily: 'monospace', color: '#e2e8f0', fontWeight: 600 }}>⌘+Shift+X</kbd>
            </div>
          </div>
        )}

        {/* Feature Highlights */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            padding: '12px',
            background: 'rgba(0, 0, 0, 0.2)',
            borderRadius: 10,
            border: '1px solid rgba(255, 255, 255, 0.05)',
            fontSize: 11.5,
            color: '#94a3b8',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#cbd5e1', fontWeight: 600 }}>
            <Sparkles size={13} color="#38bdf8" />
            <span>High-Fidelity CodePen Export</span>
          </div>
          <div style={{ lineHeight: 1.5 }}>
            • Extracts matched stylesheet rules, CSS variables, and keyframe animations.<br />
            • Resolves Google Fonts &amp; web fonts automatically.<br />
            • Centers component on a clean canvas reset inside CodePen.
          </div>
        </div>
      </div>
    </div>
  );
};
