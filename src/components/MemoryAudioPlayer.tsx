import React, { useEffect, useRef, useState } from 'react';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  Disc, 
  ExternalLink,
  Music,
  Loader2,
  Heart
} from 'lucide-react';
import { resolveSongAudio, type SongAudioInfo } from '../services/audioService';

interface MemoryAudioPlayerProps {
  songTitle?: string;
  songUrl?: string;
  autoPlay?: boolean;
  variant?: 'modal' | 'card' | 'compact';
  className?: string;
}

export const MemoryAudioPlayer: React.FC<MemoryAudioPlayerProps> = ({
  songTitle,
  songUrl,
  autoPlay = true,
  variant = 'modal',
  className = '',
}) => {
  const [audioInfo, setAudioInfo] = useState<SongAudioInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // 1. Resolve song audio info
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);
    setAudioInfo(null);
    setIsPlaying(false);
    setAutoplayBlocked(false);

    resolveSongAudio(songTitle, songUrl).then((info) => {
      if (!isMounted) return;
      setAudioInfo(info);
      setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [songTitle, songUrl]);

  // 2. Setup and manage HTML5 audio element
  useEffect(() => {
    if (!audioInfo?.audioUrl) return;

    const audio = new Audio(audioInfo.audioUrl);
    audioRef.current = audio;
    audio.loop = true;
    audio.muted = isMuted;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onTimeUpdate = () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };
    const onError = () => {
      setIsPlaying(false);
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('error', onError);

    // Attempt autoplay if requested
    if (autoPlay) {
      // Small timeout to allow DOM transition to settle
      const timer = setTimeout(() => {
        audio.play().catch(() => {
          // Browser prevented autoplay without prior gesture
          setAutoplayBlocked(true);
          setIsPlaying(false);
        });
      }, 150);

      return () => {
        clearTimeout(timer);
        audio.pause();
        audio.removeEventListener('play', onPlay);
        audio.removeEventListener('pause', onPause);
        audio.removeEventListener('timeupdate', onTimeUpdate);
        audio.removeEventListener('error', onError);
      };
    }

    return () => {
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('error', onError);
    };
  }, [audioInfo?.audioUrl, autoPlay]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().then(() => {
        setAutoplayBlocked(false);
      }).catch(() => {
        setAutoplayBlocked(true);
      });
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!audioRef.current) return;
    audioRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  // If nothing attached at all
  if (!songTitle && !songUrl) return null;

  // Loading indicator
  if (isLoading) {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 text-stone-500 text-xs border border-stone-200 ${className}`}>
        <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
        <span className="font-mono text-[11px]">Loading melody...</span>
      </div>
    );
  }

  // If Spotify embed
  if (audioInfo?.type === 'spotify' && audioInfo.embedUrl) {
    return (
      <div className={`w-full overflow-hidden rounded-2xl shadow-sm border border-stone-200 ${className}`}>
        <iframe
          src={audioInfo.embedUrl}
          width="100%"
          height={variant === 'card' ? '80' : '152'}
          frameBorder="0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="rounded-2xl bg-black"
        />
      </div>
    );
  }

  // If YouTube embed
  if (audioInfo?.type === 'youtube' && audioInfo.embedUrl) {
    return (
      <div className={`w-full overflow-hidden rounded-2xl shadow-sm border border-stone-200 ${className}`}>
        <iframe
          src={audioInfo.embedUrl}
          width="100%"
          height={variant === 'card' ? '80' : '160'}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="rounded-2xl"
        />
      </div>
    );
  }

  // Direct Audio / iTunes Preview Player
  const hasAudioStream = Boolean(audioInfo?.audioUrl);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={`relative overflow-hidden rounded-2xl border transition-all ${
        isPlaying 
          ? 'bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50 border-rose-300 shadow-md ring-2 ring-rose-200/60' 
          : 'bg-white/95 backdrop-blur-xs border-stone-200 shadow-xs hover:border-stone-300'
      } ${
        variant === 'card' ? 'p-2 sm:p-2.5' : 'p-3 sm:p-3.5'
      } ${className}`}
    >
      {/* Background progress track */}
      {hasAudioStream && (
        <div 
          className="absolute bottom-0 left-0 h-1 bg-gradient-to-r from-rose-400 to-pink-500 transition-all duration-200"
          style={{ width: `${progress}%` }}
        />
      )}

      <div className="flex items-center justify-between gap-3">
        {/* Left: Vinyl Disc + Track Details */}
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Animated Spinning Vinyl Record */}
          <div 
            onClick={togglePlay}
            className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-full shrink-0 flex items-center justify-center cursor-pointer shadow-sm transition-transform active:scale-95 ${
              isPlaying ? 'ring-2 ring-rose-400' : ''
            }`}
          >
            {audioInfo?.artworkUrl ? (
              <img
                src={audioInfo.artworkUrl}
                alt="Album art"
                className={`w-full h-full rounded-full object-cover shadow-inner ${
                  isPlaying ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '6s' }}
              />
            ) : (
              <div 
                className={`w-full h-full rounded-full bg-gradient-to-tr from-stone-900 via-stone-800 to-stone-900 flex items-center justify-center text-white ${
                  isPlaying ? 'animate-spin' : ''
                }`}
                style={{ animationDuration: '4s' }}
              >
                <Disc className="w-5 h-5 text-stone-300" />
              </div>
            )}

            {/* Center Heart Badge on Vinyl */}
            <div className="absolute inset-0 m-auto w-3.5 h-3.5 bg-rose-500 rounded-full flex items-center justify-center shadow-xs">
              <Heart className="w-2 h-2 text-white fill-white" />
            </div>
          </div>

          {/* Song and Artist info */}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-xs sm:text-sm font-bold text-stone-900 truncate font-sans">
                {audioInfo?.trackName || songTitle}
              </p>
              {isPlaying && (
                <span className="flex items-end gap-0.5 h-3 shrink-0">
                  <span className="w-0.5 bg-rose-500 rounded-full animate-pulse h-3" />
                  <span className="w-0.5 bg-rose-500 rounded-full animate-pulse h-2" style={{ animationDelay: '150ms' }} />
                  <span className="w-0.5 bg-rose-500 rounded-full animate-pulse h-3" style={{ animationDelay: '300ms' }} />
                </span>
              )}
            </div>
            <p className="text-[11px] text-stone-500 truncate font-medium">
              {audioInfo?.artistName || (hasAudioStream ? 'Attached Date Song' : 'Song Choice')}
            </p>
          </div>
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {autoplayBlocked && !isPlaying && (
            <button
              onClick={togglePlay}
              className="px-2.5 py-1 text-[11px] font-bold bg-rose-500 text-white rounded-lg animate-bounce flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <Play className="w-3 h-3 fill-white" />
              <span>Tap to Play</span>
            </button>
          )}

          {hasAudioStream && (
            <>
              {/* Play / Pause Toggle Button */}
              <button
                onClick={togglePlay}
                title={isPlaying ? 'Pause Song' : 'Play Song'}
                className={`p-2 rounded-full transition-transform active:scale-90 cursor-pointer ${
                  isPlaying 
                    ? 'bg-rose-500 text-white hover:bg-rose-600 shadow-sm' 
                    : 'bg-stone-100 text-stone-700 hover:bg-rose-100 hover:text-rose-600'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              {/* Mute Button */}
              <button
                onClick={toggleMute}
                title={isMuted ? 'Unmute' : 'Mute'}
                className="p-1.5 text-stone-400 hover:text-stone-700 hover:bg-stone-100 rounded-full transition-colors cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-red-500" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </>
          )}

          {/* External Link (Spotify/Apple Music/YouTube) */}
          {audioInfo?.externalUrl && (
            <a
              href={audioInfo.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open song in Spotify / Apple Music"
              className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-full transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
