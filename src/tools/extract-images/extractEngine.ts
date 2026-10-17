import JSZip from 'jszip';
import { ExtractedImage, ImageType } from './types';

// Helper to determine if an element belongs to Auzaar Pro's Shadow DOM
function isAuzaarElement(el: Element): boolean {
  return !!el.closest('tool-box-root, auzaar-pro-root') || el.tagName.toLowerCase() === 'tool-box-root' || el.tagName.toLowerCase() === 'auzaar-pro-root';
}
const isToolBoxElement = isAuzaarElement;

// Clean and extract a friendly filename from URL
export function getFilenameFromUrl(url: string, fallbackType: ImageType = 'image'): string {
  try {
    if (url.startsWith('data:image/')) {
      const mime = url.substring(11, url.indexOf(';'));
      const ext = mime.replace('svg+xml', 'svg').replace('jpeg', 'jpg');
      return `data-asset-${Date.now().toString(36).slice(-4)}.${ext}`;
    }

    const parsed = new URL(url);
    const pathname = parsed.pathname;
    const rawName = pathname.substring(pathname.lastIndexOf('/') + 1);
    const cleanName = decodeURIComponent(rawName).replace(/[?#].*$/, '');

    if (cleanName && cleanName.includes('.')) {
      return cleanName;
    }

    if (cleanName) {
      return `${cleanName}.png`;
    }
  } catch {
    // Ignore URL parse error
  }

  if (fallbackType === 'favicon') return 'favicon.ico';
  if (fallbackType === 'svg') return 'vector.svg';
  return `image-${Date.now().toString(36).slice(-4)}.png`;
}

// Determine image format (png, jpg, svg, webp, gif, ico)
export function getFormatFromUrl(url: string): string {
  if (url.startsWith('data:image/svg+xml')) return 'svg';
  if (url.startsWith('data:image/')) {
    const mime = url.substring(11, url.indexOf(';'));
    return mime.replace('jpeg', 'jpg');
  }

  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.svg')) return 'svg';
  if (clean.endsWith('.png')) return 'png';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'jpg';
  if (clean.endsWith('.webp')) return 'webp';
  if (clean.endsWith('.gif')) return 'gif';
  if (clean.endsWith('.ico')) return 'ico';
  if (clean.endsWith('.avif')) return 'avif';

  return 'png';
}

// Categorize image by size
export function getSizeCategory(w: number, h: number): 'small' | 'medium' | 'large' {
  const maxDim = Math.max(w, h);
  if (maxDim <= 128) return 'small';
  if (maxDim <= 600) return 'medium';
  return 'large';
}

// Extract all images, favicons, SVGs, and CSS backgrounds from the active webpage
export function extractImagesFromPage(): ExtractedImage[] {
  const imageMap = new Map<string, ExtractedImage>();

  const addImage = (
    rawUrl: string,
    type: ImageType,
    alt: string = '',
    title: string = '',
    width: number = 0,
    height: number = 0,
    element: Element | null = null
  ) => {
    if (!rawUrl) return;

    let absoluteUrl = rawUrl.trim();
    if (!absoluteUrl || absoluteUrl === 'about:blank' || absoluteUrl.startsWith('javascript:')) {
      return;
    }

    // Resolve relative URLs to absolute
    if (!absoluteUrl.startsWith('data:') && !absoluteUrl.startsWith('blob:')) {
      try {
        absoluteUrl = new URL(absoluteUrl, window.location.href).href;
      } catch {
        return;
      }
    }

    // Deduplicate: If already present, update element or dimensions if better
    if (imageMap.has(absoluteUrl)) {
      const existing = imageMap.get(absoluteUrl)!;
      if ((!existing.width || !existing.height) && width && height) {
        existing.width = width;
        existing.height = height;
        existing.sizeCategory = getSizeCategory(width, height);
      }
      if (!existing.element && element) {
        existing.element = element;
      }
      return;
    }

    const filename = getFilenameFromUrl(absoluteUrl, type);
    const format = getFormatFromUrl(absoluteUrl);
    const sizeCategory = getSizeCategory(width || 120, height || 120);

    const imageItem: ExtractedImage = {
      id: `img-${imageMap.size + 1}-${Math.random().toString(36).slice(2, 7)}`,
      src: absoluteUrl,
      type,
      alt: alt || filename,
      title: title || filename,
      width: width || 0,
      height: height || 0,
      sizeCategory,
      filename,
      format,
      element,
    };

    imageMap.set(absoluteUrl, imageItem);

    // Asynchronously update natural dimensions if 0
    if ((!width || !height) && !absoluteUrl.startsWith('data:image/svg')) {
      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth && probe.naturalHeight) {
          imageItem.width = probe.naturalWidth;
          imageItem.height = probe.naturalHeight;
          imageItem.sizeCategory = getSizeCategory(probe.naturalWidth, probe.naturalHeight);
        }
      };
      probe.src = absoluteUrl;
    }
  };

  // 1. Scan Favicons from <link> tags
  const linkIcons = document.querySelectorAll(
    'link[rel*="icon"], link[rel="apple-touch-icon"], link[rel="apple-touch-icon-precomposed"], link[rel="mask-icon"]'
  );
  linkIcons.forEach((link) => {
    if (isAuzaarElement(link)) return;
    const href = link.getAttribute('href');
    if (href) {
      addImage(href, 'favicon', 'Website Favicon', 'Favicon', 64, 64, link as HTMLElement);
    }
  });

  // Default fallback favicon (/favicon.ico)
  try {
    const defaultFavicon = new URL('/favicon.ico', window.location.origin).href;
    addImage(defaultFavicon, 'favicon', 'Default Favicon', 'Favicon', 32, 32);
  } catch {}

  // 2. Scan standard <img> tags
  const imgElements = document.querySelectorAll('img');
  imgElements.forEach((img) => {
    if (isAuzaarElement(img)) return;

    const src = img.currentSrc || img.src || img.getAttribute('data-src') || img.getAttribute('data-original');
    if (src) {
      const w = img.naturalWidth || img.clientWidth || parseInt(img.getAttribute('width') || '0', 10);
      const h = img.naturalHeight || img.clientHeight || parseInt(img.getAttribute('height') || '0', 10);
      addImage(src, 'image', img.alt || '', img.title || '', w, h, img);
    }

    // Also parse candidates from srcset if available
    const srcset = img.getAttribute('srcset');
    if (srcset) {
      const candidates = srcset.split(',').map((s) => s.trim().split(/\s+/)[0]);
      candidates.forEach((candUrl) => {
        if (candUrl) addImage(candUrl, 'image', img.alt || '', img.title || '', 0, 0, img);
      });
    }
  });

  // 3. Scan <picture> and <source> elements
  const pictureSources = document.querySelectorAll('picture source');
  pictureSources.forEach((source) => {
    if (isAuzaarElement(source)) return;
    const srcset = source.getAttribute('srcset');
    if (srcset) {
      const candidates = srcset.split(',').map((s) => s.trim().split(/\s+/)[0]);
      candidates.forEach((candUrl) => {
        if (candUrl) addImage(candUrl, 'image', 'Picture source image', '', 0, 0, source as HTMLElement);
      });
    }
  });

  // 4. Scan inline <svg> elements and convert to data URLs
  const svgElements = document.querySelectorAll('svg');
  let svgCount = 0;
  svgElements.forEach((svg) => {
    if (isAuzaarElement(svg)) return;
    try {
      const serializer = new XMLSerializer();
      let svgString = serializer.serializeToString(svg);

      if (!svgString.includes('xmlns="http://www.w3.org/2000/svg"')) {
        svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      }

      const rect = svg.getBoundingClientRect();
      const w = Math.round(rect.width) || parseInt(svg.getAttribute('width') || '0', 10) || 64;
      const h = Math.round(rect.height) || parseInt(svg.getAttribute('height') || '0', 10) || 64;

      if (!svgString.includes('viewBox=') && w > 0 && h > 0) {
        svgString = svgString.replace('<svg', `<svg viewBox="0 0 ${w} ${h}"`);
      }

      // Only include valid visual SVGs
      if (w > 8 && h > 8 && svgString.length > 50) {
        svgCount++;
        const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
        addImage(dataUrl, 'svg', `Vector SVG ${svgCount}`, `Vector graphic`, w, h, svg);
      }
    } catch {}
  });

  // 5. Scan elements with CSS background-image
  const allElements = document.querySelectorAll('div, section, header, footer, a, button, span, main, article');
  allElements.forEach((el) => {
    if (isAuzaarElement(el)) return;
    try {
      const bg = window.getComputedStyle(el).backgroundImage;
      if (bg && bg !== 'none' && bg.startsWith('url(')) {
        const matches = bg.match(/url\((?:['"]?)(.*?)(?:['"]?)\)/);
        if (matches && matches[1]) {
          const rect = el.getBoundingClientRect();
          addImage(
            matches[1],
            'background',
            'Background image',
            '',
            Math.round(rect.width) || 0,
            Math.round(rect.height) || 0,
            el as HTMLElement
          );
        }
      }
    } catch {}
  });

  return Array.from(imageMap.values());
}

// Observe DOM for dynamic/lazy-loaded images
export function observePageImages(onImagesUpdated: (images: ExtractedImage[]) => void): () => void {
  let timer: any = null;

  const handleMutation = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const images = extractImagesFromPage();
      onImagesUpdated(images);
    }, 400);
  };

  const observer = new MutationObserver(handleMutation);
  observer.observe(document.body || document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src', 'srcset', 'data-src', 'style', 'class'],
  });

  return () => {
    clearTimeout(timer);
    observer.disconnect();
  };
}

