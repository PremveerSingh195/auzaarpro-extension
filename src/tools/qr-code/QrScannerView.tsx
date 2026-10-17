import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Camera,
  Layers,
  Copy,
  ExternalLink,
  Check,
  RotateCcw,
  Wifi,
  Globe,
  Mail,
  Phone,
  FileText,
  X,
  Sparkles,
} from 'lucide-react';
import { DecodedQR } from './types';
import { decodeQRFromFile, decodeFromImageData, scanPageForQRCodes } from './qrEngine';

interface QrScannerViewProps {
  onUseInGenerator: (text: string) => void;
}

export const QrScannerView: React.FC<QrScannerViewProps> = ({ onUseInGenerator }) => {
  const [results, setResults] = useState<DecodedQR[]>([]);
  const [isScanningPage, setIsScanningPage] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Paste image from clipboard
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            handleProcessFile(file);
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handleProcessFile = async (file: File) => {
    const decoded = await decodeQRFromFile(file);
    if (decoded) {
      setResults((prev) => [decoded, ...prev.filter((r) => r.text !== decoded.text)]);
    } else {
      alert('No valid QR code was detected in the selected image.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleProcessFile(files[0]);
    }
  };

  const handleScanPage = async () => {
    setIsScanningPage(true);
    try {
      const found = await scanPageForQRCodes();
      if (found.length > 0) {
        setResults((prev) => {
          const existing = new Set(prev.map((p) => p.text));
          const newOnes = found.filter((f) => !existing.has(f.text));
          return [...newOnes, ...prev];
        });
      } else {
        alert('No readable QR codes were found on this webpage.');
      }
    } catch {
      alert('Unable to scan page images.');
    } finally {
      setIsScanningPage(false);
    }
  };

  // Camera Scanner
  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      cameraStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
        startScanningLoop();
      }
    } catch (err: any) {
      setCameraError('Camera access denied or unavailable.');
    }
  };

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setIsCameraActive(false);
  };

  const startScanningLoop = () => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    const scanFrame = () => {
      if (!videoRef.current || !ctx || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
        animationFrameRef.current = requestAnimationFrame(scanFrame);
        return;
      }

      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = decodeFromImageData(imageData, 'Live Camera');

      if (decoded) {
        setResults((prev) => [decoded, ...prev.filter((r) => r.text !== decoded.text)]);
        stopCamera();
        return;
      }

      animationFrameRef.current = requestAnimationFrame(scanFrame);
    };

    animationFrameRef.current = requestAnimationFrame(scanFrame);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Upload & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: isDragOver
            ? '2px dashed #3b82f6'
            : '1.5px dashed rgba(255, 255, 255, 0.15)',
          background: isDragOver ? 'rgba(59, 130, 246, 0.08)' : '#16171e',
          borderRadius: 14,
          padding: '24px 16px',
          textAlign: 'center',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          transition: 'all 0.15s ease',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleProcessFile(e.target.files[0]);
            }
          }}
        />

        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            background: 'rgba(255, 255, 255, 0.06)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#60a5fa',
          }}
        >
          <Upload size={20} />
        </div>

        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>
            Upload or drop QR code image
          </div>
          <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 3 }}>
            Supports PNG, JPG, WebP · or press <kbd style={{ background: 'rgba(255,255,255,0.08)', padding: '1px 4px', borderRadius: 3 }}>⌘V</kbd> to paste
          </div>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button
          onClick={handleScanPage}
          disabled={isScanningPage}
          style={{
            background: '#1c1d25',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 10,
            padding: '9px 12px',
            color: '#cbd5e1',
            fontSize: 12,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            cursor: 'pointer',
            transition: 'all 0.12s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#232530';
            e.currentTarget.style.color = '#ffffff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#1c1d25';
            e.currentTarget.style.color = '#cbd5e1';
          }}
        >
          <Layers size={14} color="#38bdf8" />
          <span>{isScanningPage ? 'Scanning page...' : 'Scan webpage'}</span>
        </button>

        <button
          onClick={isCameraActive ? stopCamera : startCamera}
          style={{
            background: isCameraActive ? 'rgba(239, 68, 68, 0.15)' : '#1c1d25',
            border: isCameraActive ? '1px solid rgba(239, 68, 68, 0.4)' : '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: 10,
            padding: '9px 12px',
            color: isCameraActive ? '#f87171' : '#cbd5e1',
            fontSize: 12,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            cursor: 'pointer',
            transition: 'all 0.12s ease',
          }}
          onMouseEnter={(e) => {
            if (!isCameraActive) {
              e.currentTarget.style.background = '#232530';
              e.currentTarget.style.color = '#ffffff';
            }
          }}
          onMouseLeave={(e) => {
            if (!isCameraActive) {
              e.currentTarget.style.background = '#1c1d25';
              e.currentTarget.style.color = '#cbd5e1';
            }
          }}
        >
          <Camera size={14} color={isCameraActive ? '#f87171' : '#a78bfa'} />
          <span>{isCameraActive ? 'Stop camera' : 'Scan via camera'}</span>
        </button>
      </div>

      {cameraError && (
        <div style={{ fontSize: 11.5, color: '#f87171', textAlign: 'center' }}>
          {cameraError}
        </div>
      )}

      {/* Camera Live Preview */}
      {isCameraActive && (
        <div
          style={{
            position: 'relative',
            borderRadius: 14,
            overflow: 'hidden',
            background: '#000',
            aspectRatio: '4/3',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          {/* Target reticle */}
          <div
            style={{
              position: 'absolute',
              inset: '20%',
              border: '2px solid #3b82f6',
              borderRadius: 12,
              boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.4)',
              pointerEvents: 'none',
            }}
          />
        </div>
      )}

      {/* Scanned Results List */}
      {results.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 11,
              fontWeight: 800,
              color: '#64748b',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            <span>SCANNED RESULTS ({results.length})</span>
            <button
              onClick={() => setResults([])}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                fontSize: 11,
              }}
            >
              Clear
            </button>
          </div>

          {results.map((res, index) => {
            const isCopied = copiedIndex === index;

            return (
              <div
                key={`${res.text}-${index}`}
                style={{
                  background: '#16171e',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: 14,
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                {/* Header row: Type badge & source */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {res.type === 'url' && <Globe size={13} color="#38bdf8" />}
                    {res.type === 'wifi' && <Wifi size={13} color="#4ade80" />}
                    {res.type === 'email' && <Mail size={13} color="#f472b6" />}
                    {res.type === 'phone' && <Phone size={13} color="#fb923c" />}
                    {res.type === 'text' && <FileText size={13} color="#94a3b8" />}
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        color: '#cbd5e1',
                      }}
                    >
                      {res.type}
                    </span>
                  </div>

                  {res.source && (
                    <span style={{ fontSize: 10.5, color: '#64748b', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {res.source}
                    </span>
                  )}
                </div>

                {/* Body Content */}
                <div
                  style={{
                    fontSize: 12.5,
                    color: '#ffffff',
                    wordBreak: 'break-all',
                    maxHeight: 90,
                    overflowY: 'auto',
                    lineHeight: 1.45,
                    fontFamily: res.type === 'url' ? 'monospace' : 'inherit',
                  }}
                >
                  {res.text}
                </div>

                {/* Wi-Fi Details breakdown if Wi-Fi */}
                {res.type === 'wifi' && res.wifiData && (
                  <div
                    style={{
                      background: 'rgba(255, 255, 255, 0.04)',
                      borderRadius: 8,
                      padding: '8px 10px',
                      fontSize: 11.5,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div><strong style={{ color: '#94a3b8' }}>Network:</strong> {res.wifiData.ssid}</div>
                    {res.wifiData.password && (
                      <div><strong style={{ color: '#94a3b8' }}>Password:</strong> {res.wifiData.password}</div>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingTop: 4 }}>
                  <button
                    onClick={() => handleCopy(res.text, index)}
                    style={{
                      background: isCopied ? 'rgba(34, 197, 94, 0.2)' : 'rgba(255, 255, 255, 0.06)',
                      border: isCopied ? '1px solid rgba(34, 197, 94, 0.4)' : '1px solid rgba(255, 255, 255, 0.1)',
                      color: isCopied ? '#4ade80' : '#cbd5e1',
                      borderRadius: 6,
                      padding: '5px 10px',
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}
                  >
                    {isCopied ? <Check size={12} /> : <Copy size={12} />}
                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  {res.type === 'url' && (
                    <a
                      href={res.text}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        background: 'rgba(59, 130, 246, 0.15)',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        color: '#60a5fa',
                        borderRadius: 6,
                        padding: '5px 10px',
                        fontSize: 11.5,
                        fontWeight: 600,
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <ExternalLink size={12} />
                      <span>Open link</span>
                    </a>
                  )}

                  <button
                    onClick={() => onUseInGenerator(res.text)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: '#94a3b8',
                      borderRadius: 6,
                      padding: '5px 8px',
                      fontSize: 11.5,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      marginLeft: 'auto',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = '#ffffff')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = '#94a3b8')}
                  >
                    <Sparkles size={12} color="#a855f7" />
                    <span>Open in generator</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
