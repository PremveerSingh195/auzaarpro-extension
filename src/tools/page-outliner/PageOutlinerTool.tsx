import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Pin,
  PinOff,
  X,
  Check,
  MousePointerClick,
  Copy,
  RotateCcw,
  Power,
  ChevronRight,
  AlertTriangle,
  Layers,
  FileText,
  Search,
  ExternalLink,
} from 'lucide-react';
import { PageOutlinerIcon } from './PageOutlinerIcon';
import { PageOutlinerOverlay } from './PageOutlinerOverlay';
import {
  OutlineConfig,
  OutlineTarget,
  PageStructureReport,
  PageOutlineHeading,
  PageOutlineLandmark,
} from './types';
import {
  TARGET_OPTIONS,
  PRESET_COLORS,
  applyOutlines,
  clearOutlines,
  generateOutlineCss,
  analyzePageStructure,
  scrollToAndHighlightElement,
} from './pageOutlinerEngine';

interface PageOutlinerToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const PageOutlinerTool: React.FC<PageOutlinerToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [activeTab, setActiveTab] = useState<'outliner' | 'structure'>('outliner');

  // Configuration state matching Screenshot 2
  const [config, setConfig] = useState<OutlineConfig>({
    target: 'all',
    customSelector: '',
    color: '#ef4444', // Red default
    opacity: 60, // 60% default
    width: 1, // 1px default
    isActive: true,
  });

  const [isPickingElement, setIsPickingElement] = useState<boolean>(false);
  const [customWidthInput, setCustomWidthInput] = useState<string>('');
  const [isCustomWidthOpen, setIsCustomWidthOpen] = useState<boolean>(false);
  const [copyFeedback, setCopyFeedback] = useState<boolean>(false);
  const colorInputRef = useRef<HTMLInputElement | null>(null);

  // Structure Tree Report state
  const [structureReport, setStructureReport] = useState<PageStructureReport | null>(null);
  const [structureFilter, setStructureFilter] = useState<string>('');
  const [structureSubTab, setStructureSubTab] = useState<'headings' | 'landmarks'>('headings');

  // Real-time CSS injection whenever config changes
  useEffect(() => {
    applyOutlines(config);
    return () => {
      // Don't clear on simple re-renders, but will clean up on unmount
    };
  }, [config]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      clearOutlines();
    };
  }, []);

  // Analyze page structure on load or when switching to structure tab
  const refreshStructure = useCallback(() => {
    try {
      const report = analyzePageStructure();
      setStructureReport(report);
    } catch (err) {
      console.warn('[Auzaar Pro] Page structure analysis error:', err);
    }
  }, []);

  useEffect(() => {
    refreshStructure();
  }, [refreshStructure]);

  // Copy CSS handler
  const handleCopyCss = async () => {
    const css = generateOutlineCss(config);
    try {
      await navigator.clipboard.writeText(css);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 1800);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = css;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 1800);
    }
  };

  // Reset handler
  const handleReset = () => {
    setConfig({
      target: 'all',
      customSelector: '',
      color: '#ef4444',
      opacity: 60,
      width: 1,
      isActive: true,
    });
    setIsCustomWidthOpen(false);
    setCustomWidthInput('');
  };

  // Target picker handler
  const handlePickElement = (selector: string, el: HTMLElement) => {
    setConfig((prev) => ({
      ...prev,
      target: 'custom',
      customSelector: selector,
      isActive: true,
    }));
    setIsPickingElement(false);
    scrollToAndHighlightElement(el, config.color);
  };

  // Filtered structure items
  const filteredHeadings = (structureReport?.headings || []).filter((h) => {
    if (!structureFilter.trim()) return true;
    const q = structureFilter.toLowerCase();
    return h.text.toLowerCase().includes(q) || `h${h.level}`.includes(q);
  });

  const filteredLandmarks = (structureReport?.landmarks || []).filter((l) => {
    if (!structureFilter.trim()) return true;
    const q = structureFilter.toLowerCase();
    return l.tag.toLowerCase().includes(q) || l.label.toLowerCase().includes(q);
  });

  return (
    <>
      {/* 1. Interactive Element Picker Overlay */}
      <PageOutlinerOverlay
        isActive={isPickingElement}
        onPickElement={handlePickElement}
        onCancel={() => setIsPickingElement(false)}
      />

      {/* 2. Floating Page Outliner Tool Panel */}
      <div
        className="auzaar-page-outliner-panel"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          color: '#f8fafc',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          userSelect: 'none',
        }}
      >
        {/* Header matching Screenshot 2 */}
        <div
          data-tool-header="true"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '14px 16px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            cursor: 'grab',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 28,
                height: 28,
                borderRadius: 8,
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid rgba(16, 185, 129, 0.25)',
              }}
            >
              <PageOutlinerIcon size={16} stroke="#10b981" />
            </div>
            <span style={{ fontSize: 15, fontWeight: 600, color: '#f8fafc' }}>
              Page Outliner
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Tab Toggle: Outliner vs Structure */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#1c1d22',
                borderRadius: 6,
                padding: 2,
                marginRight: 4,
                border: '1px solid #282930',
              }}
            >
              <button
                onClick={() => setActiveTab('outliner')}
                style={{
                  padding: '3px 8px',
                  borderRadius: 4,
                  border: 'none',
                  backgroundColor: activeTab === 'outliner' ? '#2b2c34' : 'transparent',
                  color: activeTab === 'outliner' ? '#f8fafc' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Outlines
              </button>
              <button
                onClick={() => {
                  setActiveTab('structure');
                  refreshStructure();
                }}
                style={{
                  padding: '3px 8px',
                  borderRadius: 4,
                  border: 'none',
                  backgroundColor: activeTab === 'structure' ? '#2b2c34' : 'transparent',
                  color: activeTab === 'structure' ? '#f8fafc' : '#94a3b8',
                  fontSize: 11,
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                Structure
              </button>
            </div>

            {onTogglePin && (
              <button
                onClick={onTogglePin}
                title={isPinned ? 'Unpin window' : 'Pin window'}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 28,
                  height: 28,
                  borderRadius: 6,
                  border: 'none',
                  background: isPinned ? 'rgba(99, 102, 241, 0.2)' : 'transparent',
                  color: isPinned ? '#818cf8' : '#94a3b8',
                  cursor: 'pointer',
                }}
              >
                {isPinned ? <PinOff size={15} /> : <Pin size={15} />}
              </button>
            )}
            <button
              onClick={onClose}
              title="Close tool"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 28,
                height: 28,
                borderRadius: 6,
                border: 'none',
                background: 'transparent',
                color: '#94a3b8',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Panel Body Content */}
        {activeTab === 'outliner' ? (
          /* TAB 1: Outliner UI (Exact Match to Screenshot 2) */
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            {/* 1. Target Card */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#18191d',
                border: '1px solid #25262c',
                borderRadius: 14,
                padding: '12px 14px',
                gap: 2,
              }}
            >
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#f8fafc',
                  marginBottom: 6,
                }}
              >
                Target
              </span>

              {/* Target Options List */}
              {TARGET_OPTIONS.map((option) => {
                const isSelected = config.target === option.id;
                return (
                  <div
                    key={option.id}
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        target: option.id,
                        isActive: true,
                      }))
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 8,
                      backgroundColor: isSelected ? '#1f2026' : 'transparent',
                      cursor: 'pointer',
                      transition: 'background-color 0.1s ease',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: isSelected ? 600 : 500,
                          color: isSelected ? '#f1f5f9' : '#cbd5e1',
                        }}
                      >
                        {option.label}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontFamily: 'monospace',
                          color: '#64748b',
                        }}
                      >
                        {option.subtext}
                      </span>
                    </div>

                    {isSelected && <Check size={16} stroke="#3b82f6" strokeWidth={2.5} />}
                  </div>
                );
              })}

              {/* Custom selector status if active */}
              {config.target === 'custom' && config.customSelector && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    borderRadius: 8,
                    backgroundColor: '#1f2026',
                    marginTop: 2,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>
                      Picked Element
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontFamily: 'monospace',
                        color: '#10b981',
                      }}
                    >
                      {config.customSelector}
                    </span>
                  </div>
                  <Check size={16} stroke="#3b82f6" strokeWidth={2.5} />
                </div>
              )}

              {/* Divider */}
              <div
                style={{
                  height: 1,
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  margin: '6px 0',
                }}
              />

              {/* Pick Element Button matching Screenshot 2 */}
              <div
                onClick={() => setIsPickingElement(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 10px',
                  borderRadius: 8,
                  backgroundColor: isPickingElement ? 'rgba(16, 185, 129, 0.15)' : 'transparent',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    backgroundColor: '#26272e',
                    color: isPickingElement ? '#10b981' : '#94a3b8',
                  }}
                >
                  <MousePointerClick size={15} />
                </div>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: isPickingElement ? '#34d399' : '#f1f5f9',
                  }}
                >
                  {isPickingElement ? 'Click any element on page...' : 'Pick element'}
                </span>
              </div>
            </div>

            {/* 2. Styling Card (Color, Opacity, Width) matching Screenshot 2 */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#18191d',
                border: '1px solid #25262c',
                borderRadius: 14,
                padding: '14px 16px',
                gap: 16,
              }}
            >
              {/* Color Row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: '#94a3b8' }}>Color</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {/* Preset Swatches */}
                  {PRESET_COLORS.map((c) => {
                    const isSelected = config.color.toLowerCase() === c.toLowerCase();
                    return (
                      <button
                        key={c}
                        onClick={() =>
                          setConfig((prev) => ({ ...prev, color: c, isActive: true }))
                        }
                        title={c}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          backgroundColor: c,
                          border: isSelected ? '2px solid #ffffff' : 'none',
                          boxShadow: isSelected ? `0 0 10px ${c}` : 'none',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          padding: 0,
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isSelected && <Check size={14} stroke="#ffffff" strokeWidth={3} />}
                      </button>
                    );
                  })}

                  {/* Multi-Color Rainbow Picker Circle */}
                  <button
                    onClick={() => colorInputRef.current?.click()}
                    title="Choose custom color"
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: '50%',
                      background:
                        'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      boxShadow: '0 0 6px rgba(0,0,0,0.5)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  />
                  <input
                    ref={colorInputRef}
                    type="color"
                    value={config.color}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        color: e.target.value,
                        isActive: true,
                      }))
                    }
                    style={{ display: 'none' }}
                  />

                  {/* Custom color dot preview if not in presets */}
                  {!PRESET_COLORS.includes(config.color.toLowerCase()) && (
                    <div
                      title={`Custom: ${config.color}`}
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        backgroundColor: config.color,
                        border: '2px solid #ffffff',
                        boxShadow: `0 0 10px ${config.color}`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Check size={14} stroke="#ffffff" strokeWidth={3} />
                    </div>
                  )}
                </div>
              </div>

              {/* Opacity Row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#94a3b8' }}>
                    Opacity
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#f8fafc',
                      fontFamily: 'monospace',
                    }}
                  >
                    {config.opacity}%
                  </span>
                </div>

                {/* Range Slider */}
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={config.opacity}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      opacity: parseInt(e.target.value, 10),
                      isActive: true,
                    }))
                  }
                  style={{
                    width: '100%',
                    height: 5,
                    borderRadius: 3,
                    appearance: 'none',
                    outline: 'none',
                    backgroundColor: '#2e3039',
                    cursor: 'pointer',
                    accentColor: '#3b82f6',
                  }}
                />
              </div>

              {/* Width Row */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#94a3b8' }}>
                    Width
                  </span>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#f8fafc',
                      fontFamily: 'monospace',
                    }}
                  >
                    {config.width}px
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {/* Preset Pills (1px, 2px, 3px) */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      backgroundColor: '#202126',
                      borderRadius: 8,
                      padding: 2,
                      border: '1px solid #2b2c32',
                    }}
                  >
                    {[1, 2, 3].map((w) => {
                      const isSelected = config.width === w && !isCustomWidthOpen;
                      return (
                        <button
                          key={w}
                          onClick={() => {
                            setIsCustomWidthOpen(false);
                            setConfig((prev) => ({ ...prev, width: w, isActive: true }));
                          }}
                          style={{
                            padding: '6px 14px',
                            borderRadius: 6,
                            border: 'none',
                            backgroundColor: isSelected ? '#33353e' : 'transparent',
                            color: isSelected ? '#f8fafc' : '#94a3b8',
                            fontSize: 12,
                            fontWeight: isSelected ? 600 : 500,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          {w}px
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Width Input or Button */}
                  {isCustomWidthOpen ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        autoFocus
                        placeholder="px"
                        value={customWidthInput}
                        onChange={(e) => setCustomWidthInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const val = parseInt(customWidthInput, 10);
                            if (val > 0) {
                              setConfig((prev) => ({ ...prev, width: val, isActive: true }));
                            }
                            setIsCustomWidthOpen(false);
                          }
                          if (e.key === 'Escape') setIsCustomWidthOpen(false);
                        }}
                        style={{
                          width: '100%',
                          padding: '6px 10px',
                          backgroundColor: '#202126',
                          border: '1px solid #3b82f6',
                          borderRadius: 8,
                          color: '#f8fafc',
                          fontSize: 12,
                          outline: 'none',
                        }}
                      />
                      <button
                        onClick={() => {
                          const val = parseInt(customWidthInput, 10);
                          if (val > 0) {
                            setConfig((prev) => ({ ...prev, width: val, isActive: true }));
                          }
                          setIsCustomWidthOpen(false);
                        }}
                        style={{
                          padding: '6px 10px',
                          backgroundColor: '#3b82f6',
                          border: 'none',
                          borderRadius: 6,
                          color: '#fff',
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        OK
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setCustomWidthInput(String(config.width));
                        setIsCustomWidthOpen(true);
                      }}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 8,
                        backgroundColor: '#202126',
                        border: '1px solid #2b2c32',
                        color:
                          config.width > 3 || isCustomWidthOpen ? '#f8fafc' : '#94a3b8',
                        fontSize: 12,
                        fontWeight: 500,
                        cursor: 'pointer',
                        marginLeft: 'auto',
                      }}
                    >
                      Custom
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: Page Structure & Headings Hierarchy Tree */
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            {/* Health summary banner */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: '#18191d',
                border: '1px solid #25262c',
                borderRadius: 12,
                padding: '12px 14px',
                gap: 8,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <FileText size={15} stroke="#10b981" />
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#f8fafc' }}>
                    Document Structure
                  </span>
                </div>
                <button
                  onClick={refreshStructure}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '3px 8px',
                    borderRadius: 5,
                    backgroundColor: '#26272e',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={11} />
                  <span>Refresh</span>
                </button>
              </div>

              {/* Status & skipped levels warning */}
              {structureReport?.skippedLevelCount ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 10px',
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    borderRadius: 6,
                    color: '#fcd34d',
                    fontSize: 12,
                  }}
                >
                  <AlertTriangle size={14} stroke="#f59e0b" />
                  <span>
                    {structureReport.skippedLevelCount} heading level
                    {structureReport.skippedLevelCount > 1 ? 's' : ''} skipped
                  </span>
                </div>
              ) : structureReport?.missingH1 ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 10px',
                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: 6,
                    color: '#f87171',
                    fontSize: 12,
                  }}
                >
                  <AlertTriangle size={14} stroke="#ef4444" />
                  <span>Missing top-level &lt;h1&gt; heading</span>
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '6px 10px',
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                    borderRadius: 6,
                    color: '#34d399',
                    fontSize: 12,
                  }}
                >
                  <Check size={14} stroke="#10b981" />
                  <span>Hierarchy correctly structured</span>
                </div>
              )}

              {/* Counts pills by heading level */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                {[1, 2, 3, 4, 5, 6].map((lvl) => {
                  const count = structureReport?.headingCountByLevel[lvl] || 0;
                  return (
                    <span
                      key={lvl}
                      style={{
                        padding: '2px 7px',
                        backgroundColor: count > 0 ? '#26272e' : '#1c1d22',
                        color: count > 0 ? '#e2e8f0' : '#64748b',
                        borderRadius: 4,
                        fontSize: 11,
                        fontFamily: 'monospace',
                      }}
                    >
                      H{lvl}: {count}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Structure Sub-Tabs: Headings vs Landmarks */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: '#18191d',
                borderRadius: 8,
                padding: 3,
                border: '1px solid #25262c',
              }}
            >
              <button
                onClick={() => setStructureSubTab('headings')}
                style={{
                  flex: 1,
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor:
                    structureSubTab === 'headings' ? '#252730' : 'transparent',
                  color: structureSubTab === 'headings' ? '#f8fafc' : '#94a3b8',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Headings ({structureReport?.totalHeadings || 0})
              </button>
              <button
                onClick={() => setStructureSubTab('landmarks')}
                style={{
                  flex: 1,
                  padding: '6px 12px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor:
                    structureSubTab === 'landmarks' ? '#252730' : 'transparent',
                  color: structureSubTab === 'landmarks' ? '#f8fafc' : '#94a3b8',
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Landmarks ({structureReport?.totalLandmarks || 0})
              </button>
            </div>

            {/* Search filter input */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 10px',
                backgroundColor: '#18191d',
                border: '1px solid #25262c',
                borderRadius: 8,
              }}
            >
              <Search size={14} stroke="#64748b" />
              <input
                type="text"
                placeholder={`Search ${structureSubTab}...`}
                value={structureFilter}
                onChange={(e) => setStructureFilter(e.target.value)}
                style={{
                  flex: 1,
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: '#f8fafc',
                  fontSize: 12,
                  outline: 'none',
                }}
              />
              {structureFilter && (
                <button
                  onClick={() => setStructureFilter('')}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* List */}
            {structureSubTab === 'headings' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {filteredHeadings.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: 24,
                      color: '#64748b',
                      fontSize: 13,
                    }}
                  >
                    No headings found
                  </div>
                ) : (
                  filteredHeadings.map((h) => (
                    <div
                      key={h.id}
                      onClick={() => scrollToAndHighlightElement(h.element, config.color)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        marginLeft: `${(h.level - 1) * 12}px`,
                        borderRadius: 6,
                        backgroundColor: '#1a1b20',
                        borderLeft: `2px solid ${
                          h.level === 1
                            ? '#6366f1'
                            : h.level === 2
                            ? '#3b82f6'
                            : h.level === 3
                            ? '#10b981'
                            : '#f59e0b'
                        }`,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            fontFamily: 'monospace',
                            color:
                              h.level === 1
                                ? '#818cf8'
                                : h.level === 2
                                ? '#60a5fa'
                                : h.level === 3
                                ? '#34d399'
                                : '#fbbf24',
                            flexShrink: 0,
                          }}
                        >
                          H{h.level}
                        </span>

                        <span
                          style={{
                            fontSize: 12,
                            color: '#e2e8f0',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {h.text}
                        </span>
                      </div>

                      {h.isSkipped && (
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            color: '#f59e0b',
                            backgroundColor: 'rgba(245, 158, 11, 0.15)',
                            padding: '2px 5px',
                            borderRadius: 4,
                            flexShrink: 0,
                            marginLeft: 6,
                          }}
                        >
                          Skipped H{h.skippedFrom ? h.skippedFrom + 1 : ''}
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {filteredLandmarks.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: 24,
                      color: '#64748b',
                      fontSize: 13,
                    }}
                  >
                    No landmarks found
                  </div>
                ) : (
                  filteredLandmarks.map((l) => (
                    <div
                      key={l.id}
                      onClick={() => scrollToAndHighlightElement(l.element, config.color)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 6,
                        backgroundColor: '#1a1b20',
                        cursor: 'pointer',
                        border: '1px solid #282930',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 600,
                            fontFamily: 'monospace',
                            color: '#38bdf8',
                            backgroundColor: 'rgba(56, 189, 248, 0.12)',
                            padding: '2px 6px',
                            borderRadius: 4,
                          }}
                        >
                          &lt;{l.tag}&gt;
                        </span>
                        <span style={{ fontSize: 12, color: '#f1f5f9' }}>{l.label}</span>
                      </div>

                      <span style={{ fontSize: 10, color: '#64748b', fontFamily: 'monospace' }}>
                        {l.selector}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Action Bar (Footer matching Screenshot 2) */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            backgroundColor: '#16171a',
            gap: 8,
          }}
        >
          {/* Active Button */}
          <button
            onClick={() =>
              setConfig((prev) => ({
                ...prev,
                isActive: !prev.isActive,
              }))
            }
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 8,
              backgroundColor: config.isActive ? 'rgba(16, 185, 129, 0.18)' : '#23242a',
              border: config.isActive ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid #32333b',
              color: config.isActive ? '#34d399' : '#94a3b8',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <Power size={13} stroke={config.isActive ? '#10b981' : '#94a3b8'} />
            <span>Active</span>
          </button>

          {/* Copy CSS Button */}
          <button
            onClick={handleCopyCss}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 8,
              backgroundColor: '#23242a',
              border: '1px solid #32333b',
              color: copyFeedback ? '#34d399' : '#e2e8f0',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            {copyFeedback ? <Check size={13} /> : <Copy size={13} />}
            <span>{copyFeedback ? 'Copied!' : 'Copy CSS'}</span>
          </button>

          {/* Reset Button */}
          <button
            onClick={handleReset}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 8,
              backgroundColor: '#23242a',
              border: '1px solid #32333b',
              color: '#94a3b8',
              fontSize: 12,
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </>
  );
};
