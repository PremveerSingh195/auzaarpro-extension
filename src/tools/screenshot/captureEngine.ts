import { CaptureFormat, CaptureProgress, CaptureResult, CropArea } from './types';

// Sleep helper
export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Wait for next browser paint
export const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/**
 * Message background service worker to capture visible tab
 */
export async function captureVisibleTabRaw(format: 'png' | 'jpeg' = 'png', quality = 0.95): Promise<string> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(
      { type: 'CAPTURE_VISIBLE_TAB', format, quality },
      (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response?.error) {
          reject(new Error(response.error));
        } else if (response?.dataUrl) {
          resolve(response.dataUrl);
        } else {
          reject(new Error('No image data returned from browser capture API.'));
        }
      }
    );
  });
}

/**
 * Load data URL into HTMLImageElement
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode captured image.'));
    img.src = src;
  });
}

/**
 * Export canvas to selected format
 */
export function canvasToDataUrl(canvas: HTMLCanvasElement, format: CaptureFormat, quality = 0.9): string {
  if (format === 'jpeg') {
    return canvas.toDataURL('image/jpeg', quality);
  }
  if (format === 'webp') {
    return canvas.toDataURL('image/webp', quality);
  }
  return canvas.toDataURL('image/png');
}

/**
 * Approximate byte size of a base64 DataURL
 */
export function calculateDataUrlSize(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.round((base64.length * 3) / 4);
}

/**
 * Format bytes into human readable string (e.g. 1.4 MB)
 */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * 1. Capture Visible Viewport
 */
export async function captureVisibleArea(
  format: CaptureFormat = 'png',
  quality = 0.9
): Promise<CaptureResult> {
  await sleep(100);
  const rawPng = await captureVisibleTabRaw('png');
  const img = await loadImage(rawPng);

  let finalDataUrl = rawPng;
  if (format !== 'png') {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0);
    finalDataUrl = canvasToDataUrl(canvas, format, quality);
  }

  return {
    dataUrl: finalDataUrl,
    width: img.naturalWidth,
    height: img.naturalHeight,
    sizeBytes: calculateDataUrlSize(finalDataUrl),
    format,
    timestamp: Date.now(),
    sourceUrl: window.location.href,
    pageTitle: document.title || 'Auzaar Pro Capture',
  };
}

/**
 * 2. Capture Selected Region / Area
 */
export async function captureSelectedArea(
  crop: CropArea,
  format: CaptureFormat = 'png',
  quality = 0.9
): Promise<CaptureResult> {
  await sleep(100);
  const rawPng = await captureVisibleTabRaw('png');
  const img = await loadImage(rawPng);

  // Compute exact scale ratio between captured image pixels and CSS viewport pixels
  const scaleX = img.naturalWidth / Math.max(1, window.innerWidth);
  const scaleY = img.naturalHeight / Math.max(1, window.innerHeight);

  const cropX = Math.max(0, Math.round(crop.x * scaleX));
  const cropY = Math.max(0, Math.round(crop.y * scaleY));
  const cropW = Math.min(img.naturalWidth - cropX, Math.max(1, Math.round(crop.width * scaleX)));
  const cropH = Math.min(img.naturalHeight - cropY, Math.max(1, Math.round(crop.height * scaleY)));

  const canvas = document.createElement('canvas');
  canvas.width = cropW;
  canvas.height = cropH;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  const finalDataUrl = canvasToDataUrl(canvas, format, quality);

  return {
    dataUrl: finalDataUrl,
    width: cropW,
    height: cropH,
    sizeBytes: calculateDataUrlSize(finalDataUrl),
    format,
    timestamp: Date.now(),
    sourceUrl: window.location.href,
    pageTitle: document.title || 'Auzaar Pro Region',
  };
}

/**
 * Helper to identify fixed/sticky elements so they don't repeat on multi-slice stitches
 */
function getFixedAndStickyElements(): HTMLElement[] {
  const elements: HTMLElement[] = [];
  const all = document.body.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    const el = all[i] as HTMLElement;
    if (el && el.nodeType === Node.ELEMENT_NODE) {
      const pos = window.getComputedStyle(el).position;
      if (pos === 'fixed' || pos === 'sticky') {
        elements.push(el);
      }
    }
  }
  return elements;
}

/**
 * 3. Full Page Scroll & Stitch
 */
