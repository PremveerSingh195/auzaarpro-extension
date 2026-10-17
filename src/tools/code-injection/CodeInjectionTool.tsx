import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Pin,
  PinOff,
  Play,
  Save,
  Check,
  Trash2,
  Code,
  Type,
  FileCode,
  RotateCcw,
} from 'lucide-react';
import { CodeInjectionIcon } from './CodeInjectionIcon';
import { CodeSnippet, InjectionType } from './types';
import {
  getDomainKey,
  injectJavaScript,
  injectCss,
  injectHtml,
  loadDomainDraft,
  saveDomainDraft,
  loadSavedSnippets,
  saveSnippet,
  deleteSnippet,
} from './codeEngine';

interface CodeInjectionToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const CodeInjectionTool: React.FC<CodeInjectionToolProps> = ({
  onClose,
  isPinned,
  onTogglePin,
}) => {
  const currentDomain = useMemo(() => getDomainKey(), []);

  const [activeTab, setActiveTab] = useState<InjectionType>('javascript');
  const [code, setCode] = useState<string>(() => loadDomainDraft(currentDomain, 'javascript'));
  const [appliedFeedback, setAppliedFeedback] = useState<string | null>(null);

  const [savedSnippets, setSavedSnippets] = useState<CodeSnippet[]>(() => loadSavedSnippets());
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [snippetName, setSnippetName] = useState<string>('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Switch tab and load corresponding draft
  const handleTabChange = (type: InjectionType) => {
    // Save previous draft first
    saveDomainDraft(currentDomain, activeTab, code);
    setActiveTab(type);
    const draft = loadDomainDraft(currentDomain, type);
    setCode(draft);
  };

  // Auto-save draft on change
  const handleCodeChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextCode = e.target.value;
    setCode(nextCode);
    saveDomainDraft(currentDomain, activeTab, nextCode);
  };

  // Run injection
  const handleApply = (customCode?: string, customType?: InjectionType) => {
    const targetCode = customCode !== undefined ? customCode : code;
    const targetType = customType !== undefined ? customType : activeTab;

    let res: { success: boolean; error?: string } = { success: false };

    if (targetType === 'javascript') {
      res = injectJavaScript(targetCode);
    } else if (targetType === 'css') {
      res = injectCss(targetCode, currentDomain);
    } else if (targetType === 'html') {
      res = injectHtml(targetCode, currentDomain);
    }

    if (res.success) {
      setAppliedFeedback('Applied');
      setTimeout(() => setAppliedFeedback(null), 1600);
    } else {
      setAppliedFeedback('Failed');
      setTimeout(() => setAppliedFeedback(null), 2000);
    }
  };

  // Start snippet save flow
  const handleStartSave = () => {
    const defaultName = `${activeTab.toUpperCase()} Snippet (${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })})`;
    setSnippetName(defaultName);
    setIsSaving(true);
  };

  const handleConfirmSave = () => {
    if (!snippetName.trim()) return;
    const created = saveSnippet({
      name: snippetName.trim(),
      type: activeTab,
      code,
      domain: currentDomain,
    });
    setSavedSnippets((prev) => [created, ...prev]);
    setIsSaving(false);
    setSnippetName('');
  };

  const handleDeleteSnippet = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteSnippet(id);
    setSavedSnippets((prev) => prev.filter((s) => s.id !== id));
  };

  const handleLoadSnippet = (s: CodeSnippet) => {
    setActiveTab(s.type);
    setCode(s.code);
    saveDomainDraft(currentDomain, s.type, s.code);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: '#141518',
        color: '#f8fafc',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        userSelect: 'none',
        overflow: 'hidden',
      }}
    >
      {/* 1. Header */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 16px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          flexShrink: 0,
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <CodeInjectionIcon size={18} color="#f97316" strokeWidth={2.2} />
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: '#f1f5f9',
              letterSpacing: '-0.01em',
            }}
          >
            Code Injection
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin tool' : 'Pin tool'}
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                background: isPinned ? 'rgba(249, 115, 22, 0.15)' : 'transparent',
                border: 'none',
                color: isPinned ? '#f97316' : '#94a3b8',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
            >
              {isPinned ? <PinOff size={14} /> : <Pin size={14} />}
            </button>
          )}

          <button
            onClick={onClose}
            title="Close"
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              background: 'transparent',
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

      {/* 2. Scrollable Content */}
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
        {/* 2.1 Tab Selector & Domain Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          {/* Tabs Pill Group */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: '#191a1e',
              padding: '3px',
              borderRadius: 20,
              border: '1px solid rgba(255, 255, 255, 0.06)',
            }}
          >
            {/* JavaScript Tab */}
            <button
              onClick={() => handleTabChange('javascript')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 16,
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                border:
                  activeTab === 'javascript'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid transparent',
                background: activeTab === 'javascript' ? '#2a2b30' : 'transparent',
                color: activeTab === 'javascript' ? '#ffffff' : '#94a3b8',
                transition: 'all 0.15s ease',
              }}
            >
              <FileCode size={13} color={activeTab === 'javascript' ? '#f59e0b' : '#94a3b8'} />
              <span>JavaScript</span>
            </button>

            {/* CSS Tab */}
            <button
              onClick={() => handleTabChange('css')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 16,
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                border:
                  activeTab === 'css'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid transparent',
                background: activeTab === 'css' ? '#2a2b30' : 'transparent',
                color: activeTab === 'css' ? '#ffffff' : '#94a3b8',
                transition: 'all 0.15s ease',
              }}
            >
              <Type size={13} color={activeTab === 'css' ? '#38bdf8' : '#94a3b8'} />
              <span>CSS</span>
            </button>

            {/* HTML Tab */}
            <button
              onClick={() => handleTabChange('html')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '6px 12px',
                borderRadius: 16,
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                border:
                  activeTab === 'html'
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid transparent',
                background: activeTab === 'html' ? '#2a2b30' : 'transparent',
                color: activeTab === 'html' ? '#ffffff' : '#94a3b8',
                transition: 'all 0.15s ease',
              }}
            >
              <Code size={13} color={activeTab === 'html' ? '#ef4444' : '#94a3b8'} />
              <span>HTML</span>
            </button>
          </div>

          {/* Current Domain Indicator */}
          <span
            style={{
              fontSize: 12,
              color: '#64748b',
              maxWidth: 120,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={currentDomain}
          >
            {currentDomain}
          </span>
        </div>

        {/* 2.2 Monospace Code Editor Textarea */}
        <div
          style={{
            position: 'relative',
            background: '#191a1e',
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.08)',
            overflow: 'hidden',
            boxShadow: 'inset 0 1px 4px rgba(0, 0, 0, 0.4)',
          }}
        >
          <textarea
            ref={textareaRef}
            value={code}
            onChange={handleCodeChange}
            spellCheck={false}
            rows={7}
            style={{
              width: '100%',
              minHeight: 140,
              boxSizing: 'border-box',
              background: 'transparent',
              border: 'none',
              outline: 'none',
              padding: '12px 14px',
              fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, Monaco, Consolas, monospace",
              fontSize: 12,
              lineHeight: 1.6,
              color: '#cbd5e1',
              resize: 'vertical',
            }}
          />
        </div>

        {/* 2.3 Actions Row: Apply & Save snippet */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Apply button */}
          <button
            onClick={() => handleApply()}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 16px',
              borderRadius: 20,
              background: appliedFeedback === 'Applied' ? '#10b981' : '#2a2b30',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              color: '#f8fafc',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (!appliedFeedback) {
                e.currentTarget.style.background = '#32343a';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)';
              }
            }}
            onMouseLeave={(e) => {
              if (!appliedFeedback) {
                e.currentTarget.style.background = '#2a2b30';
                e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.12)';
              }
            }}
          >
            {appliedFeedback === 'Applied' ? (
              <Check size={13} color="#ffffff" strokeWidth={2.5} />
            ) : (
              <Play size={12} fill="#cbd5e1" color="#cbd5e1" />
            )}
            <span>{appliedFeedback || 'Apply'}</span>
          </button>

          {/* Save snippet button */}
          <button
            onClick={handleStartSave}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '7px 14px',
              borderRadius: 20,
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: '#94a3b8',
              fontSize: 12,
              fontWeight: 500,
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
            <Save size={13} />
            <span>Save snippet</span>
          </button>
        </div>

        {/* 2.4 Save Modal / Inline Prompt */}
        {isSaving && (
          <div
            style={{
              background: '#191a1e',
              borderRadius: 12,
              border: '1px solid rgba(249, 115, 22, 0.3)',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              animation: 'auzaar-slide-in 0.15s ease',
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: '#f1f5f9' }}>
              Save Snippet Name
            </span>
            <input
              type="text"
              value={snippetName}
              onChange={(e) => setSnippetName(e.target.value)}
              placeholder="e.g. Dark Theme Tweak"
              autoFocus
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '6px 10px',
                borderRadius: 8,
                background: '#141518',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                color: '#f8fafc',
                fontSize: 12,
                outline: 'none',
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmSave();
                if (e.key === 'Escape') setIsSaving(false);
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              <button
                onClick={() => setIsSaving(false)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSave}
                style={{
                  padding: '5px 12px',
                  borderRadius: 6,
                  background: '#f97316',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Save
              </button>
            </div>
          </div>
        )}

        {/* 2.5 Saved Snippets Card */}
        <div
          style={{
            background: '#191a1e',
            borderRadius: 12,
            border: '1px solid rgba(255, 255, 255, 0.07)',
            padding: '14px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            minHeight: 130,
          }}
        >
          {/* Header */}
          <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>
            Saved snippets · {savedSnippets.length}
          </span>

          {/* Empty State matching Screenshot 2 */}
          {savedSnippets.length === 0 ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '24px 0',
                gap: 10,
              }}
            >
              <Save size={24} color="#475569" strokeWidth={1.75} />
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#94a3b8',
                }}
              >
                No saved snippets yet
              </span>
            </div>
          ) : (
            /* Snippets List */
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {savedSnippets.map((s) => {
                const badgeColor =
                  s.type === 'javascript'
                    ? '#f59e0b'
                    : s.type === 'css'
                    ? '#38bdf8'
                    : '#ef4444';
                return (
                  <div
                    key={s.id}
                    onClick={() => handleLoadSnippet(s)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: '#141518',
                      border: '1px solid rgba(255, 255, 255, 0.05)',
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.16)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.05)';
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: `${badgeColor}22`,
                          color: badgeColor,
                          border: `1px solid ${badgeColor}44`,
                        }}
                      >
                        {s.type === 'javascript'
                          ? 'JS'
                          : s.type === 'css'
                          ? 'CSS'
                          : 'HTML'}
                      </span>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 500,
                          color: '#f1f5f9',
                          maxWidth: 160,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {s.name}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApply(s.code, s.type);
                        }}
                        title="Run this snippet"
                        style={{
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: 'rgba(255, 255, 255, 0.06)',
                          border: 'none',
                          color: '#e2e8f0',
                          fontSize: 11,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <Play size={10} fill="#e2e8f0" />
                        <span>Run</span>
                      </button>

                      <button
                        onClick={(e) => handleDeleteSnippet(s.id, e)}
                        title="Delete snippet"
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: 5,
                          background: 'transparent',
                          border: 'none',
                          color: '#64748b',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                        onMouseLeave={(e) => (e.currentTarget.style.color = '#64748b')}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
