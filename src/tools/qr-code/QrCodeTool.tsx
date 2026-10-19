import React, { useState, useEffect, useRef } from 'react';
import {
  QrCode,
  Wand2,
  Pin,
  X,
  Copy,
  Download,
  RotateCcw,
  Check,
  Globe,
  Type,
  User,
  Wifi,
  Mail,
  MessageSquare,
  Phone,
  Scan,
  Upload,
  Trash2,
} from 'lucide-react';
import {
  QRDataType,
  QRErrorCorrection,
  QRStyle,
  COLOR_PRESETS,
  ERROR_CORRECTION_DESCRIPTIONS,
  VCardData,
  WifiData,
  EmailData,
  SmsData,
} from './types';
import {
  serializeQRData,
  generateQRCodeSvg,
  generateQRCodeDataUrl,
  copyDataUrlToClipboard,
  downloadSvgString,
} from './qrEngine';
import { QrScannerView } from './QrScannerView';

interface QrCodeToolProps {
  onClose: () => void;
  onSwitchTool?: () => void;
  isPinned?: boolean;
  onTogglePin?: () => void;
}

const DEFAULT_STYLE: QRStyle = {
  darkColor: '#0a0a0c',
  lightColor: '#ffffff',
  errorCorrection: 'M',
  margin: 2,
  logoUrl: null,
};

