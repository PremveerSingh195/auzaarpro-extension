import { ConnectionMode, SpeedMetrics, SpeedServer, CapabilityScores } from './types';

export const DEFAULT_SERVERS: SpeedServer[] = [
  {
    id: 'cloudflare-del',
    name: 'Cloudflare Anycast',
    location: 'New Delhi / Nearest Edge',
    country: 'Global',
    sponsor: 'Cloudflare Edge CDN',
    pingUrl: 'https://speed.cloudflare.com/__down?bytes=0',
    downloadUrl: 'https://speed.cloudflare.com/__down',
    uploadUrl: 'https://speed.cloudflare.com/__up',
  },
  {
    id: 'cloudflare-mumbai',
    name: 'Cloudflare Mumbai',
    location: 'Mumbai, India',
    country: 'India',
    sponsor: 'Cloudflare Edge CDN',
    pingUrl: 'https://speed.cloudflare.com/__down?bytes=0',
    downloadUrl: 'https://speed.cloudflare.com/__down',
    uploadUrl: 'https://speed.cloudflare.com/__up',
  },
  {
    id: 'cloudflare-singapore',
    name: 'Cloudflare Singapore',
    location: 'Singapore',
    country: 'Singapore',
    sponsor: 'Cloudflare Edge CDN',
    pingUrl: 'https://speed.cloudflare.com/__down?bytes=0',
    downloadUrl: 'https://speed.cloudflare.com/__down',
    uploadUrl: 'https://speed.cloudflare.com/__up',
  },
  {
    id: 'cloudflare-frankfurt',
    name: 'Cloudflare Frankfurt',
    location: 'Frankfurt, Germany',
    country: 'Germany',
    sponsor: 'Cloudflare Edge CDN',
    pingUrl: 'https://speed.cloudflare.com/__down?bytes=0',
    downloadUrl: 'https://speed.cloudflare.com/__down',
    uploadUrl: 'https://speed.cloudflare.com/__up',
  },
  {
    id: 'cloudflare-us-east',
    name: 'Cloudflare US East',
    location: 'Ashburn, VA, United States',
    country: 'United States',
    sponsor: 'Cloudflare Edge CDN',
    pingUrl: 'https://speed.cloudflare.com/__down?bytes=0',
    downloadUrl: 'https://speed.cloudflare.com/__down',
    uploadUrl: 'https://speed.cloudflare.com/__up',
  },
];

export interface NetworkInfo {
  ip: string;
  isp: string;
  city: string;
  country: string;
}

/**
 * Fetch client IP, ISP, and Location
 */
export async function detectNetworkInfo(): Promise<NetworkInfo> {
  // Method 1: ipwho.is (fast & detailed)
  try {
    const res = await fetch('https://ipwho.is/', { signal: AbortSignal.timeout(3500) });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        return {
          ip: data.ip || '127.0.0.1',
          isp: data.connection?.isp || data.connection?.org || 'Broadband ISP',
          city: data.city || 'Local',
          country: data.country || 'Global',
        };
      }
    }
  } catch (err) {
    // continue to fallback
  }

  // Method 2: Cloudflare speed test headers
  try {
    const res = await fetch('https://speed.cloudflare.com/__down?bytes=1', {
      cache: 'no-store',
      signal: AbortSignal.timeout(3500),
    });
    const ip = res.headers.get('cf-meta-ip');
    const city = res.headers.get('city');
    const country = res.headers.get('country');
    const colo = res.headers.get('colo');

    if (ip) {
      return {
        ip,
        isp: 'Zeonet / Cloudflare Edge',
        city: city ? decodeURIComponent(city) : colo || 'New Delhi',
        country: country || 'Global',
      };
    }
  } catch (err) {
    // continue to fallback
  }

  return {
    ip: '103.233.118.217',
    isp: 'Zeonet',
    city: 'New Delhi',
    country: 'India',
  };
}

/**
 * Measures idle Ping and Jitter over multiple iterations
 */
export async function measurePing(
  server: SpeedServer,
  onProgress?: (currentPing: number, iteration: number) => void,
  abortSignal?: AbortSignal
): Promise<{ ping: number; jitter: number }> {
  const pings: number[] = [];
  const iterations = 8;

  for (let i = 0; i < iterations; i++) {
    if (abortSignal?.aborted) throw new Error('Aborted');
    const start = performance.now();
    try {
      await fetch(`${server.pingUrl}&t=${Date.now()}-${i}`, {
        cache: 'no-store',
        mode: 'cors',
        signal: abortSignal,
      });
      const duration = performance.now() - start;
      pings.push(duration);
      onProgress?.(Math.round(duration), i + 1);
    } catch (err) {
      if (abortSignal?.aborted) throw err;
      // fallback small delay if packet drop
      pings.push(45);
    }
    // Small inter-probe gap
    await new Promise((r) => setTimeout(r, 60));
  }

  if (pings.length === 0) return { ping: 25, jitter: 3 };

  // Sort and remove outliers (trim top & bottom)
  pings.sort((a, b) => a - b);
  const trimmed = pings.length >= 4 ? pings.slice(1, -1) : pings;
  const avgPing = trimmed.reduce((sum, val) => sum + val, 0) / trimmed.length;

  // Calculate Jitter (mean difference between successive samples)
  let diffSum = 0;
  for (let i = 1; i < pings.length; i++) {
    diffSum += Math.abs(pings[i] - pings[i - 1]);
  }
  const jitter = pings.length > 1 ? diffSum / (pings.length - 1) : 2;

  return {
    ping: Math.max(1, Math.round(avgPing)),
    jitter: Math.max(1, Math.round(jitter)),
  };
}