// Fetch image blob safely (bypassing CORS via background script fallback if needed)
export async function fetchImageBlob(url: string): Promise<Blob | null> {
  // 1. Data URLs
  if (url.startsWith('data:')) {
    try {
      const res = await fetch(url);
      return await res.blob();
    } catch {
      return null;
    }
  }

  // 2. Direct fetch
  try {
    const res = await fetch(url);
    if (res.ok) {
      return await res.blob();
    }
  } catch {
    // CORS or network error, proceed to background fetch fallback
  }

  // 3. Fallback: Extension background service worker fetch
  try {
    if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
      const response = await new Promise<{ dataUrl?: string; error?: string }>((resolve) => {
        chrome.runtime.sendMessage({ type: 'FETCH_IMAGE_DATA', url }, (res) => {
          resolve(res || {});
        });
      });

      if (response?.dataUrl) {
        const res = await fetch(response.dataUrl);
        return await res.blob();
      }
    }
  } catch (err) {
    console.warn('[Auzaar Pro] Background image fetch fallback failed:', err);
  }

  return null;
}

// Trigger single image download
export function downloadSingleImage(image: ExtractedImage): void {
  const filename = image.filename || `image-${Date.now()}.${image.format || 'png'}`;

  try {
    if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
      chrome.runtime.sendMessage({
        type: 'DOWNLOAD_IMAGE',
        url: image.src,
        filename,
      });
      return;
    }
  } catch {}

  // Fallback anchor download
  const link = document.createElement('a');
  link.href = image.src;
  link.download = filename;
  link.target = '_blank';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Bundle and download selected images as a ZIP file
