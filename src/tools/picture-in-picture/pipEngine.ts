import { VideoItem } from './types';

let videoCounter = 0;

export function getVideoIdentifier(video: HTMLVideoElement): string {
  let id = (video as any).__auzaar_pip_id;
  if (!id) {
    id = `auzaar_video_${++videoCounter}`;
    (video as any).__auzaar_pip_id = id;
  }
  return id;
}

export function extractVideoTitle(video: HTMLVideoElement): string {
  if (video.title) return video.title;
  if (video.getAttribute('aria-label')) return video.getAttribute('aria-label')!;

  // Try finding a heading or label in the parent container
  const parent = video.closest('[aria-label], article, section, [class*="player"], [class*="video"]');
  if (parent) {
    const aria = parent.getAttribute('aria-label');
    if (aria) return aria;
    const h = parent.querySelector('h1, h2, h3, h4, [class*="title"]');
    if (h && h.textContent?.trim()) return h.textContent.trim();
  }

  // YouTube specific title
  const ytTitle = document.querySelector('h1.ytd-watch-metadata, #title h1, .ytp-title-link');
  if (ytTitle && ytTitle.textContent?.trim()) {
    return ytTitle.textContent.trim();
  }

  // Fallback to document title or src filename
  if (video.src) {
    try {
      const url = new URL(video.src);
      const filename = url.pathname.split('/').pop();
      if (filename) return decodeURIComponent(filename);
    } catch {
      // Ignore URL parsing errors
    }
  }

  return document.title || 'Web Video';
}

export function scanPageVideos(): VideoItem[] {
  const elements = Array.from(document.querySelectorAll<HTMLVideoElement>('video'));
  const pipElement = document.pictureInPictureElement;

  return elements.map((video) => {
    // Unlock any restrictions
    if (video.hasAttribute('disablepictureinpicture')) {
      video.removeAttribute('disablepictureinpicture');
    }
    if ((video as any).disablePictureInPicture) {
      (video as any).disablePictureInPicture = false;
    }

    const id = getVideoIdentifier(video);
    const title = extractVideoTitle(video);

    return {
      id,
      element: video,
      src: video.currentSrc || video.src || '',
      title,
      currentTime: video.currentTime || 0,
      duration: isFinite(video.duration) ? video.duration : 0,
      paused: video.paused,
      muted: video.muted,
      volume: video.volume,
      playbackRate: video.playbackRate || 1,
      isPip: pipElement === video,
      videoWidth: video.videoWidth || 0,
      videoHeight: video.videoHeight || 0,
    };
  });
}

export async function toggleVideoPip(video: HTMLVideoElement): Promise<boolean> {
  // Ensure PiP restrictions are bypassed
  video.removeAttribute('disablepictureinpicture');
  (video as any).disablePictureInPicture = false;

  if (document.pictureInPictureElement === video) {
    await document.exitPictureInPicture();
    return false;
  } else {
    // If another video is in PiP, exit it first
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    }
    await video.requestPictureInPicture();
    return true;
  }
}

export async function exitPip(): Promise<void> {
  if (document.pictureInPictureElement) {
    await document.exitPictureInPicture();
  }
}

export function unlockAllPageVideos(): number {
  const videos = Array.from(document.querySelectorAll<HTMLVideoElement>('video'));
  let unlocked = 0;
  for (const v of videos) {
    if (v.hasAttribute('disablepictureinpicture') || (v as any).disablePictureInPicture) {
      v.removeAttribute('disablepictureinpicture');
      (v as any).disablePictureInPicture = false;
      unlocked++;
    }
  }
  return unlocked;
}

export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}