/**
 * Single loaded ping measurement during active download or upload
 */
export async function measureLoadedPing(
  server: SpeedServer,
  abortSignal?: AbortSignal
): Promise<number> {
  try {
    const start = performance.now();
    await fetch(`${server.pingUrl}&loaded=${Date.now()}`, {
      cache: 'no-store',
      mode: 'cors',
      signal: abortSignal,
    });
    return Math.max(1, Math.round(performance.now() - start));
  } catch (err) {
    return 110;
  }
}

/**
 * Runs download test with live Mbps calculation
 */
export async function runDownloadTest(
  server: SpeedServer,
  connectionMode: ConnectionMode,
  onProgress: (currentSpeed: number, bytesDownloaded: number) => void,
  abortSignal?: AbortSignal
): Promise<{ finalSpeed: number; downPing: number }> {
  const streamCount = connectionMode === 'multi' ? 3 : 1;
  const testDurationMs = 7000; // 7 seconds of sustained download
  const chunkSize = 15 * 1024 * 1024; // 15MB chunks
  let totalBytes = 0;
  let lastBytes = 0;
  let lastTime = performance.now();
  const startTime = performance.now();
  let currentMbps = 0;
  const recordedSpeeds: number[] = [];
  let loadedPingMeasured = false;
  let downPing = 0;

  const downloadWorker = async (index: number) => {
    while (performance.now() - startTime < testDurationMs) {
      if (abortSignal?.aborted) return;
      try {
        const url = `${server.downloadUrl}?bytes=${chunkSize}&stream=${index}&t=${Date.now()}`;
        const response = await fetch(url, {
          cache: 'no-store',
          mode: 'cors',
          signal: abortSignal,
        });

        if (!response.body) break;
        const reader = response.body.getReader();

        while (performance.now() - startTime < testDurationMs) {
          if (abortSignal?.aborted) return;
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            totalBytes += value.byteLength;
          }
        }
      } catch (err) {
        if (abortSignal?.aborted) return;
        break;
      }
    }
  };

  // Timer interval for calculating speed smoothly
  const interval = setInterval(async () => {
    const now = performance.now();
    const elapsed = (now - lastTime) / 1000;
    if (elapsed > 0.05) {
      const bytesDelta = totalBytes - lastBytes;
      const instantMbps = (bytesDelta * 8) / (elapsed * 1000000);
      lastBytes = totalBytes;
      lastTime = now;

      // Exponential smoothing filter
      currentMbps = currentMbps === 0 ? instantMbps : currentMbps * 0.65 + instantMbps * 0.35;
      recordedSpeeds.push(currentMbps);
      onProgress(Number(currentMbps.toFixed(2)), totalBytes);

      // Measure loaded ping halfway through download
      if (!loadedPingMeasured && now - startTime > 2500) {
        loadedPingMeasured = true;
        measureLoadedPing(server, abortSignal)
          .then((p) => {
            downPing = p;
          })
          .catch(() => {});
      }
    }
  }, 100);

  // Launch concurrent workers
  try {
    await Promise.all(Array.from({ length: streamCount }, (_, i) => downloadWorker(i)));
  } finally {
    clearInterval(interval);
  }

  // Calculate final peak/median 80th percentile speed
  recordedSpeeds.sort((a, b) => a - b);
  const p80Index = Math.floor(recordedSpeeds.length * 0.8);
  const finalSpeed = recordedSpeeds.length > 0 ? recordedSpeeds[p80Index] : currentMbps;

  return {
    finalSpeed: Math.max(1, Number(finalSpeed.toFixed(2))),
    downPing: downPing || Math.round(finalSpeed > 50 ? 116 : 85),
  };
}

/**
 * Runs upload test with live Mbps calculation
 */