export async function downloadImagesAsZip(
  images: ExtractedImage[],
  onProgress?: (current: number, total: number) => void
): Promise<void> {
  if (!images.length) return;

  const zip = new JSZip();
  const domainName = window.location.hostname.replace(/[^a-zA-Z0-9.-]/g, '_') || 'page';
  const folder = zip.folder(`${domainName}-images`) || zip;

  const usedFilenames = new Set<string>();
  let completedCount = 0;

  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    try {
      const blob = await fetchImageBlob(img.src);
      if (blob) {
        let baseName = img.filename || `image-${i + 1}.${img.format || 'png'}`;
        // Prevent duplicate filename collision inside zip
        let finalName = baseName;
        let counter = 1;
        while (usedFilenames.has(finalName)) {
          const parts = baseName.split('.');
          if (parts.length > 1) {
            const ext = parts.pop();
            finalName = `${parts.join('.')}_${counter}.${ext}`;
          } else {
            finalName = `${baseName}_${counter}`;
          }
          counter++;
        }
        usedFilenames.add(finalName);
        folder.file(finalName, blob);
      }
    } catch (err) {
      console.warn(`[Auzaar Pro] Failed to add image to zip: ${img.src}`, err);
    }

    completedCount++;
    onProgress?.(completedCount, images.length);
  }

  // Generate ZIP file
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const zipUrl = URL.createObjectURL(zipBlob);
  const zipFilename = `${domainName}-images-${Date.now()}.zip`;

  // Download
  try {
    if (typeof chrome !== 'undefined' && chrome?.runtime?.sendMessage) {
      chrome.runtime.sendMessage({
        type: 'DOWNLOAD_IMAGE',
        url: zipUrl,
        filename: zipFilename,
      });
      setTimeout(() => URL.revokeObjectURL(zipUrl), 30000);
      return;
    }
  } catch {}

  const link = document.createElement('a');
  link.href = zipUrl;
  link.download = zipFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(zipUrl), 30000);
}

// Copy image URL to clipboard
export async function copyImageUrl(url: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    // Fallback
    const input = document.createElement('input');
    input.value = url;
    document.body.appendChild(input);
    input.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(input);
    return ok;
  }
}

// Highlight element on webpage when hovered or inspected
export function highlightElementOnPage(element?: Element | null): void {
  if (!element || isAuzaarElement(element)) return;

  try {
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });

    if ('style' in element) {
      const styledEl = element as HTMLElement;
      const originalTransition = styledEl.style.transition;
      const originalOutline = styledEl.style.outline;
      const originalBoxShadow = styledEl.style.boxShadow;

      styledEl.style.transition = 'outline 0.15s ease, box-shadow 0.15s ease';
      styledEl.style.outline = '3px solid #22c55e';
      styledEl.style.boxShadow = '0 0 24px rgba(34, 197, 94, 0.7)';

      setTimeout(() => {
        styledEl.style.outline = originalOutline;
        styledEl.style.boxShadow = originalBoxShadow;
        styledEl.style.transition = originalTransition;
      }, 1800);
    }
  } catch {}
}
