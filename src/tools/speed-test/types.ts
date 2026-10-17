export type SpeedTestPhase = 'idle' | 'ping' | 'download' | 'upload' | 'complete' | 'error';

export type ConnectionMode = 'multi' | 'single';

export interface SpeedServer {
  id: string;
  name: string;
  location: string;
  country: string;
  sponsor: string;
  pingUrl: string;
  downloadUrl: string;
  uploadUrl: string;
}

export interface SpeedMetrics {
  phase: SpeedTestPhase;
  ping: number | null; // idle ping in ms
  downPing: number | null; // loaded ping during download in ms
  upPing: number | null; // loaded ping during upload in ms
  jitter: number | null; // jitter in ms
  downloadSpeed: number; // in Mbps
  uploadSpeed: number; // in Mbps
  currentSpeed: number; // real-time instantaneous speed for gauge
  ip: string;
  isp: string;
  city: string;
  country: string;
  server: SpeedServer;
  connectionMode: ConnectionMode;
  userRating?: number;
}

export interface CapabilityScores {
  browsing: { score: number; label: string };
  gaming: { score: number; label: string };
  streaming: { score: number; label: string };
  videoCall: { score: number; label: string };
}
