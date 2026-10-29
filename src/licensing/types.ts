export type LicenseStatus = 'free' | 'active';

export type LicensePlan = 'free' | 'lifetime' | 'pro' | 'trial';

export interface TrialState {
  startedAt?: number;
  expiresAt?: number;
  lastValidatedAt?: number;
  machineId?: string;
  signature?: string;
}

export interface LicenseState {
  status: LicenseStatus;
  plan: LicensePlan;
  licenseKey?: string;
  licenseInstanceId?: string;
  activatedAt?: number;
  expiresAt?: number;
  email?: string;
  deviceLimit?: number;
  machineId?: string;
  trial?: TrialState;
}

export type ThemePreference = 'dark' | 'light';

export type AccentColor =
  | 'purple'
  | 'blue'
  | 'green'
  | 'pink'
  | 'yellow'
  | 'orange';

export type SidebarPosition = 'right' | 'left' | 'top' | 'bottom';

export type SidebarIconSize = 'compact' | 'default' | 'large';

export interface ExtensionPreferences {
  theme: ThemePreference;
  accentColor: AccentColor;
  sidebarPosition: SidebarPosition;
  sidebarIconSize: SidebarIconSize;
  autoCopy: boolean;
  autoDownload: boolean;
  screenshotFormat: 'png' | 'jpeg';
  screenshotQuality: number;
}

export type SettingsTab = 'account' | 'appearance' | 'backup' | string;
