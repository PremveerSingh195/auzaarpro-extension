import { DeviceDef } from './types';

export const PRESET_DEVICES: DeviceDef[] = [
  // --- MOBILE ---
  { id: 'iphone-15-pro-max', name: 'iPhone 15 Pro Max', category: 'mobile', width: 430, height: 932 },
  { id: 'iphone-15-pro', name: 'iPhone 15 Pro', category: 'mobile', width: 393, height: 852 },
  { id: 'iphone-15', name: 'iPhone 15', category: 'mobile', width: 390, height: 844 },
  { id: 'iphone-14-pro', name: 'iPhone 14 Pro', category: 'mobile', width: 393, height: 852 },
  { id: 'iphone-14', name: 'iPhone 14', category: 'mobile', width: 390, height: 844 },
  { id: 'iphone-se', name: 'iPhone SE', category: 'mobile', width: 375, height: 667 },
  { id: 'galaxy-s24-ultra', name: 'Galaxy S24 Ultra', category: 'mobile', width: 412, height: 915 },
  { id: 'galaxy-s24', name: 'Galaxy S24', category: 'mobile', width: 360, height: 800 },
  { id: 'galaxy-s23', name: 'Galaxy S23', category: 'mobile', width: 360, height: 780 },
  { id: 'pixel-8-pro', name: 'Pixel 8 Pro', category: 'mobile', width: 412, height: 915 },
  { id: 'pixel-8', name: 'Pixel 8', category: 'mobile', width: 412, height: 915 },
  { id: 'pixel-7', name: 'Pixel 7', category: 'mobile', width: 412, height: 915 },

  // --- TABLET ---
  { id: 'ipad-pro-12-9', name: 'iPad Pro 12.9"', category: 'tablet', width: 1024, height: 1366 },
  { id: 'ipad-pro-11', name: 'iPad Pro 11"', category: 'tablet', width: 834, height: 1194 },
  { id: 'ipad-air', name: 'iPad Air', category: 'tablet', width: 820, height: 1180 },
  { id: 'ipad-mini', name: 'iPad Mini', category: 'tablet', width: 744, height: 1133 },
  { id: 'galaxy-tab-s9', name: 'Galaxy Tab S9', category: 'tablet', width: 800, height: 1280 },
  { id: 'surface-pro-9', name: 'Surface Pro 9', category: 'tablet', width: 912, height: 1368 },

  // --- LAPTOP ---
  { id: 'macbook-air-13', name: 'MacBook Air 13"', category: 'laptop', width: 1280, height: 832 },
  { id: 'macbook-pro-14', name: 'MacBook Pro 14"', category: 'laptop', width: 1512, height: 982 },
  { id: 'macbook-pro-16', name: 'MacBook Pro 16"', category: 'laptop', width: 1728, height: 1117 },
  { id: 'chromebook-11', name: 'Chromebook 11', category: 'laptop', width: 1366, height: 768 },

  // --- DESKTOP ---
  { id: 'desktop-1080p', name: 'Desktop 1080p', category: 'desktop', width: 1920, height: 1080 },
  { id: 'desktop-1440p', name: 'Desktop 1440p', category: 'desktop', width: 2560, height: 1440 },
  { id: 'desktop-4k', name: 'Desktop 4K', category: 'desktop', width: 3840, height: 2160 },
  { id: 'imac-24', name: 'iMac 24"', category: 'desktop', width: 2240, height: 1260 },
];

export const DEFAULT_WORKSPACE_DEVICE_IDS = [
  'iphone-14-pro',
  'ipad-pro-12-9',
  'macbook-air-13',
];