export const QrCodeTool: React.FC<QrCodeToolProps> = ({
  onClose,
  onSwitchTool,
  isPinned = false,
  onTogglePin,
}) => {
  // Navigation / Type
  const [activeType, setActiveType] = useState<QRDataType | 'scan'>('url');

  // Payload data states
  const [url, setUrl] = useState<string>('https://google.com');
  const [text, setText] = useState<string>('');
  const [vcard, setVcard] = useState<VCardData>({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    company: '',
    title: '',
  });
  const [wifi, setWifi] = useState<WifiData>({
    ssid: '',
    password: '',
    encryption: 'WPA',
    hidden: false,
  });
  const [email, setEmail] = useState<EmailData>({
    address: '',
    subject: '',
    body: '',
  });
  const [sms, setSms] = useState<SmsData>({
    phone: '',
    message: '',
  });
  const [phoneNumber, setPhoneNumber] = useState<string>('');

  // Style state
  const [style, setStyle] = useState<QRStyle>(DEFAULT_STYLE);

  // Rendered QR Code PNG data URL
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  // Action feedback states
  const [copiedSuccess, setCopiedSuccess] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement>(null);

  // Initialize with current tab URL if available
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location?.href && !window.location.href.startsWith('chrome-extension://')) {
      setUrl(window.location.href);
    } else if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url && !tabs[0].url.startsWith('chrome-extension://')) {
          setUrl(tabs[0].url);
        }
      });
    }
  }, []);

  // Compute final serialized text for QR Code
  const qrRawContent = React.useMemo(() => {
    if (activeType === 'scan') return '';
    return serializeQRData(activeType, {
      url,
      text,
      vcard,
      wifi,
      email,
      sms,
      phone: phoneNumber,
    });
  }, [activeType, url, text, vcard, wifi, email, sms, phoneNumber]);

  // Re-generate QR Code data URL when content or style changes
  useEffect(() => {
    if (activeType === 'scan') return;
    let isCurrent = true;
    generateQRCodeDataUrl(qrRawContent, style, 800)
      .then((dataUrl) => {
        if (isCurrent) setQrDataUrl(dataUrl);
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [qrRawContent, style, activeType]);

  // "This page" button handler
  const handleUseCurrentPage = () => {
    if (typeof window !== 'undefined' && window.location?.href && !window.location.href.startsWith('chrome-extension://')) {
      setUrl(window.location.href);
    } else if (typeof chrome !== 'undefined' && chrome.tabs?.query) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.url) {
          setUrl(tabs[0].url);
        }
      });
    }
  };

  // Logo upload handler
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const res = event.target?.result as string;
      if (res) {
        setStyle((prev) => ({
          ...prev,
          logoUrl: res,
          // When logo is added, elevate error correction to Q or H if currently L or M
          errorCorrection: prev.errorCorrection === 'L' || prev.errorCorrection === 'M' ? 'Q' : prev.errorCorrection,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  // Copy Image
  const handleCopyImage = async () => {
    if (!qrDataUrl) return;
    const ok = await copyDataUrlToClipboard(qrDataUrl);
    if (ok) {
      setCopiedSuccess(true);
      setTimeout(() => setCopiedSuccess(false), 2000);
    } else {
      setFeedbackMsg('Failed to copy image');
      setTimeout(() => setFeedbackMsg(null), 2000);
    }
  };

  // Download PNG
  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `qrcode-${activeType}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Download SVG
  const handleDownloadSvg = async () => {
    const svg = await generateQRCodeSvg(qrRawContent, style);
    downloadSvgString(svg, `qrcode-${activeType}.svg`);
  };

  // Reset Style
  const handleResetStyle = () => {
    setStyle(DEFAULT_STYLE);
    setFeedbackMsg('Style reset');
    setTimeout(() => setFeedbackMsg(null), 1500);
  };

  // Esc key listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Handle scanned result sent to generator
  const handleUseScannedText = (scannedText: string) => {
    if (/^https?:\/\//i.test(scannedText)) {
      setUrl(scannedText);
      setActiveType('url');
    } else {
      setText(scannedText);
      setActiveType('text');
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: '100%',
        background: '#121318',
        color: '#e2e8f0',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        userSelect: 'none',
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {/* ================= 1. HEADER ================= */}
      <div
        data-popup-header="true"
        title="Click and drag to reposition • Double-click to reset"
        style={{
          height: 48,
          padding: '0 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255, 255, 255, 0.07)',
          flexShrink: 0,
          background: '#14151b',
          cursor: 'grab',
          userSelect: 'none',
        }}
      >
        {/* Left: Icon + Title + Status dot */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: '#1c1d25',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <QrCode size={16} strokeWidth={2.2} />
          </div>

          <span style={{ fontWeight: 700, fontSize: 14, color: '#ffffff', letterSpacing: '-0.01em' }}>
            QR Code
          </span>

          {/* Glowing Green Dot */}
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              background: '#22c55e',
              boxShadow: '0 0 8px #22c55e',
              display: 'inline-block',
            }}
          />
        </div>

        {/* Right: Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {/* Wand / Reset button */}
          <button
            onClick={handleResetStyle}
            title={feedbackMsg || 'Reset default style'}
            style={{
              background: feedbackMsg ? 'rgba(34, 197, 94, 0.2)' : 'transparent',
              border: feedbackMsg ? '1px solid rgba(34, 197, 94, 0.4)' : 'none',
              color: feedbackMsg ? '#4ade80' : '#94a3b8',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.12s ease',
            }}
            onMouseEnter={(e) => {
              if (!feedbackMsg) e.currentTarget.style.color = '#ffffff';
            }}
            onMouseLeave={(e) => {
              if (!feedbackMsg) e.currentTarget.style.color = '#94a3b8';
            }}
          >
            <Wand2 size={16} strokeWidth={1.8} />
          </button>

          {/* Pin */}
          {onTogglePin && (
            <button
              onClick={onTogglePin}
              title={isPinned ? 'Unpin panel' : 'Pin panel open'}
              style={{
                background: isPinned ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                border: 'none',
                color: isPinned ? '#60a5fa' : '#94a3b8',
                cursor: 'pointer',
                padding: 6,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.12s ease',
              }}
              onMouseEnter={(e) => {
                if (!isPinned) e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                if (!isPinned) e.currentTarget.style.color = '#94a3b8';
              }}
            >
              <Pin size={16} strokeWidth={1.8} fill={isPinned ? 'currentColor' : 'none'} style={{ transform: isPinned ? 'rotate(45deg)' : 'none' }} />
            </button>
          )}

          {/* Close */}
          <button
            onClick={onClose}
            title="Close (Esc)"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              cursor: 'pointer',
              padding: 6,
              borderRadius: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 0.12s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
            onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* ================= 2. FIXED TYPE SELECTOR BAR ================= */}
      <div
        style={{
          padding: '10px 14px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
          background: '#13141a',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            overflowX: 'auto',
            scrollbarWidth: 'none',
          }}
        >
          {[
            { id: 'url', label: 'URL', renderIcon: () => <Globe size={13} /> },
            { id: 'text', label: 'Text', renderIcon: () => <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: -0.5 }}>Aa</span> },
            { id: 'vcard', label: 'vCard', renderIcon: () => <User size={13} /> },
            { id: 'wifi', label: 'Wi-Fi', renderIcon: () => <Wifi size={13} /> },
            { id: 'email', label: 'Email', renderIcon: () => <Mail size={13} /> },
            { id: 'sms', label: 'SMS', renderIcon: () => <MessageSquare size={13} /> },
            { id: 'phone', label: 'Phone', renderIcon: () => <Phone size={13} /> },
            { id: 'scan', label: 'Scan', renderIcon: () => <Scan size={13} /> },
          ].map((item) => {
            const active = activeType === item.id;

            return (
              <button
                key={item.id}
                onClick={() => setActiveType(item.id as any)}
                style={{
                  height: 30,
                  background: active ? '#22242f' : 'rgba(255, 255, 255, 0.04)',
                  border: active
                    ? '1px solid rgba(255, 255, 255, 0.18)'
                    : '1px solid rgba(255, 255, 255, 0.06)',
                  borderRadius: 20,
                  padding: '0 11px',
                  color: active ? '#ffffff' : '#94a3b8',
                  fontSize: 12,
                  fontWeight: active ? 600 : 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 5,
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'all 0.12s ease',
                  boxSizing: 'border-box',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.color = '#cbd5e1';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.07)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.color = '#94a3b8';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.04)';
                  }
                }}
              >
                {item.renderIcon()}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= 3. SCROLLABLE MAIN BODY ================= */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >

        {/* IF SCANNER MODE ACTIVE */}
        {activeType === 'scan' ? (
          <QrScannerView onUseInGenerator={handleUseScannedText} />
        ) : (
          /* ================= GENERATOR VIEW ================= */
          <>
            {/* INPUT SECTION CARD */}
            <div
              style={{
                background: '#16171d',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 14,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: '#64748b',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                {activeType}
              </div>

              {/* URL Input */}
              {activeType === 'url' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com"
                    style={{
                      flex: 1,
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '8px 10px',
                      color: '#ffffff',
                      fontSize: 12.5,
                      fontFamily: 'inherit',
                      outline: 'none',
                    }}
                  />
                  <button
                    onClick={handleUseCurrentPage}
                    style={{
                      background: '#232530',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: 8,
                      padding: '8px 12px',
                      color: '#ffffff',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#2a2d3c')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '#232530')}
                  >
                    This page
                  </button>
                </div>
              )}

              {/* Text Input */}
              {activeType === 'text' && (
                <textarea
                  rows={3}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Enter any text or notes to encode..."
                  style={{
                    background: '#0e0f12',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: 8,
                    padding: '8px 10px',
                    color: '#ffffff',
                    fontSize: 12.5,
                    fontFamily: 'inherit',
                    outline: 'none',
                    resize: 'none',
                  }}
                />
              )}

              {/* vCard Inputs */}
              {activeType === 'vcard' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    <input
                      type="text"
                      placeholder="First Name"
                      value={vcard.firstName}
                      onChange={(e) => setVcard({ ...vcard, firstName: e.target.value })}
                      style={{
                        background: '#0e0f12',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: 8,
                        padding: '7px 10px',
                        color: '#ffffff',
                        fontSize: 12,
                        outline: 'none',
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Last Name"
                      value={vcard.lastName}
                      onChange={(e) => setVcard({ ...vcard, lastName: e.target.value })}
                      style={{
                        background: '#0e0f12',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: 8,
                        padding: '7px 10px',
                        color: '#ffffff',
                        fontSize: 12,
                        outline: 'none',
                      }}
                    />
                  </div>
                  <input
                    type="tel"
                    placeholder="Phone number"
                    value={vcard.phone}
                    onChange={(e) => setVcard({ ...vcard, phone: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                  <input
                    type="email"
                    placeholder="Email address"
                    value={vcard.email}
                    onChange={(e) => setVcard({ ...vcard, email: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Company / Organization"
                    value={vcard.company}
                    onChange={(e) => setVcard({ ...vcard, company: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                </div>
              )}

              {/* Wi-Fi Inputs */}
              {activeType === 'wifi' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <input
                    type="text"
                    placeholder="Network Name (SSID)"
                    value={wifi.ssid}
                    onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Password"
                    value={wifi.password}
                    onChange={(e) => setWifi({ ...wifi, password: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 2 }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {(['WPA', 'WEP', 'nopass'] as const).map((enc) => (
                        <button
                          key={enc}
                          onClick={() => setWifi({ ...wifi, encryption: enc })}
                          style={{
                            background: wifi.encryption === enc ? '#232530' : 'transparent',
                            border: wifi.encryption === enc ? '1px solid rgba(255,255,255,0.2)' : '1px solid rgba(255,255,255,0.06)',
                            borderRadius: 6,
                            padding: '3px 8px',
                            color: wifi.encryption === enc ? '#ffffff' : '#94a3b8',
                            fontSize: 11,
                            cursor: 'pointer',
                          }}
                        >
                          {enc === 'nopass' ? 'Open' : enc}
                        </button>
                      ))}
                    </div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#94a3b8', cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={wifi.hidden}
                        onChange={(e) => setWifi({ ...wifi, hidden: e.target.checked })}
                      />
                      <span>Hidden</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Email Inputs */}
              {activeType === 'email' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <input
                    type="email"
                    placeholder="Recipient email address"
                    value={email.address}
                    onChange={(e) => setEmail({ ...email, address: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Subject line"
                    value={email.subject}
                    onChange={(e) => setEmail({ ...email, subject: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                </div>
              )}

              {/* SMS Inputs */}
              {activeType === 'sms' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <input
                    type="tel"
                    placeholder="Recipient phone number"
                    value={sms.phone}
                    onChange={(e) => setSms({ ...sms, phone: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                  <input
                    type="text"
                    placeholder="SMS text message"
                    value={sms.message}
                    onChange={(e) => setSms({ ...sms, message: e.target.value })}
                    style={{
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '7px 10px',
                      color: '#ffffff',
                      fontSize: 12,
                      outline: 'none',
                    }}
                  />
                </div>
              )}

              {/* Phone Input */}
              {activeType === 'phone' && (
                <input
                  type="tel"
                  placeholder="Enter phone number (+1 234 567 8900)"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  style={{
                    background: '#0e0f12',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: 8,
                    padding: '7px 10px',
                    color: '#ffffff',
                    fontSize: 12,
                    outline: 'none',
                  }}
                />
              )}
            </div>

            {/* STYLE SECTION (Matching Screenshot 2) */}
            <div
              style={{
                background: '#16171d',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 14,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: '#64748b',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                STYLE
              </div>

              {/* Dark & Light Color Pickers */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {/* Dark */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                    Dark
                  </span>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '4px 6px',
                      gap: 6,
                    }}
                  >
                    <input
                      type="color"
                      value={style.darkColor}
                      onChange={(e) => setStyle({ ...style, darkColor: e.target.value })}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 4,
                        border: 'none',
                        cursor: 'pointer',
                        background: 'transparent',
                        padding: 0,
                      }}
                    />
                    <input
                      type="text"
                      value={style.darkColor}
                      onChange={(e) => setStyle({ ...style, darkColor: e.target.value })}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        color: '#ffffff',
                        fontSize: 12,
                        fontFamily: 'monospace',
                        width: '100%',
                      }}
                    />
                  </div>
                </div>

                {/* Light */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase' }}>
                    Light
                  </span>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      background: '#0e0f12',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: 8,
                      padding: '4px 6px',
                      gap: 6,
                    }}
                  >
                    <input
                      type="color"
                      value={style.lightColor}
                      onChange={(e) => setStyle({ ...style, lightColor: e.target.value })}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 4,
                        border: 'none',
                        cursor: 'pointer',
                        background: 'transparent',
                        padding: 0,
                      }}
                    />
                    <input
                      type="text"
                      value={style.lightColor}
                      onChange={(e) => setStyle({ ...style, lightColor: e.target.value })}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        outline: 'none',
                        color: '#ffffff',
                        fontSize: 12,
                        fontFamily: 'monospace',
                        width: '100%',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Color Presets Palette (8 boxes with 4-square grid style) */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  overflowX: 'auto',
                  paddingBottom: 2,
                  scrollbarWidth: 'none',
                }}
              >
                {COLOR_PRESETS.map((preset) => {
                  const isActive =
                    style.darkColor.toLowerCase() === preset.dark.toLowerCase() &&
                    style.lightColor.toLowerCase() === preset.light.toLowerCase();

                  return (
                    <button
                      key={preset.id}
                      onClick={() =>
                        setStyle({
                          ...style,
                          darkColor: preset.dark,
                          lightColor: preset.light,
                        })
                      }
                      title={preset.name}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 8,
                        background: preset.light,
                        border: isActive ? '2px solid #3b82f6' : '1px solid rgba(255, 255, 255, 0.18)',
                        cursor: 'pointer',
                        padding: 3,
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gridTemplateRows: '1fr 1fr',
                        gap: 2,
                        flexShrink: 0,
                        transition: 'transform 0.12s ease',
                      }}
                    >
                      <span style={{ background: preset.dark, borderRadius: 2 }} />
                      <span style={{ background: preset.dark, borderRadius: 2 }} />
                      <span style={{ background: preset.dark, borderRadius: 2 }} />
                      <span style={{ background: preset.dark, borderRadius: 2 }} />
                    </button>
                  );
                })}
              </div>

              {/* Error Correction */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                  ERROR CORRECTION · {ERROR_CORRECTION_DESCRIPTIONS[style.errorCorrection]}
                </span>
                <div
                  style={{
                    display: 'flex',
                    background: '#0e0f12',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 8,
                    padding: 3,
                    gap: 2,
                  }}
                >
                  {(['L', 'M', 'Q', 'H'] as QRErrorCorrection[]).map((level) => {
                    const active = style.errorCorrection === level;
                    return (
                      <button
                        key={level}
                        onClick={() => setStyle({ ...style, errorCorrection: level })}
                        style={{
                          flex: 1,
                          background: active ? '#232530' : 'transparent',
                          border: active ? '1px solid rgba(255, 255, 255, 0.15)' : '1px solid transparent',
                          borderRadius: 6,
                          padding: '4px 0',
                          color: active ? '#ffffff' : '#94a3b8',
                          fontSize: 11.5,
                          fontWeight: active ? 700 : 500,
                          cursor: 'pointer',
                          transition: 'all 0.12s ease',
                        }}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Margin Slider */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                  MARGIN · {style.margin} MODULES
                </span>
                <input
                  type="range"
                  min={0}
                  max={6}
                  step={1}
                  value={style.margin}
                  onChange={(e) => setStyle({ ...style, margin: parseInt(e.target.value, 10) })}
                  style={{
                    width: '100%',
                    accentColor: '#ffffff',
                    cursor: 'pointer',
                  }}
                />
              </div>

              {/* Logo Upload */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 10.5, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                  LOGO
                </span>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleLogoUpload}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    onClick={() => logoInputRef.current?.click()}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: 8,
                      padding: '7px 12px',
                      color: '#cbd5e1',
                      fontSize: 12,
                      fontWeight: 500,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#cbd5e1')}
                  >
                    <Upload size={13} />
                    <span>{style.logoUrl ? 'Change logo' : 'Upload logo'}</span>
                  </button>

                  {style.logoUrl && (
                    <button
                      onClick={() => setStyle({ ...style, logoUrl: null })}
                      title="Remove logo"
                      style={{
                        background: 'rgba(239, 68, 68, 0.15)',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        borderRadius: 8,
                        padding: 7,
                        color: '#f87171',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* ================= 3. QR CODE PREVIEW CARD ================= */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: 16,
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
                boxSizing: 'border-box',
              }}
            >
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR Code"
                  style={{
                    width: 200,
                    height: 200,
                    maxWidth: '100%',
                    aspectRatio: '1/1',
                    display: 'block',
                    objectFit: 'contain',
                    borderRadius: 2,
                  }}
                />
              ) : (
                <div
                  style={{
                    width: 200,
                    height: 200,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span style={{ fontSize: 12, color: '#64748b' }}>Generating...</span>
                </div>
              )}
            </div>

            {/* ================= 4. ACTIONS BAR ================= */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {/* Copy Image */}
                <button
                  onClick={handleCopyImage}
                  style={{
                    flex: 1,
                    background: copiedSuccess ? 'rgba(34, 197, 94, 0.2)' : '#1c1d25',
                    border: copiedSuccess ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 10,
                    padding: '9px 12px',
                    color: copiedSuccess ? '#4ade80' : '#ffffff',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!copiedSuccess) e.currentTarget.style.background = '#232530';
                  }}
                  onMouseLeave={(e) => {
                    if (!copiedSuccess) e.currentTarget.style.background = '#1c1d25';
                  }}
                >
                  {copiedSuccess ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copiedSuccess ? 'Copied image' : 'Copy image'}</span>
                </button>

                {/* SVG */}
                <button
                  onClick={handleDownloadSvg}
                  style={{
                    background: '#1c1d25',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 10,
                    padding: '9px 14px',
                    color: '#ffffff',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#232530')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#1c1d25')}
                >
                  <Download size={14} />
                  <span>SVG</span>
                </button>

                {/* PNG */}
                <button
                  onClick={handleDownloadPng}
                  style={{
                    background: '#2563eb',
                    border: 'none',
                    borderRadius: 10,
                    padding: '9px 16px',
                    color: '#ffffff',
                    fontSize: 12.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    transition: 'background 0.12s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#1d4ed8')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '#2563eb')}
                >
                  <Download size={14} />
                  <span>PNG</span>
                </button>
              </div>

              {/* Reset style button */}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={handleResetStyle}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 12,
                    padding: '4px 6px',
                    borderRadius: 6,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                >
                  <RotateCcw size={13} />
                  <span>Reset style</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ================= 5. FOOTER ================= */}
      <div
        style={{
          height: 36,
          background: '#0e0f12',
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 14px',
          gap: 14,
          fontSize: 11,
          color: '#64748b',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 4,
              padding: '1px 5px',
              color: '#cbd5e1',
              fontSize: 10,
              fontFamily: 'inherit',
            }}
          >
            Esc
          </kbd>
          <span>close</span>
        </div>

        <div
          onClick={onSwitchTool}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            cursor: onSwitchTool ? 'pointer' : 'default',
          }}
        >
          <kbd
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.1)',
              borderRadius: 4,
              padding: '1px 5px',
              color: '#cbd5e1',
              fontSize: 10,
              fontFamily: 'inherit',
            }}
          >
            ⌘K
          </kbd>
          <span>switch tool</span>
        </div>
      </div>
    </div>
  );
};
