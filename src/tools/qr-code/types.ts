export type QRDataType = 'url' | 'text' | 'vcard' | 'wifi' | 'email' | 'sms' | 'phone';

export type QRErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface VCardData {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  company: string;
  title: string;
}

export interface WifiData {
  ssid: string;
  password: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}

export interface EmailData {
  address: string;
  subject: string;
  body: string;
}

export interface SmsData {
  phone: string;
  message: string;
}

export interface QRStyle {
  darkColor: string;
  lightColor: string;
  errorCorrection: QRErrorCorrection;
  margin: number;
  logoUrl?: string | null;
}

export interface ColorPreset {
  id: string;
  name: string;
  dark: string;
  light: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  { id: 'mono-dark', name: 'Classic Dark', dark: '#0a0a0c', light: '#ffffff' },
  { id: 'mono-gray', name: 'Slate', dark: '#1e293b', light: '#ffffff' },
  { id: 'navy', name: 'Midnight Navy', dark: '#0f172a', light: '#f8fafc' },
  { id: 'purple', name: 'Neon Purple', dark: '#7c3aed', light: '#ffffff' },
  { id: 'blue', name: 'Ocean Blue', dark: '#0284c7', light: '#ffffff' },
  { id: 'green', name: 'Emerald', dark: '#16a34a', light: '#ffffff' },
  { id: 'orange', name: 'Vibrant Orange', dark: '#ea580c', light: '#ffffff' },
  { id: 'pink', name: 'Hot Pink', dark: '#db2777', light: '#ffffff' },
];

export const ERROR_CORRECTION_DESCRIPTIONS: Record<QRErrorCorrection, string> = {
  L: '~7% RECOVERABLE',
  M: '~15% RECOVERABLE',
  Q: '~25% RECOVERABLE',
  H: '~30% RECOVERABLE',
};

export interface DecodedQR {
  text: string;
  type: 'url' | 'wifi' | 'email' | 'phone' | 'text';
  timestamp: number;
  source?: string;
  wifiData?: Partial<WifiData>;
}
