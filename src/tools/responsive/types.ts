export type DeviceCategory = 'mobile' | 'tablet' | 'laptop' | 'desktop';

export interface DeviceDef {
  id: string;
  name: string;
  category: DeviceCategory;
  width: number;
  height: number;
  isCustom?: boolean;
}

export interface ActiveDevice {
  instanceId: string;
  deviceId: string;
  name: string;
  category: DeviceCategory;
  width: number;
  height: number;
  isLandscape: boolean;
  scale: number;
  reloadKey: number;
}

export interface ResponsiveSettings {
  url: string;
  showLabels: boolean;
  layout: 'horizontal' | 'grid';
  globalScale: number; // 0 = auto-fit, >0 = manual percentage
}
