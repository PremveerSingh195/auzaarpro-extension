import QRCode from 'qrcode';
import jsQR from 'jsqr';
import {
  QRDataType,
  QRStyle,
  VCardData,
  WifiData,
  EmailData,
  SmsData,
  DecodedQR,
} from './types';

// ================= 1. SERIALIZATION =================

export function serializeQRData(
  type: QRDataType,
  payload: {
    url?: string;
    text?: string;
    vcard?: VCardData;
    wifi?: WifiData;
    email?: EmailData;
    sms?: SmsData;
    phone?: string;
  }
): string {
  switch (type) {
    case 'url':
      return payload.url?.trim() || 'https://google.com';

    case 'text':
      return payload.text || 'Hello World';

    case 'vcard': {
      const v = payload.vcard || {
        firstName: '',
        lastName: '',
        phone: '',
        email: '',
        company: '',
        title: '',
      };
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${v.lastName};${v.firstName}`,
        `FN:${[v.firstName, v.lastName].filter(Boolean).join(' ')}`,
        v.company ? `ORG:${v.company}` : '',
        v.title ? `TITLE:${v.title}` : '',
        v.phone ? `TEL:${v.phone}` : '',
        v.email ? `EMAIL:${v.email}` : '',
        'END:VCARD',
      ]
        .filter(Boolean)
        .join('\n');
    }

    case 'wifi': {
      const w = payload.wifi || {
        ssid: 'MyHomeWiFi',
        password: '',
        encryption: 'WPA',
        hidden: false,
      };
      // Format: WIFI:S:MySSID;T:WPA;P:MyPassword;H:false;;
      return `WIFI:S:${w.ssid};T:${w.encryption};P:${w.password || ''};H:${w.hidden ? 'true' : 'false'};;`;
    }

    case 'email': {
      const e = payload.email || { address: '', subject: '', body: '' };
      const params = new URLSearchParams();
      if (e.subject) params.set('subject', e.subject);
      if (e.body) params.set('body', e.body);
      const query = params.toString();
      return `mailto:${e.address}${query ? `?${query}` : ''}`;
    }

    case 'sms': {
      const s = payload.sms || { phone: '', message: '' };
      return `SMSTO:${s.phone}:${s.message}`;
    }

    case 'phone':
      return `tel:${payload.phone?.trim() || ''}`;

    default:
      return 'https://google.com';
  }
}

// ================= 2. GENERATION (CANVAS & SVG) =================

export async function renderQRCodeToCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  style: QRStyle,
  renderSize: number = 600
): Promise<void> {
  const content = text.trim() || ' ';

  // 1. Render base QR code onto canvas
  await QRCode.toCanvas(canvas, content, {
    errorCorrectionLevel: style.errorCorrection,
    margin: style.margin,
    width: renderSize,
    color: {
      dark: style.darkColor,
      light: style.lightColor,
    },
  });

  // 2. If a logo is provided, draw logo in the center
  if (style.logoUrl) {
    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = style.logoUrl;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Failed to load logo image'));
      });

      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Logo size ~22% of total canvas width
        const logoSize = Math.round(renderSize * 0.22);
        const padding = Math.round(logoSize * 0.12);
        const bgSize = logoSize + padding * 2;
        const x = (renderSize - bgSize) / 2;
        const y = (renderSize - bgSize) / 2;

        // Draw rounded background badge behind logo
        ctx.save();
        ctx.fillStyle = style.lightColor;
        ctx.beginPath();
        const radius = Math.round(bgSize * 0.2);
        ctx.roundRect(x, y, bgSize, bgSize, radius);
        ctx.fill();

        // Draw logo inside
        ctx.beginPath();
        const innerRadius = Math.round(logoSize * 0.18);
        ctx.roundRect(x + padding, y + padding, logoSize, logoSize, innerRadius);
        ctx.clip();
        ctx.drawImage(img, x + padding, y + padding, logoSize, logoSize);
        ctx.restore();
      }
    } catch {
      // Gracefully continue without logo if image load fails
    }
  }

  // Clear any inline width/height node-qrcode may have attached
  canvas.style.removeProperty('width');
  canvas.style.removeProperty('height');
}

export async function generateQRCodeDataUrl(
  text: string,
  style: QRStyle,
  renderSize: number = 800
): Promise<string> {
  const canvas = document.createElement('canvas');
  await renderQRCodeToCanvas(canvas, text, style, renderSize);
  return canvas.toDataURL('image/png');
}

export async function copyDataUrlToClipboard(dataUrl: string): Promise<boolean> {
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': blob,
      }),
    ]);
    return true;
  } catch {
    return false;
  }
}

export async function generateQRCodeSvg(text: string, style: QRStyle): Promise<string> {
  return await QRCode.toString(text.trim() || ' ', {
    type: 'svg',
    errorCorrectionLevel: style.errorCorrection,
    margin: style.margin,
    color: {
      dark: style.darkColor,
      light: style.lightColor,
    },
  });
}

export async function copyCanvasToClipboard(canvas: HTMLCanvasElement): Promise<boolean> {
  return new Promise((resolve) => {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'image/png': blob,
          }),
        ]);
        resolve(true);
      } catch {
        resolve(false);
      }
    }, 'image/png');
  });
}

export function downloadCanvasAsPng(canvas: HTMLCanvasElement, filename: string = 'qrcode.png') {
  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function downloadSvgString(svgStr: string, filename: string = 'qrcode.svg') {
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ================= 3. SCANNING & DECODING =================

export function parseDecodedText(text: string, source?: string): DecodedQR {
  const trimmed = text.trim();
  const timestamp = Date.now();

  // Wi-Fi detection
  if (trimmed.startsWith('WIFI:') || trimmed.startsWith('wifi:')) {
    const ssidMatch = trimmed.match(/S:([^;]+);/i);
    const passMatch = trimmed.match(/P:([^;]*);/i);
    const encMatch = trimmed.match(/T:([^;]+);/i);
    const hiddenMatch = trimmed.match(/H:([^;]+);/i);

    return {
      text: trimmed,
      type: 'wifi',
      timestamp,
      source,
      wifiData: {
        ssid: ssidMatch ? ssidMatch[1] : '',
        password: passMatch ? passMatch[1] : '',
        encryption: (encMatch ? encMatch[1] : 'WPA') as any,
        hidden: hiddenMatch ? hiddenMatch[1].toLowerCase() === 'true' : false,
      },
    };
  }

  // URL detection
  if (/^https?:\/\//i.test(trimmed) || /^(www\.)/i.test(trimmed)) {
    return {
      text: trimmed.startsWith('www.') ? `https://${trimmed}` : trimmed,
      type: 'url',
      timestamp,
      source,
    };
  }

  // Email detection
  if (trimmed.startsWith('mailto:') || /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(trimmed)) {
    return {
      text: trimmed.replace(/^mailto:/i, ''),
      type: 'email',
      timestamp,
      source,
    };
  }

  // Phone detection
  if (trimmed.startsWith('tel:') || /^\+?[0-9\s-]{7,15}$/.test(trimmed)) {
    return {
      text: trimmed.replace(/^tel:/i, ''),
      type: 'phone',
      timestamp,
      source,
    };
  }

  return {
    text: trimmed,
    type: 'text',
    timestamp,
    source,
  };
}

export function decodeFromImageData(imageData: ImageData, source?: string): DecodedQR | null {
  try {
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'attemptBoth',
    });
    if (code && code.data) {
      return parseDecodedText(code.data, source);
    }
  } catch {
    // Ignore decode error
  }
  return null;
}

export async function decodeQRFromFile(file: File): Promise<DecodedQR | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, img.width, img.height);
        const res = decodeFromImageData(imgData, file.name);
        resolve(res);
      };
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

// Scans all images on the active document page for QR codes
export async function scanPageForQRCodes(): Promise<DecodedQR[]> {
  const images = Array.from(document.querySelectorAll<HTMLImageElement>('img'));
  const found: DecodedQR[] = [];
  const seenTexts = new Set<string>();

  for (const img of images) {
    if (!img.src || img.naturalWidth < 30 || img.naturalHeight < 30) continue;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(img.naturalWidth, 1200);
      canvas.height = Math.min(img.naturalHeight, 1200);
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = decodeFromImageData(imgData, img.alt || img.src);

      if (decoded && !seenTexts.has(decoded.text)) {
        seenTexts.add(decoded.text);
        found.push(decoded);
      }
    } catch {
      // CORS might block canvas extraction for third-party cross-origin images
    }
  }

  return found;
}
