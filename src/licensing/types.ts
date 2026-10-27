export type LicenseStatus = 'trial' | 'active' | 'expired' | 'revoked';

export type LicensePlan = 'trial' | 'pro' | 'lifetime' | 'team';

export interface TrialState {
  startedAt: number; // timestamp in ms
  expiresAt: number; // timestamp in ms (startedAt + 7 days)
  lastValidatedAt: number; // monotonicity check timestamp
  machineId: string; // unique anonymous installation ID
  signature: string; // tamper protection hash
}

export interface LicenseState {
  status: LicenseStatus;
  plan: LicensePlan;
  licenseKey?: string;
  licenseInstanceId?: string;
  activatedAt?: number;
  expiresAt?: number; // for subscriptions or trial
  email?: string;
  deviceLimit?: number;
  machineId: string;
  trial: TrialState;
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
