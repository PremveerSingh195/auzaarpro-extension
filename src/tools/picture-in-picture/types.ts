export interface VideoItem {
  id: string;
  src: string;
  title: string;
  currentTime: number;
  duration: number;
  paused: boolean;
  muted: boolean;
  volume: number;
  playbackRate: number;
  isPip: boolean;
  videoWidth: number;
  videoHeight: number;
  element: HTMLVideoElement;
}

export interface PipSettings {
  autoPipOnTabSwitch: boolean;
  bypassRestrictions: boolean;
  playbackSpeed: number;
}
