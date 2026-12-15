// Service to resolve and stream music previews and audio for memories

export interface SongAudioInfo {
  type: 'audio' | 'spotify' | 'youtube';
  audioUrl?: string;
  embedUrl?: string;
  trackName: string;
  artistName?: string;
  artworkUrl?: string;
  externalUrl?: string;
}

// In-memory cache to avoid redundant API network requests
const songCache = new Map<string, SongAudioInfo>();

/**
 * Checks if a URL is a direct playable audio stream
 */
export function isDirectAudioUrl(url?: string): boolean {
  if (!url) return false;
  return /\.(mp3|m4a|wav|aac|ogg|opus)(\?.*)?$/i.test(url.trim());
}

/**
 * Extracts Spotify track ID and returns the embed player URL
 */
export function getSpotifyEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/open\.spotify\.com\/track\/([a-zA-Z0-9]+)/);
  if (match && match[1]) {
    return `https://open.spotify.com/embed/track/${match[1]}?utm_source=generator&theme=0`;
  }
  return null;
}

/**
 * Extracts YouTube video ID and returns the embed player URL
 */
export function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (match && match[1]) {
    return `https://www.youtube.com/embed/${match[1]}?autoplay=1&enablejsapi=1`;
  }
  return null;
}

/**
 * Searches iTunes public music catalog for a high-quality 30-second studio audio preview
 */
export async function fetchItunesPreview(query: string): Promise<SongAudioInfo | null> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return null;

  const cacheKey = cleanQuery.toLowerCase();
  if (songCache.has(cacheKey)) {
    return songCache.get(cacheKey)!;
  }

  // Also check browser localStorage
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(`song_preview_${cacheKey}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        songCache.set(cacheKey, parsed);
        return parsed;
      }
    } catch {
      // Ignore storage errors
    }
  }

  try {
    const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(cleanQuery)}&media=music&limit=1`;
    const res = await fetch(endpoint);
    if (!res.ok) return null;

    const data = await res.json();
    if (data.results && data.results.length > 0) {
      const item = data.results[0];
      const info: SongAudioInfo = {
        type: 'audio',
        audioUrl: item.previewUrl,
        trackName: item.trackName || cleanQuery,
        artistName: item.artistName || '',
        artworkUrl: item.artworkUrl100 ? item.artworkUrl100.replace('100x100bb', '300x300bb') : undefined,
        externalUrl: item.trackViewUrl,
      };

      songCache.set(cacheKey, info);
      try {
        localStorage.setItem(`song_preview_${cacheKey}`, JSON.stringify(info));
      } catch {
        // Ignore quota
      }
      return info;
    }
  } catch (err) {
    console.warn('iTunes music preview search failed:', err);
  }

  return null;
}

/**
 * Resolves song audio source given songTitle and optional songUrl
 */
export async function resolveSongAudio(
  songTitle?: string,
  songUrl?: string
): Promise<SongAudioInfo | null> {
  const cleanTitle = songTitle?.trim() || '';
  const cleanUrl = songUrl?.trim() || '';

  if (!cleanTitle && !cleanUrl) return null;

  // 1. If explicit direct audio file (.mp3, .m4a, etc.)
  if (isDirectAudioUrl(cleanUrl)) {
    return {
      type: 'audio',
      audioUrl: cleanUrl,
      trackName: cleanTitle || 'Memory Song',
      externalUrl: cleanUrl,
    };
  }

  // 2. If songTitle is provided, try iTunes preview first for seamless native audio
  if (cleanTitle) {
    const preview = await fetchItunesPreview(cleanTitle);
    if (preview && preview.audioUrl) {
      // If user provided a Spotify / YouTube url, preserve it as external link
      if (cleanUrl) preview.externalUrl = cleanUrl;
      return preview;
    }
  }

  // 3. Fallback to Spotify embed if songUrl is Spotify
  const spotifyEmbed = getSpotifyEmbedUrl(cleanUrl);
  if (spotifyEmbed) {
    return {
      type: 'spotify',
      embedUrl: spotifyEmbed,
      trackName: cleanTitle || 'Spotify Track',
      externalUrl: cleanUrl,
    };
  }

  // 4. Fallback to YouTube embed if songUrl is YouTube
  const youtubeEmbed = getYouTubeEmbedUrl(cleanUrl);
  if (youtubeEmbed) {
    return {
      type: 'youtube',
      embedUrl: youtubeEmbed,
      trackName: cleanTitle || 'YouTube Song',
      externalUrl: cleanUrl,
    };
  }

  // 5. If we have a songTitle but no audio preview found
  if (cleanTitle) {
    return {
      type: 'audio',
      trackName: cleanTitle,
      externalUrl: cleanUrl || `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanTitle)}`,
    };
  }

  return null;
}