export async function captureFullPage(
  format: CaptureFormat = 'png',
  quality = 0.9,
  onProgress?: (progress: CaptureProgress) => void
): Promise<CaptureResult> {
  const dpr = window.devicePixelRatio || 1;
  const viewportHeight = window.innerHeight;
  const viewportWidth = window.innerWidth;
  const scrollHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body.scrollHeight,
    document.documentElement.offsetHeight,
    document.body.offsetHeight,
    document.documentElement.clientHeight
  );

  const totalSlices = Math.max(1, Math.ceil(scrollHeight / viewportHeight));
  const canvas = document.createElement('canvas');
  let scaleX = dpr;
  let scaleY = dpr;

  // Initial estimate
  canvas.width = Math.round(viewportWidth * dpr);
  canvas.height = Math.round(scrollHeight * dpr);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const originalScrollY = window.scrollY;
  const originalScrollX = window.scrollX;

  // Manage fixed elements to avoid duplicate headers in slices 2..N
  const fixedElements = getFixedAndStickyElements();
  const savedVisibilities: string[] = [];
  let isFixedHidden = false;

  const hideFixedElements = () => {
    if (isFixedHidden) return;
    for (let i = 0; i < fixedElements.length; i++) {
      savedVisibilities[i] = fixedElements[i].style.visibility;
      fixedElements[i].style.visibility = 'hidden';
    }
    isFixedHidden = true;
  };

  const restoreFixedElements = () => {
    if (!isFixedHidden) return;
    for (let i = 0; i < fixedElements.length; i++) {
      fixedElements[i].style.visibility = savedVisibilities[i] || '';
    }
    isFixedHidden = false;
  };

  try {
    for (let slice = 0; slice < totalSlices; slice++) {
      const scrollYTarget = slice * viewportHeight;
      window.scrollTo(0, scrollYTarget);

      // Hide fixed headers starting from slice index 1
      if (slice === 1) {
        hideFixedElements();
      }

      onProgress?.({
        currentSlice: slice + 1,
        totalSlices,
        percentage: Math.round(((slice + 0.3) / totalSlices) * 100),
        statusText: `Scrolling & rendering section ${slice + 1} of ${totalSlices}…`,
      });

      // Allow 450ms for viewport repainting, lazy images, CSS transitions
      await sleep(480);

      const slicePng = await captureVisibleTabRaw('png');
      const sliceImg = await loadImage(slicePng);

      if (slice === 0) {
        scaleX = sliceImg.naturalWidth / Math.max(1, viewportWidth);
        scaleY = sliceImg.naturalHeight / Math.max(1, viewportHeight);
        canvas.width = Math.round(viewportWidth * scaleX);
        canvas.height = Math.round(scrollHeight * scaleY);
      }

      // In the last slice, calculate exact offset to prevent overlapping gaps
      const actualY = Math.min(scrollYTarget, Math.max(0, scrollHeight - viewportHeight));
      ctx.drawImage(sliceImg, 0, Math.round(actualY * scaleY));

      onProgress?.({
        currentSlice: slice + 1,
        totalSlices,
        percentage: Math.round(((slice + 1) / totalSlices) * 100),
        statusText: `Stitched section ${slice + 1} of ${totalSlices}`,
      });
    }
  } finally {
    restoreFixedElements();
    window.scrollTo(originalScrollX, originalScrollY);
  }

  const finalDataUrl = canvasToDataUrl(canvas, format, quality);

  return {
    dataUrl: finalDataUrl,
    width: canvas.width,
    height: canvas.height,
    sizeBytes: calculateDataUrlSize(finalDataUrl),
    format,
    timestamp: Date.now(),
    sourceUrl: window.location.href,
    pageTitle: document.title || 'Auzaar Pro Full Page',
  };
}

/**
 * 4. Capture Exact DOM Element
 */
export async function captureElement(
  element: Element,
  format: CaptureFormat = 'png',
  quality = 0.9
): Promise<CaptureResult> {
  // Scroll element into view smoothly if needed
  element.scrollIntoView({ behavior: 'auto', block: 'nearest', inline: 'nearest' });
  await sleep(200);

  const rect = element.getBoundingClientRect();
  const crop: CropArea = {
    x: Math.max(0, rect.left),
    y: Math.max(0, rect.top),
    width: Math.min(window.innerWidth - Math.max(0, rect.left), rect.width),
    height: Math.min(window.innerHeight - Math.max(0, rect.top), rect.height),
  };

  return captureSelectedArea(crop, format, quality);
}
