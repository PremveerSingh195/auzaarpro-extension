import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  Check,
  Plus,
} from 'lucide-react';
import { DeviceDef, DeviceCategory } from './types';

interface AddDeviceModalProps {
  allDevices: DeviceDef[];
  activeDeviceIds: string[];
  onToggleDevice: (device: DeviceDef) => void;
  onAddCustomDevice: (device: DeviceDef) => void;
  onClose: () => void;
}

export const AddDeviceModal: React.FC<AddDeviceModalProps> = ({
  allDevices,
  activeDeviceIds,
  onToggleDevice,
  onAddCustomDevice,
  onClose,
}) => {
  const [search, setSearch] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<DeviceCategory | 'all'>('all');

  // Custom device inputs
  const [customName, setCustomName] = useState<string>('');
  const [customWidth, setCustomWidth] = useState<string>('');
  const [customHeight, setCustomHeight] = useState<string>('');

  // Category Icon helper
  const getCategoryIcon = (cat: DeviceCategory) => {
    switch (cat) {
      case 'mobile':
        return <Smartphone size={15} strokeWidth={1.8} style={{ color: '#94a3b8' }} />;
      case 'tablet':
        return <Tablet size={15} strokeWidth={1.8} style={{ color: '#94a3b8' }} />;
      case 'laptop':
        return <Laptop size={15} strokeWidth={1.8} style={{ color: '#94a3b8' }} />;
      case 'desktop':
        return <Monitor size={15} strokeWidth={1.8} style={{ color: '#94a3b8' }} />;
    }
  };

  // Filtered devices
  const filteredDevices = useMemo(() => {
    return allDevices.filter((dev) => {
      const matchesCategory = selectedCategory === 'all' || dev.category === selectedCategory;
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        dev.name.toLowerCase().includes(query) ||
        `${dev.width}x${dev.height}`.includes(query) ||
        `${dev.width}×${dev.height}`.includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [allDevices, selectedCategory, search]);

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseInt(customWidth, 10);
    const h = parseInt(customHeight, 10);
    if (!customName.trim() || isNaN(w) || isNaN(h) || w <= 0 || h <= 0) return;

    let cat: DeviceCategory = 'mobile';
    if (w >= 1200) cat = 'desktop';
    else if (w >= 1000) cat = 'laptop';
    else if (w >= 600) cat = 'tablet';

    const newDevice: DeviceDef = {
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      category: cat,
      width: w,
      height: h,
      isCustom: true,
    };

    onAddCustomDevice(newDevice);
    setCustomName('');
    setCustomWidth('');
    setCustomHeight('');
  };

  return (
    <div
      onClick={onClose}
      onMouseDown={(e) => e.stopPropagation()}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2147483647,
        background: 'rgba(0, 0, 0, 0.65)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        color: '#f8fafc',
        userSelect: 'none',
        padding: 20,
        boxSizing: 'border-box',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 440,
          maxWidth: '100%',
          maxHeight: '90vh',
          background: '#161822',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: 16,
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.05)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          animation: 'fadeIn 0.15s ease',
        }}
      >
        {/* 1. Header (Title, Subtitle, Close X) */}
        <div
          style={{
            padding: '16px 20px 14px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#f8fafc' }}>
              Add devices
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#94a3b8' }}>
              Click to add or remove — you can pick several.
            </p>
          </div>
          <button
            onClick={onClose}
            title="Close"
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: 'none',
              color: '#94a3b8',
              borderRadius: 8,
              width: 28,
              height: 28,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.12)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.color = '#94a3b8';
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* 2. Search & Category Filters */}
        <div style={{ padding: '14px 20px 10px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Search Input */}
          <div style={{ position: 'relative', width: '100%' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              placeholder="Search devices..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                background: '#101118',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 8,
                padding: '8px 12px 8px 34px',
                fontSize: 12.5,
                color: '#f8fafc',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.15s ease',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#2563eb')}
              onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)')}
            />
          </div>

          {/* Filter Pills */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All', icon: null },
              { id: 'mobile', label: 'Mobile', icon: Smartphone },
              { id: 'tablet', label: 'Tablet', icon: Tablet },
              { id: 'laptop', label: 'Laptop', icon: Laptop },
              { id: 'desktop', label: 'Desktop', icon: Monitor },
            ].map((tab) => {
              const isSelected = selectedCategory === tab.id;
              const IconComp = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedCategory(tab.id as any)}
                  style={{
                    background: isSelected ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.03)',
                    border: isSelected ? '1px solid rgba(255, 255, 255, 0.18)' : '1px solid rgba(255, 255, 255, 0.06)',
                    color: isSelected ? '#ffffff' : '#94a3b8',
                    borderRadius: 999,
                    padding: '4px 11px',
                    fontSize: 11.5,
                    fontWeight: isSelected ? 600 : 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    transition: 'all 0.12s ease',
                  }}
                >
                  {IconComp && <IconComp size={12} strokeWidth={1.8} />}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Scrollable Device List with Checkboxes */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            maxHeight: 280,
            padding: '4px 12px',
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          {filteredDevices.map((device) => {
            const isChecked = activeDeviceIds.includes(device.id);

            return (
              <div
                key={device.id}
                onClick={() => onToggleDevice(device)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '7px 10px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: isChecked ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
                  transition: 'background 0.1s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isChecked) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                }}
                onMouseLeave={(e) => {
                  if (!isChecked) e.currentTarget.style.background = 'transparent';
                }}
              >
                {/* Left: Checkbox, Icon, Name */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  {/* Custom Checkbox */}
                  <div
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 4,
                      border: isChecked ? 'none' : '1.5px solid rgba(255, 255, 255, 0.25)',
                      background: isChecked ? '#2563eb' : 'transparent',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all 0.12s ease',
                      flexShrink: 0,
                    }}
                  >
                    {isChecked && <Check size={12} strokeWidth={2.5} color="#ffffff" />}
                  </div>

                  {/* Device Icon */}
                  <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                    {getCategoryIcon(device.category)}
                  </div>

                  {/* Device Name */}
                  <span
                    style={{
                      fontSize: 12.5,
                      fontWeight: isChecked ? 600 : 400,
                      color: isChecked ? '#ffffff' : '#cbd5e1',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {device.name}
                  </span>
                </div>

                {/* Right: Resolution */}
                <span
                  style={{
                    fontSize: 11.5,
                    color: '#64748b',
                    fontVariantNumeric: 'tabular-nums',
                    marginLeft: 12,
                    flexShrink: 0,
                  }}
                >
                  {device.width}×{device.height}
                </span>
              </div>
            );
          })}

          {filteredDevices.length === 0 && (
            <div style={{ textAlign: 'center', padding: '24px 10px', color: '#64748b', fontSize: 12 }}>
              No devices match your search
            </div>
          )}
        </div>

        {/* 4. CUSTOM SIZE Section */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
            background: 'rgba(0, 0, 0, 0.15)',
          }}
        >
          <div
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: '#64748b',
              letterSpacing: '0.6px',
              marginBottom: 8,
            }}
          >
            CUSTOM SIZE
          </div>
          <form
            onSubmit={handleAddCustom}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <input
              type="text"
              placeholder="Name"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              style={{
                flex: 1,
                minWidth: 0,
                background: '#101118',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 6,
                padding: '6px 9px',
                fontSize: 12,
                color: '#f8fafc',
                outline: 'none',
              }}
            />
            <input
              type="number"
              placeholder="W"
              value={customWidth}
              onChange={(e) => setCustomWidth(e.target.value)}
              style={{
                width: 58,
                background: '#101118',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 6,
                padding: '6px 8px',
                fontSize: 12,
                color: '#f8fafc',
                outline: 'none',
                textAlign: 'center',
              }}
            />
            <span style={{ color: '#64748b', fontSize: 13 }}>×</span>
            <input
              type="number"
              placeholder="H"
              value={customHeight}
              onChange={(e) => setCustomHeight(e.target.value)}
              style={{
                width: 58,
                background: '#101118',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 6,
                padding: '6px 8px',
                fontSize: 12,
                color: '#f8fafc',
                outline: 'none',
                textAlign: 'center',
              }}
            />
            <button
              type="submit"
              disabled={!customName.trim() || !customWidth || !customHeight}
              style={{
                background: '#2563eb',
                border: 'none',
                color: '#ffffff',
                borderRadius: 6,
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 600,
                cursor: !customName.trim() || !customWidth || !customHeight ? 'not-allowed' : 'pointer',
                opacity: !customName.trim() || !customWidth || !customHeight ? 0.6 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                transition: 'all 0.12s ease',
              }}
            >
              <Plus size={12} strokeWidth={2.5} />
              <span>Add</span>
            </button>
          </form>
        </div>

        {/* 5. Footer (X devices in workspace, Done button) */}
        <div
          style={{
            padding: '12px 20px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#13141c',
          }}
        >
          <span style={{ fontSize: 12, color: '#94a3b8' }}>
            {activeDeviceIds.length} {activeDeviceIds.length === 1 ? 'device' : 'devices'} in your workspace
          </span>
          <button
            onClick={onClose}
            style={{
              background: '#2563eb',
              border: 'none',
              color: '#ffffff',
              borderRadius: 8,
              padding: '7px 20px',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 10px rgba(37, 99, 235, 0.4)',
              transition: 'background 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#1d4ed8')}
            onMouseLeave={(e) => (e.currentTarget.style.background = '#2563eb')}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
