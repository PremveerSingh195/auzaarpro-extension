import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Pin,
  PinOff,
  X,
  Plus,
  Copy,
  Pencil,
  Trash2,
  RotateCcw,
  Eye,
  EyeOff,
  ChevronDown,
  Check,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { DeleteElementIcon } from './DeleteElementIcon';
import { DeleteElementOverlay } from './DeleteElementOverlay';
import { DeletedElement, DeletePreset } from './types';
import {
  deleteElementFromDom,
  restoreSingleElement,
  toggleElementVisibility,
  restoreAllElements,
  loadPresets,
  savePresets,
  loadActivePresetId,
  saveActivePresetId,
  loadSavedDeletedElements,
  saveDeletedElementsToStorage,
} from './deleteElementEngine';

interface DeleteElementToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

export const DeleteElementTool: React.FC<DeleteElementToolProps> = ({
  onClose,
  isPinned = false,
  onTogglePin,
}) => {
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [deletedElements, setDeletedElements] = useState<DeletedElement[]>([]);
  const [presets, setPresets] = useState<DeletePreset[]>([]);
  const [activePresetId, setActivePresetId] = useState<string>('default');
  const [isPresetDropdownOpen, setIsPresetDropdownOpen] = useState<boolean>(false);
  const [isCreatingPreset, setIsCreatingPreset] = useState<boolean>(false);
  const [isRenamingPreset, setIsRenamingPreset] = useState<boolean>(false);
  const [presetNameInput, setPresetNameInput] = useState<string>('');

  const dropdownRef = useRef<HTMLDivElement | null>(null);

  // Load presets on mount
  useEffect(() => {
    Promise.all([loadPresets(), loadActivePresetId()]).then(([loadedPresets, activeId]) => {
      setPresets(loadedPresets);
      const found = loadedPresets.find((p) => p.id === activeId);
      if (found) {
        setActivePresetId(found.id);
      } else if (loadedPresets[0]) {
        setActivePresetId(loadedPresets[0].id);
      }
    });
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsPresetDropdownOpen(false);
      }
    };
    if (isPresetDropdownOpen) {
      window.addEventListener('mousedown', handleClickOutside);
      return () => window.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isPresetDropdownOpen]);

  // Current active preset object
  const currentPreset = presets.find((p) => p.id === activePresetId) || {
    id: 'default',
    name: 'Default',
    items: [],
    createdAt: Date.now(),
  };

  // Sync current deleted elements with active preset
  const updateElementsList = (newList: DeletedElement[]) => {
    setDeletedElements(newList);

    // Also update in current preset
    setPresets((prev) => {
      const nextPresets = prev.map((p) =>
        p.id === activePresetId ? { ...p, items: newList } : p
      );
      savePresets(nextPresets);
      return nextPresets;
    });

    saveDeletedElementsToStorage(newList);
  };

  // Handler when user clicks an element on the webpage
  const handleDeleteElement = useCallback(
    (el: HTMLElement) => {
      try {
        const item = deleteElementFromDom(el);
        setDeletedElements((prev) => {
          const next = [item, ...prev];
          updateElementsList(next);
          return next;
        });
      } catch (err) {
        console.warn('[Auzaar Pro] Delete element error:', err);
      }
    },
    [activePresetId]
  );

  // Undo / restore a single element
  const handleRestoreSingle = (item: DeletedElement) => {
    restoreSingleElement(item);
    const filtered = deletedElements.filter((d) => d.id !== item.id);
    updateElementsList(filtered);
  };

  // Undo the most recently removed element
  const handleUndoLast = () => {
    if (deletedElements.length === 0) return;
    const [lastDeleted, ...remaining] = deletedElements;
    restoreSingleElement(lastDeleted);
    updateElementsList(remaining);
  };

  // Restore all removed elements
  const handleRestoreAll = () => {
    if (deletedElements.length === 0) return;
    restoreAllElements(deletedElements);
    updateElementsList([]);
  };

  // Toggle preview visibility (eye button)
  const handleToggleVisibility = (item: DeletedElement) => {
    const newHiddenState = !item.isHidden;
    toggleElementVisibility(item, newHiddenState);

    const updated = deletedElements.map((d) =>
      d.id === item.id ? { ...d, isHidden: newHiddenState } : d
    );
    updateElementsList(updated);
  };

  // Preset operations
  const handleSelectPreset = (preset: DeletePreset) => {
    // If switching presets, restore current DOM elements first
    restoreAllElements(deletedElements);

    setActivePresetId(preset.id);
    saveActivePresetId(preset.id);
    setDeletedElements(preset.items || []);
    setIsPresetDropdownOpen(false);
  };

  const handleCreateNewPreset = () => {
    if (!presetNameInput.trim()) {
      setIsCreatingPreset(false);
      return;
    }
    const newPreset: DeletePreset = {
      id: `preset_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: presetNameInput.trim(),
      items: [],
      createdAt: Date.now(),
    };
    const nextPresets = [...presets, newPreset];
    setPresets(nextPresets);
    savePresets(nextPresets);
    handleSelectPreset(newPreset);
    setPresetNameInput('');
    setIsCreatingPreset(false);
  };

  const handleDuplicateCurrentPreset = () => {
    const duplicated: DeletePreset = {
      id: `preset_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: `${currentPreset.name} Copy`,
      items: [...currentPreset.items],
      createdAt: Date.now(),
    };
    const nextPresets = [...presets, duplicated];
    setPresets(nextPresets);
    savePresets(nextPresets);
    setActivePresetId(duplicated.id);
    saveActivePresetId(duplicated.id);
  };

  const handleRenameCurrentPreset = () => {
    if (!presetNameInput.trim()) {
      setIsRenamingPreset(false);
      return;
    }
    const nextPresets = presets.map((p) =>
      p.id === activePresetId ? { ...p, name: presetNameInput.trim() } : p
    );
    setPresets(nextPresets);
    savePresets(nextPresets);
    setIsRenamingPreset(false);
    setPresetNameInput('');
  };

  const handleDeleteCurrentPreset = () => {
    if (activePresetId === 'default' || presets.length <= 1) return;
    restoreAllElements(deletedElements);
    const nextPresets = presets.filter((p) => p.id !== activePresetId);
    setPresets(nextPresets);
    savePresets(nextPresets);
    const fallback = nextPresets[0] || {
      id: 'default',
      name: 'Default',
      items: [],
      createdAt: Date.now(),
    };
    setActivePresetId(fallback.id);
    saveActivePresetId(fallback.id);
    setDeletedElements(fallback.items || []);
  };

  return (
    <>
      {/* 1. Selection & Click-to-Delete Overlay (rendered in Shadow Root) */}
      <DeleteElementOverlay
        isActive={true}
        isPaused={isPaused}
        onDeleteElement={handleDeleteElement}
        onCancel={() => setIsPaused(true)}
      />

      {/* 2. Floating Delete Element Tool Panel */}
      <div
        className="auzaar-delete-element-panel"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          color: '#f8fafc',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          userSelect: 'none',
        }}
      >
        {/* Header matching Auzaar Pro standard floating panel */}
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
                backgroundColor: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
              }}
            >
              <DeleteElementIcon size={16} stroke="#ef4444" />
            </div>
            <span style={{ fontSize: 15, fontWeight: 600, color: '#f8fafc' }}>
              Delete Element
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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
                  transition: 'all 0.15s ease',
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
                transition: 'all 0.15s ease',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Panel Body Content */}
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
          {/* Status Banner */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 14px',
              backgroundColor: '#1b1c20',
              border: '1px solid #28292f',
              borderRadius: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: isPaused ? '#f59e0b' : '#ef4444',
                  boxShadow: isPaused
                    ? '0 0 8px rgba(245, 158, 11, 0.6)'
                    : '0 0 10px rgba(239, 68, 68, 0.8)',
                  flexShrink: 0,
                  transition: 'all 0.2s ease',
                }}
              />
              <span style={{ fontSize: 13, fontWeight: 500, color: '#f1f5f9' }}>
                {isPaused ? 'Selection paused' : 'Click any element to remove it'}
              </span>
            </div>

            <button
              onClick={() => setIsPaused((prev) => !prev)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                padding: '5px 12px',
                borderRadius: 20,
                backgroundColor: isPaused ? 'rgba(239, 68, 68, 0.18)' : '#28292f',
                border: isPaused ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid #36373e',
                color: isPaused ? '#f87171' : '#e2e8f0',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <span
                style={{
                  fontFamily: 'monospace',
                  fontSize: 11,
                  opacity: 0.8,
                  fontWeight: 600,
                }}
              >
                x²
              </span>
              <span>{isPaused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>

          {/* Preset Section */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: '#94a3b8' }}>Preset</span>

            {isCreatingPreset ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="text"
                  autoFocus
                  placeholder="New preset name..."
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateNewPreset();
                    if (e.key === 'Escape') setIsCreatingPreset(false);
                  }}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    backgroundColor: '#1c1d21',
                    border: '1px solid #3b82f6',
                    borderRadius: 8,
                    color: '#f8fafc',
                    fontSize: 13,
                    outline: 'none',
                  }}
                />
                <button
                  onClick={handleCreateNewPreset}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    backgroundColor: '#3b82f6',
                    border: 'none',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Save
                </button>
                <button
                  onClick={() => setIsCreatingPreset(false)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    backgroundColor: '#28292f',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : isRenamingPreset ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="text"
                  autoFocus
                  placeholder="Preset name..."
                  value={presetNameInput}
                  onChange={(e) => setPresetNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRenameCurrentPreset();
                    if (e.key === 'Escape') setIsRenamingPreset(false);
                  }}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    backgroundColor: '#1c1d21',
                    border: '1px solid #3b82f6',
                    borderRadius: 8,
                    color: '#f8fafc',
                    fontSize: 13,
                    outline: 'none',
                  }}
                />
                <button
                  onClick={handleRenameCurrentPreset}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    backgroundColor: '#3b82f6',
                    border: 'none',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Save
                </button>
                <button
                  onClick={() => setIsRenamingPreset(false)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    backgroundColor: '#28292f',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* Preset Dropdown */}
                <div ref={dropdownRef} style={{ position: 'relative', flex: 1 }}>
                  <button
                    onClick={() => setIsPresetDropdownOpen((prev) => !prev)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      backgroundColor: '#1c1d21',
                      border: '1px solid #2a2b30',
                      borderRadius: 8,
                      color: '#f8fafc',
                      fontSize: 13,
                      fontWeight: 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span>
                      {currentPreset.name} ({currentPreset.items.length})
                    </span>
                    <ChevronDown size={15} style={{ opacity: 0.7 }} />
                  </button>

                  {/* Dropdown Menu */}
                  {isPresetDropdownOpen && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 4px)',
                        left: 0,
                        right: 0,
                        backgroundColor: '#1a1b1f',
                        border: '1px solid #2f3037',
                        borderRadius: 8,
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.6)',
                        zIndex: 100,
                        overflow: 'hidden',
                      }}
                    >
                      {presets.map((p) => {
                        const isSelected = p.id === activePresetId;
                        return (
                          <div
                            key={p.id}
                            onClick={() => handleSelectPreset(p)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '9px 12px',
                              backgroundColor: isSelected
                                ? 'rgba(239, 68, 68, 0.15)'
                                : 'transparent',
                              color: isSelected ? '#f87171' : '#e2e8f0',
                              fontSize: 13,
                              cursor: 'pointer',
                              borderBottom: '1px solid rgba(255, 255, 255, 0.04)',
                            }}
                          >
                            <span>
                              {p.name} ({p.items.length})
                            </span>
                            {isSelected && <Check size={14} stroke="#ef4444" />}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Preset Action Buttons matching Image 2 */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    onClick={() => {
                      setPresetNameInput('');
                      setIsCreatingPreset(true);
                    }}
                    title="New preset"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: '#202126',
                      border: '1px solid #2b2c32',
                      color: '#94a3b8',
                      cursor: 'pointer',
                    }}
                  >
                    <Plus size={15} />
                  </button>

                  <button
                    onClick={handleDuplicateCurrentPreset}
                    title="Duplicate preset"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: '#202126',
                      border: '1px solid #2b2c32',
                      color: '#94a3b8',
                      cursor: 'pointer',
                    }}
                  >
                    <Copy size={14} />
                  </button>

                  <button
                    onClick={() => {
                      setPresetNameInput(currentPreset.name);
                      setIsRenamingPreset(true);
                    }}
                    title="Rename preset"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: '#202126',
                      border: '1px solid #2b2c32',
                      color: '#94a3b8',
                      cursor: 'pointer',
                    }}
                  >
                    <Pencil size={14} />
                  </button>

                  <button
                    onClick={handleDeleteCurrentPreset}
                    disabled={activePresetId === 'default'}
                    title={
                      activePresetId === 'default'
                        ? 'Cannot delete default preset'
                        : 'Delete preset'
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      backgroundColor: '#202126',
                      border: '1px solid #2b2c32',
                      color: activePresetId === 'default' ? '#475569' : '#94a3b8',
                      cursor: activePresetId === 'default' ? 'not-allowed' : 'pointer',
                      opacity: activePresetId === 'default' ? 0.5 : 1,
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Removed Section matching Images 2 and 3 */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#18191d',
              border: '1px solid #25262c',
              borderRadius: 14,
              padding: 14,
              gap: 12,
            }}
          >
            {/* Header: Removed count + Undo last + Restore all */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#f8fafc' }}>
                  Removed
                </span>
                <span style={{ fontSize: 13, fontWeight: 500, color: '#64748b' }}>
                  {deletedElements.length}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {/* Undo last item button */}
                <button
                  onClick={handleUndoLast}
                  disabled={deletedElements.length === 0}
                  title="Undo last removal"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 30,
                    height: 30,
                    borderRadius: 8,
                    backgroundColor: '#202126',
                    border: '1px solid #2b2c32',
                    color: deletedElements.length === 0 ? '#475569' : '#e2e8f0',
                    cursor: deletedElements.length === 0 ? 'not-allowed' : 'pointer',
                    opacity: deletedElements.length === 0 ? 0.5 : 1,
                  }}
                >
                  <RotateCcw size={14} />
                </button>

                {/* Restore all button */}
                <button
                  onClick={handleRestoreAll}
                  disabled={deletedElements.length === 0}
                  title="Restore all removed elements"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 12px',
                    borderRadius: 8,
                    backgroundColor: '#202126',
                    border: '1px solid #2b2c32',
                    color: deletedElements.length === 0 ? '#475569' : '#e2e8f0',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: deletedElements.length === 0 ? 'not-allowed' : 'pointer',
                    opacity: deletedElements.length === 0 ? 0.5 : 1,
                  }}
                >
                  <RotateCw size={13} style={{ transform: 'rotate(-45deg)' }} />
                  <span>Restore all</span>
                </button>
              </div>
            </div>

            {/* List Body */}
            {deletedElements.length === 0 ? (
              /* Empty state matching Image 2 */
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '36px 16px',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    backgroundColor: 'rgba(255, 255, 255, 0.03)',
                    color: '#64748b',
                  }}
                >
                  <Sparkles size={22} strokeWidth={1.5} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 500, color: '#94a3b8' }}>
                  Nothing removed yet
                </span>
              </div>
            ) : (
              /* Items list matching Image 3 */
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  maxHeight: 260,
                  overflowY: 'auto',
                }}
              >
                {deletedElements.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      backgroundColor: '#1f2025',
                      border: '1px solid #2c2d34',
                      borderRadius: 10,
                      gap: 10,
                    }}
                  >
                    {/* Left: Icon + Tag/Selector info */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        minWidth: 0,
                        flex: 1,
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
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                          flexShrink: 0,
                        }}
                      >
                        <DeleteElementIcon size={14} stroke="#ef4444" />
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 600,
                            color: '#f1f5f9',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.displayText}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            color: '#64748b',
                            fontFamily: 'monospace',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.displaySelector}
                        </span>
                      </div>
                    </div>

                    {/* Right: Visibility Eye toggle + Restore button */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {/* Visibility eye toggle */}
                      <button
                        onClick={() => handleToggleVisibility(item)}
                        title={item.isHidden ? 'Preview element' : 'Hide element'}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          backgroundColor: '#26272e',
                          border: 'none',
                          color: item.isHidden ? '#94a3b8' : '#f87171',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {item.isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>

                      {/* Restore single element button */}
                      <button
                        onClick={() => handleRestoreSingle(item)}
                        title="Restore element"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 28,
                          height: 28,
                          borderRadius: 6,
                          backgroundColor: '#26272e',
                          border: 'none',
                          color: '#94a3b8',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <RotateCcw size={14} />
                      </button>
                    </div>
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