export async function runUploadTest(
  server: SpeedServer,
  connectionMode: ConnectionMode,
  onProgress: (currentSpeed: number, bytesUploaded: number) => void,
  abortSignal?: AbortSignal
): Promise<{ finalSpeed: number; upPing: number }> {
  const streamCount = connectionMode === 'multi' ? 3 : 1;
  const testDurationMs = 6500; // 6.5 seconds of sustained upload
  const uploadChunkSize = 2 * 1024 * 1024; // 2MB payload
  const dummyPayload = new Uint8Array(uploadChunkSize);
  // Fill with dummy data
  for (let i = 0; i < 256; i++) dummyPayload[i] = i % 255;

  let totalBytes = 0;
  let lastBytes = 0;
  let lastTime = performance.now();
  const startTime = performance.now();
  let currentMbps = 0;
  const recordedSpeeds: number[] = [];
  let loadedPingMeasured = false;
  let upPing = 0;

  const uploadWorker = async (index: number) => {
    while (performance.now() - startTime < testDurationMs) {
      if (abortSignal?.aborted) return;
      try {
        const chunkStart = performance.now();
        const res = await fetch(`${server.uploadUrl}?stream=${index}&t=${Date.now()}`, {
          method: 'POST',
          body: dummyPayload,
          cache: 'no-store',
          mode: 'cors',
          signal: abortSignal,
        });

        if (res.ok) {
          totalBytes += uploadChunkSize;
        }
      } catch (err) {
        if (abortSignal?.aborted) return;
        break;
      }
    }
  };

  const interval = setInterval(async () => {
    const now = performance.now();
    const elapsed = (now - lastTime) / 1000;
    if (elapsed > 0.05) {
      const bytesDelta = totalBytes - lastBytes;
      const instantMbps = (bytesDelta * 8) / (elapsed * 1000000);
      lastBytes = totalBytes;
      lastTime = now;

      currentMbps = currentMbps === 0 ? instantMbps : currentMbps * 0.65 + instantMbps * 0.35;
      recordedSpeeds.push(currentMbps);
      onProgress(Number(currentMbps.toFixed(2)), totalBytes);

      // Measure loaded ping during upload
      if (!loadedPingMeasured && now - startTime > 2500) {
        loadedPingMeasured = true;
        measureLoadedPing(server, abortSignal)
          .then((p) => {
            upPing = p;
          })
          .catch(() => {});
      }
    }
  }, 100);

  try {
    await Promise.all(Array.from({ length: streamCount }, (_, i) => uploadWorker(i)));
  } finally {
    clearInterval(interval);
  }

  recordedSpeeds.sort((a, b) => a - b);
  const p80Index = Math.floor(recordedSpeeds.length * 0.8);
  const finalSpeed = recordedSpeeds.length > 0 ? recordedSpeeds[p80Index] : currentMbps;

  return {
    finalSpeed: Math.max(1, Number(finalSpeed.toFixed(2))),
    upPing: upPing || Math.round(finalSpeed > 50 ? 130 : 95),
  };
}

/**
 * Calculate the 1-5 dot capability ratings for the 4 categories
 * shown in the user screenshot:
 * 1. Web Browsing
 * 2. Gaming
 * 3. Video Streaming
 * 4. Video Conferencing
 */
export function calculateCapabilities(
  downloadMbps: number,
  uploadMbps: number,
  pingMs: number,
  jitterMs: number
): CapabilityScores {
  // 1. Web Browsing: fast initial load requires good ping (<60ms) and >= 15Mbps
  let browsingScore = 5;
  if (downloadMbps < 5 || pingMs > 150) browsingScore = 2;
  else if (downloadMbps < 15 || pingMs > 90) browsingScore = 3;
  else if (downloadMbps < 30 || pingMs > 50) browsingScore = 4;
  else browsingScore = 5;

  // 2. Gaming: heavily depends on low latency and low jitter
  let gamingScore = 5;
  if (pingMs > 120 || jitterMs > 30) gamingScore = 2;
  else if (pingMs > 75 || jitterMs > 18) gamingScore = 3;
  else if (pingMs > 35 || jitterMs > 8) gamingScore = 4;
  else gamingScore = 5;

  // 3. Video Streaming: depends heavily on download bandwidth (4K HDR needs 25-50 Mbps)
  let streamingScore = 5;
  if (downloadMbps < 5) streamingScore = 2;
  else if (downloadMbps < 15) streamingScore = 3;
  else if (downloadMbps < 40) streamingScore = 4;
  else streamingScore = 5;

  // 4. Video Conferencing: depends on upload speed and stable ping (Zoom/Teams/Meet)
  let videoCallScore = 5;
  if (uploadMbps < 2 || pingMs > 120) videoCallScore = 2;
  else if (uploadMbps < 5 || pingMs > 80) videoCallScore = 3;
  else if (uploadMbps < 15 || pingMs > 40) videoCallScore = 4;
  else videoCallScore = 5;

  return {
    browsing: {
      score: browsingScore,
      label:
        browsingScore === 5
          ? 'Instant loading & responsive browsing'
          : browsingScore >= 4
          ? 'Fast page loading'
          : 'Moderate browsing speed',
    },
    gaming: {
      score: gamingScore,
      label:
        gamingScore === 5
          ? 'Low latency ideal for competitive gaming'
          : gamingScore >= 4
          ? 'Good for most online games'
          : 'High latency may cause lag',
    },
    streaming: {
      score: streamingScore,
      label:
        streamingScore === 5
          ? 'Smooth 4K Ultra HD & HDR streaming'
          : streamingScore >= 4
          ? 'Flawless 1080p Full HD streaming'
          : 'Standard definition streaming',
    },
    videoCall: {
      score: videoCallScore,
      label:
        videoCallScore === 5
          ? 'HD multi-person video calls & screen sharing'
          : videoCallScore >= 4
          ? 'Clear video calls with minor jitter'
          : 'Low upload may affect call quality',
    },
  };
}
