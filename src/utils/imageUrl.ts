/**
 * Formats any image URL, converting Google Drive share links, Dropbox links,
 * and web links into direct viewable image URLs.
 */
export function formatImageUrl(url: string): string {
  if (!url) return '';
  const trimmed = url.trim();

  // 1. Google Drive Links:
  // e.g. https://drive.google.com/file/d/1AbC-123XYZ/view?usp=sharing
  // e.g. https://drive.google.com/file/d/1AbC-123XYZ
  const driveFileRegex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
  const matchFile = trimmed.match(driveFileRegex);
  if (matchFile && matchFile[1]) {
    // lh3.googleusercontent.com/d/ID is Google's direct CDN image endpoint
    return `https://lh3.googleusercontent.com/d/${matchFile[1]}`;
  }

  // e.g. https://drive.google.com/open?id=1AbC-123XYZ
  // e.g. https://drive.google.com/uc?id=1AbC-123XYZ
  const driveIdRegex = /drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/;
  const matchId = trimmed.match(driveIdRegex);
  if (matchId && matchId[1]) {
    return `https://lh3.googleusercontent.com/d/${matchId[1]}`;
  }

  // 2. Dropbox Links:
  // change ?dl=0 to ?raw=1 for direct image loading
  if (trimmed.includes('dropbox.com')) {
    if (trimmed.includes('dl=0')) {
      return trimmed.replace('dl=0', 'raw=1');
    }
    if (!trimmed.includes('raw=1')) {
      return trimmed.includes('?') ? `${trimmed}&raw=1` : `${trimmed}?raw=1`;
    }
  }

  return trimmed;
}

/**
 * Checks if a URL or media item represents a video (uploaded file, direct link, YouTube, Vimeo, etc.).
 */
export function isVideoMedia(url?: string, mediaType?: 'image' | 'video'): boolean {
  if (mediaType === 'video') return true;
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();

  // Data URLs for video
  if (trimmed.startsWith('data:video/')) return true;

  // File extension checks
  if (/\.(mp4|webm|mov|m4v|ogg|ogv)(\?.*)?$/i.test(trimmed)) return true;

  // Cloudinary video URL
  if (trimmed.includes('/video/upload/')) return true;

  // YouTube Links
  if (trimmed.includes('youtube.com/') || trimmed.includes('youtu.be/')) return true;

  // Vimeo Links
  if (trimmed.includes('vimeo.com/')) return true;

  // Instagram Reels/Posts
  if (trimmed.includes('instagram.com/reel/') || trimmed.includes('instagram.com/p/')) return true;

  // TikTok Videos
  if (trimmed.includes('tiktok.com/')) return true;

  return false;
}

/**
 * Extracts YouTube video ID from various link structures.
 */
export function getYouTubeVideoId(url: string): string | null {
  if (!url) return null;
  const regExp = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/|watch\?.+&v=))([\w-]{11})/;
  const match = url.match(regExp);
  return match && match[1] ? match[1] : null;
}

/**
 * Extracts Vimeo video ID from link structures.
 */
export function getVimeoVideoId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)/);
  return match && match[1] ? match[1] : null;
}

export type VideoEmbedDetails = 
  | { type: 'youtube'; embedUrl: string; thumbnail: string }
  | { type: 'vimeo'; embedUrl: string; thumbnail: null }
  | { type: 'instagram'; embedUrl: string; thumbnail: null }
  | { type: 'gdrive'; embedUrl: string; thumbnail: null }
  | { type: 'direct'; src: string; thumbnail: null };

/**
 * Parses video embed metadata for smooth playback across YouTube, Vimeo, Google Drive, or direct files.
 */
export function getVideoEmbedDetails(url: string): VideoEmbedDetails | null {
  if (!url) return null;
  const trimmed = url.trim();

  const ytId = getYouTubeVideoId(trimmed);
  if (ytId) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&mute=0&rel=0`,
      thumbnail: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
    };
  }

  const vimeoId = getVimeoVideoId(trimmed);
  if (vimeoId) {
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoId}?autoplay=1`,
      thumbnail: null,
    };
  }

  // Instagram Reel Embed
  const igMatch = trimmed.match(/instagram\.com\/(?:reel|p)\/([a-zA-Z0-9_-]+)/);
  if (igMatch && igMatch[1]) {
    return {
      type: 'instagram',
      embedUrl: `https://www.instagram.com/reel/${igMatch[1]}/embed/captioned`,
      thumbnail: null,
    };
  }

  // Google Drive video preview
  const driveFileRegex = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/;
  const matchFile = trimmed.match(driveFileRegex);
  if (matchFile && matchFile[1]) {
    return {
      type: 'gdrive',
      embedUrl: `https://drive.google.com/file/d/${matchFile[1]}/preview`,
      thumbnail: null,
    };
  }

  return {
    type: 'direct',
    src: trimmed,
    thumbnail: null,
  };
}

/**
 * Checks if a URL is a Google Drive link to provide user hints about sharing permissions.
 */
export function isGoogleDriveUrl(url: string): boolean {
  if (!url) return false;
  return url.includes('drive.google.com') || url.includes('googleusercontent.com/d/');
}
