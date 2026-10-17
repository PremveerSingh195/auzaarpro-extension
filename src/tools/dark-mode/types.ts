export interface DarkModeConfig {
  enabled: boolean;
  brightness: number;
  contrast: number;
  preserveMedia: boolean;
  autoApply: boolean;
}

export const DEFAULT_DARK_MODE_CONFIG: DarkModeConfig = {
  enabled: false,
  brightness: 0.88,
  contrast: 0.95,
  preserveMedia: true,
  autoApply: true,
};
