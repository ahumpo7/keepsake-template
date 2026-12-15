import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Heart, 
  MapPin, 
  Calendar, 
  RotateCw, 
  ChevronLeft, 
  ChevronRight, 
  Music, 
  Sparkles, 
  Edit3, 
  Trash2, 
  ExternalLink,
  AlertCircle,
  Video,
  Play,
  Camera,
  Share2
} from 'lucide-react';
import type { Memory } from '../types';
import { formatImageUrl, isVideoMedia, getVideoEmbedDetails } from '../utils/imageUrl';
import { MemoryAudioPlayer } from './MemoryAudioPlayer';
import { useBodyScrollLock } from '../utils/scrollLock';

interface MemoryFocusModalProps {
  memory: Memory | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onEdit: (memory: Memory) => void;
  onDelete: (id: string) => void;
  onOpenScratch: (memory: Memory) => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  isUnlocked?: boolean;
  onOpenPhotobooth?: (memoryId: string) => void;
  onShare?: (memory: Memory) => void;
}

export const MemoryFocusModal: React.FC<MemoryFocusModalProps> = ({
  memory,
  isOpen,
  onClose,
  onToggleFavorite,
  onEdit,
  onDelete,
  onOpenScratch,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  isUnlocked = false,
  onOpenPhotobooth,
  onShare,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentPhotoIdx, setCurrentPhotoIdx] = useState(0);
  const [imgHasError, setImgHasError] = useState(false);
  const [direction, setDirection] = useState(0);

  const didSwipeRef = useRef(false);

  // Lock background body scroll while the memory card is popped up
  useBodyScrollLock(isOpen && !!memory);

  // Reset photo index and flip state when opened memory changes
  useEffect(() => {
    setIsFlipped(false);
    setCurrentPhotoIdx(0);
    setImgHasError(false);
    setDirection(0);
  }, [memory?.id]);

  // Keyboard navigation (Esc to close, Left/Right arrows to navigate)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft' && hasPrev && onPrev) onPrev();
      else if (e.key === 'ArrowRight' && hasNext && onNext) onNext();
      else if (e.key === ' ' || e.key === 'f') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hasPrev, hasNext, onPrev, onNext, onClose]);

  if (!isOpen || !memory) return null;

  const photos = memory.photos && memory.photos.length > 0 
    ? memory.photos 
    : [{ id: 'empty', url: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=1000&q=80', caption: '' }];

  const currentPhoto = photos[currentPhotoIdx] || photos[0];
  const formattedPhotoUrl = formatImageUrl(currentPhoto.url);

  // Fluid framer-motion photo pagination
  const paginate = (newDirection: number) => {
    setDirection(newDirection);
    setImgHasError(false);
    if (photos.length > 1) {
      setCurrentPhotoIdx((prev) => (prev + newDirection + photos.length) % photos.length);
    } else if (newDirection > 0 && hasNext && onNext) {
      onNext();
    } else if (newDirection < 0 && hasPrev && onPrev) {
      onPrev();
    }
  };

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? '100%' : dir < 0 ? '-100%' : 0,
      opacity: 0.6,
      scale: 0.96,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: {
        x: { type: 'spring' as const, stiffness: 360, damping: 32 },
        opacity: { duration: 0.18 },
        scale: { duration: 0.18 },
      },
    },
    exit: (dir: number) => ({
      x: dir > 0 ? '-100%' : '100%',
      opacity: 0.4,
      scale: 0.96,
      transition: {
        x: { type: 'spring' as const, stiffness: 360, damping: 32 },
        opacity: { duration: 0.18 },
        scale: { duration: 0.18 },
      },
    }),
  };

  const getTapeClass = (style?: string) => {
    switch (style) {
      case 'kraft': return 'washi-kraft';
      case 'washi-dots': return 'washi-dots';
      case 'sage': return 'washi-sage';
      case 'grid': return 'washi-grid';
      default: return 'washi-rose';
    }
  };

  const getStickerEmoji = (sticker?: string) => {
    switch (sticker) {
      case 'stars': return '✨';
      case 'sparkle': return '💫';
      case 'camera': return '📷';
      case 'coffee': return '☕';
      case 'kiss': return '💋';
      case 'ticket': return '🎟️';
      case 'wine': return '🍷';
      default: return '💖';
    }
  };

  const modalContent = (
    <div 
      className="fixed inset-0 z-[99999] overflow-y-auto overscroll-contain p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Blurred romantic backdrop */}
      <div 
        className="fixed inset-0 bg-stone-950/75 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      />

      {/* Pop-up Centering Wrapper that never pushes content into negative coordinates */}
      <div 
        className="min-h-full flex items-start sm:items-center justify-center py-4 sm:py-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="relative z-10 w-full max-w-[360px] sm:max-w-[440px]">
        {/* Top Control Bar: Close & Navigation indicators */}
        <div className="flex items-center justify-between mb-3 text-white">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full backdrop-blur-md">
              {memory.date}
            </span>
            <span className="text-xs text-stone-300">
              Tap card to {isFlipped ? 'see photo' : 'read note'}
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auto-playing Music Player Banner */}
        {(memory.songTitle || memory.songUrl) && (
          <div className="mb-3.5 animate-in fade-in slide-in-from-top-2 duration-300">
            <MemoryAudioPlayer
              songTitle={memory.songTitle}
              songUrl={memory.songUrl}
              autoPlay={true}
              variant="modal"
            />
          </div>
        )}

        {/* The Enlaaaaarged Focused Polaroid Card */}
        <div className="relative select-none filter drop-shadow-2xl">
          {/* Washi Tape */}
          <div 
            className={`washi-tape ${getTapeClass(memory.tapeStyle)} -top-3.5 left-1/2 -translate-x-1/2 rotate-[-1.5deg] scale-110`}
          />

          {/* Sticker */}
          <div className="absolute -top-3 -right-3 z-30 text-4xl filter drop-shadow-md transform hover:scale-125 transition-transform cursor-pointer">
            {getStickerEmoji(memory.sticker)}
          </div>

          {/* Card Body */}
          <div className="w-full relative min-h-[490px]">
            {/* ==================== FRONT OF POLAROID ==================== */}
            <div 
              onClick={() => {
                if (didSwipeRef.current) return;
                setIsFlipped(true);
              }}
              className={`w-full bg-[#fdfcf9] border-2 border-stone-200 rounded-3xl p-4 sm:p-5 pb-6 shadow-2xl transition-all duration-300 flex flex-col justify-between cursor-pointer ${
                isFlipped ? 'hidden' : 'block'
              }`}
            >
              {/* Photo Frame (Fluid Hardware-Accelerated Spring Swipe) */}
              <div 
                className="relative bg-stone-900 rounded-2xl overflow-hidden aspect-[4/4] group/photo shadow-inner select-none touch-pan-y"
              >
                <AnimatePresence initial={false} custom={direction} mode="popLayout">
                  <motion.div
                    key={`${memory.id}-${currentPhotoIdx}`}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.65}
                    onDragStart={() => {
                      didSwipeRef.current = true;
                    }}
                    onDragEnd={(_e, { offset, velocity }) => {
                      const swipeThreshold = 40;
                      const flickThreshold = 250;
                      const isFlick = Math.abs(velocity.x) > flickThreshold;
                      const isSwipe = Math.abs(offset.x) > swipeThreshold;

                      if (isFlick || isSwipe) {
                        didSwipeRef.current = true;
                        setTimeout(() => {
                          didSwipeRef.current = false;
                        }, 250);

                        if (velocity.x < -flickThreshold || offset.x < -swipeThreshold) {
                          // Swiped Left -> Next Photo
                          paginate(1);
                        } else if (velocity.x > flickThreshold || offset.x > swipeThreshold) {
                          // Swiped Right -> Previous Photo
                          paginate(-1);
                        }
                      } else {
                        setTimeout(() => {
                          didSwipeRef.current = false;
                        }, 50);
                      }
                    }}
                    className="w-full h-full cursor-grab active:cursor-grabbing select-none"
                  >
                    {imgHasError ? (
                      <div className="w-full h-full bg-stone-800 p-4 flex flex-col items-center justify-center text-center text-stone-200 select-text">
                        <AlertCircle className="w-7 h-7 text-amber-400 mb-2" />
                        <p className="text-sm font-bold text-amber-200">Media Couldn't Load</p>
                        <p className="text-xs text-stone-300 mt-1 leading-snug">
                          If using Google Drive, make sure link sharing is set to "Anyone with the link can view".
                        </p>
                        <a
                          href={currentPhoto.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 text-xs text-rose-400 hover:text-rose-300 underline font-bold"
                          onClick={(e) => e.stopPropagation()}
                        >
                          Open media in new tab
                        </a>
                      </div>
                    ) : isVideoMedia(currentPhoto.url, currentPhoto.mediaType) ? (
                      (() => {
                        const embed = getVideoEmbedDetails(currentPhoto.url);
                        if (embed?.type === 'youtube' || embed?.type === 'vimeo' || embed?.type === 'gdrive') {
                          return (
                            <div className="w-full h-full bg-black relative flex items-center justify-center">
                              <iframe
                                src={embed.embedUrl}
                                title={memory.title}
                                className="w-full h-full border-0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            </div>
                          );
                        }
                        return (
                          <div className="w-full h-full bg-black flex items-center justify-center relative">
                            <video
                              src={formattedPhotoUrl}
                              controls
                              playsInline
                              autoPlay
                              className="w-full h-full object-contain"
                              onError={() => setImgHasError(true)}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                        );
                      })()
                    ) : (
                      <img
                        src={formattedPhotoUrl}
                        alt={memory.title}
                        onError={() => setImgHasError(true)}
                        draggable={false}
                        className={`w-full h-full object-cover select-none pointer-events-none ${
                          currentPhoto.filter ? `filter-${currentPhoto.filter}` : ''
                        }`}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Multi-photo/video indicator pill */}
                <div className="absolute top-3 right-3 bg-black/65 backdrop-blur-xs text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-md z-10 flex items-center gap-1 select-none pointer-events-none">
                  {isVideoMedia(currentPhoto.url, currentPhoto.mediaType) ? (
                    <span className="flex items-center gap-1 text-rose-300">
                      <Video className="w-3.5 h-3.5" />
                      <span>Video {photos.length > 1 ? `• ${currentPhotoIdx + 1}/${photos.length}` : ''}</span>
                    </span>
                  ) : (
                    <span>📷 {currentPhotoIdx + 1} / {photos.length}</span>
                  )}
                </div>

                {/* Multi-photo carousel buttons */}
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        paginate(-1);
                      }}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/90 text-white rounded-full p-2 opacity-90 transition-opacity z-10 cursor-pointer"
                      title="Previous Photo (or swipe right)"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        paginate(1);
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/90 text-white rounded-full p-2 opacity-90 transition-opacity z-10 cursor-pointer"
                      title="Next Photo (or swipe left)"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/60 backdrop-blur-xs px-2.5 py-1 rounded-full z-10">
                      {photos.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDirection(idx > currentPhotoIdx ? 1 : -1);
                            setImgHasError(false);
                            setCurrentPhotoIdx(idx);
                          }}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === currentPhotoIdx ? 'w-5 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                          }`}
                          aria-label={`Go to photo ${idx + 1}`}
                        />
                      ))}
                    </div>
                  </>
                )}

                {/* Favorite heart badge */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(memory.id);
                  }}
                  className="absolute top-3 left-3 p-2.5 rounded-full bg-white/90 backdrop-blur-xs hover:bg-white text-rose-500 transition-transform active:scale-125 shadow-md"
                  title="Favorite"
                >
                  <Heart className={`w-4 h-4 ${memory.favorite ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
                </button>

                {/* Secret note tag badge */}
                {memory.secretNote && (
                  <div 
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenScratch(memory);
                    }}
                    className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-amber-400 text-amber-950 text-xs font-bold tracking-wide flex items-center gap-1 shadow-md cursor-pointer hover:bg-amber-300"
                  >
                    <Sparkles className="w-4 h-4 text-amber-950" />
                    <span>{memory.isSecretScratched ? 'Revealed' : 'Secret!'}</span>
                  </div>
                )}
              </div>

              {/* Title & Location */}
              <div className="mt-4 px-1">
                <h3 className="font-serif text-2xl font-bold text-stone-900 leading-snug tracking-tight">
                  {memory.title}
                </h3>
                
                <div className="flex items-center justify-between mt-2.5 gap-2 flex-wrap">
                  <span className="font-sans text-xs sm:text-sm font-bold text-rose-700 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>{memory.location.name}</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-lg border border-stone-200 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-stone-400" />
                    <span>{memory.date}</span>
                  </span>
                </div>

                {/* Photo Caption */}
                {currentPhoto.caption && currentPhoto.caption.trim() !== '' && currentPhoto.caption !== 'Photo' && (
                  <p className="font-handwriting text-xl font-bold text-stone-800 mt-3 leading-snug">
                    "{currentPhoto.caption}"
                  </p>
                )}

                {/* Flip Hint Bar & Photobooth link */}
                <div className="mt-4 pt-3.5 border-t border-stone-200 flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-rose-700 font-bold bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-full border border-rose-200 transition-colors">
                      <RotateCw className="w-4 h-4 text-rose-600" />
                      <span>Flip note</span>
                    </span>

                    {onShare && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onShare(memory);
                        }}
                        className="inline-flex items-center gap-1.5 text-emerald-700 hover:text-emerald-900 font-bold bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-full border border-emerald-200 transition-colors cursor-pointer shadow-2xs"
                        title="Export this date card as a private image for socials"
                      >
                        <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Share</span>
                      </button>
                    )}

                    {onOpenPhotobooth && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onClose();
                          onOpenPhotobooth(memory.id);
                        }}
                        className="inline-flex items-center gap-1.5 text-pink-700 hover:text-pink-900 font-bold bg-pink-50 hover:bg-pink-100 px-3 py-1.5 rounded-full border border-pink-200 transition-colors cursor-pointer shadow-2xs"
                        title="Create a Photobooth strip with this date's photos"
                      >
                        <Camera className="w-3.5 h-3.5 text-pink-600" />
                        <span>Photostrip</span>
                      </button>
                    )}
                  </div>

                  <span className="text-xs font-semibold bg-stone-100 text-stone-600 px-3 py-1 rounded-full border border-stone-200">
                    by {memory.writtenBy}
                  </span>
                </div>
              </div>
            </div>

            {/* ==================== BACK OF POLAROID ==================== */}
            <div 
              className={`w-full min-h-[490px] bg-[#fcfaf4] border-2 border-dashed border-rose-300 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col justify-between ${
                isFlipped ? 'block' : 'hidden'
              }`}
            >
              <div>
                {/* Back Header: Stamp & Location */}
                <div className="flex items-start justify-between border-b-2 border-stone-200 pb-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      <span>{memory.location.name}, {memory.location.city}</span>
                    </div>
                    <div className="text-xs font-bold text-stone-600 mt-1.5 font-mono flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-stone-400" />
                      <span>{memory.date} {memory.time && `• ${memory.time}`}</span>
                    </div>
                  </div>

                  {/* Stamp */}
                  <div className="w-13 h-13 rounded-full border-2 border-rose-400 flex flex-col items-center justify-center rotate-6 text-[9px] font-mono font-bold text-rose-600 bg-rose-50 uppercase tracking-tighter shrink-0 shadow-xs">
                    <span>POST</span>
                    <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 my-0.5" />
                    <span>A &amp; S</span>
                  </div>
                </div>

                {/* The Written Story / Letter Note */}
                <div className="mt-4 min-h-[180px] max-h-[260px] overflow-y-auto pr-1">
                  <p className="font-handwriting text-2xl font-bold text-stone-900 leading-relaxed whitespace-pre-line">
                    {memory.note}
                  </p>
                </div>

                {/* Secret scratch-off button if present */}
                {memory.secretNote && (
                  <div className="mt-3 p-3 rounded-xl bg-amber-100/90 border border-amber-300 flex items-center justify-between">
                    <span className="text-xs text-amber-950 font-bold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-700" />
                      Secret Surprise Note
                    </span>
                    <button
                      onClick={() => onOpenScratch(memory)}
                      className="px-3.5 py-1 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-amber-950 rounded-lg shadow-xs transition-colors"
                    >
                      {memory.isSecretScratched ? 'Read Note' : 'Scratch Off!'}
                    </button>
                  </div>
                )}

                {/* Attached Song */}
                {memory.songTitle && (
                  <div className="mt-3 flex items-center gap-2 text-xs font-medium text-stone-800 bg-stone-100 px-3.5 py-2 rounded-xl border border-stone-200">
                    <Music className="w-4 h-4 text-rose-500 shrink-0" />
                    <span className="font-handwriting text-base font-bold text-stone-900 truncate flex-1">
                      🎵 {memory.songTitle}
                    </span>
                    {memory.songUrl && (
                      <a
                        href={memory.songUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-rose-600 hover:text-rose-800 p-1"
                        title="Open Spotify"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                )}

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {memory.tags.map((t, i) => (
                    <span key={i} className="text-xs font-bold bg-stone-200 text-stone-800 px-2.5 py-0.5 rounded-full">
                      #{t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Back Footer Actions */}
              <div className="pt-3.5 border-t-2 border-stone-200 flex items-center justify-between mt-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsFlipped(false)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 px-3.5 py-1.5 rounded-full border border-stone-300 transition-colors cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>Flip photo</span>
                  </button>

                  {onShare && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onShare(memory);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-full border border-emerald-200 transition-colors cursor-pointer shadow-2xs"
                      title="Export this date card as a private image for socials"
                    >
                      <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Share</span>
                    </button>
                  )}

                  {onOpenPhotobooth && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                        onOpenPhotobooth(memory.id);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-700 hover:text-pink-900 bg-pink-50 hover:bg-pink-100 px-3 py-1.5 rounded-full border border-pink-200 transition-colors cursor-pointer shadow-2xs"
                      title="Create a Photobooth strip with this date's photos"
                    >
                      <Camera className="w-3.5 h-3.5 text-pink-600" />
                      <span>Photostrip</span>
                    </button>
                  )}
                </div>

                {isUnlocked && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        onClose();
                        onEdit(memory);
                      }}
                      className="p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
                      title="Edit Memory"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (window.confirm(`Delete "${memory.title}"?`)) {
                          onClose();
                          onDelete(memory.id);
                        }
                      }}
                      className="p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete Memory"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Navigation: Prev / Next Memory Buttons */}
        <div className="flex items-center justify-between mt-4">
          <button
            onClick={onPrev}
            disabled={!hasPrev}
            className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-white bg-white/20 hover:bg-white/30 rounded-full backdrop-blur-md transition-all disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev Memory</span>
          </button>

          <button
            onClick={() => setIsFlipped((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-rose-200 hover:text-white bg-rose-500/40 hover:bg-rose-500/60 rounded-full backdrop-blur-md transition-all"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{isFlipped ? 'Show Photo' : 'Read Note'}</span>
          </button>

          <button
            onClick={onNext}
            disabled={!hasNext}
            className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-white bg-white/20 hover:bg-white/30 rounded-full backdrop-blur-md transition-all disabled:opacity-30 disabled:pointer-events-none"
          >
            <span>Next Memory</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
