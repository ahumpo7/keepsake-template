import React, { useState, useEffect } from 'react';
import { motion, useDragControls, useMotionValue, animate } from 'framer-motion';
import { 
  Heart, 
  MapPin, 
  Music, 
  RotateCw, 
  Trash2, 
  Edit3, 
  Sparkles, 
  ExternalLink, 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  AlertCircle,
  Video,
  Play,
  Camera,
  Share2
} from 'lucide-react';
import type { Memory } from '../types';
import { formatImageUrl, isVideoMedia, getVideoEmbedDetails } from '../utils/imageUrl';
import { getEffectiveCardPosition } from '../utils/positionUtils';
import { MemoryAudioPlayer } from './MemoryAudioPlayer';

interface PolaroidCardProps {
  memory: Memory;
  onDelete: (id: string) => void;
  onEdit: (memory: Memory) => void;
  onToggleFavorite: (id: string) => void;
  onOpenScratch: (memory: Memory) => void;
  onUpdatePosition?: (id: string, pos: { x: number; y: number; rotation: number }, isMobileContext?: boolean) => void;
  onReorder?: (id: string, direction: 'up' | 'down' | 'front' | 'back') => void;
  isDraggable?: boolean;
  isCompact?: boolean;
  zoomLevel?: number;
  isAbsolute?: boolean;
  isMobile?: boolean;
  isUnlocked?: boolean;
  index?: number;
  defaultPosition?: { x: number; y: number; rotation: number };
  overridePosition?: { x: number; y: number; rotation: number };
  zIndex?: number;
  onBringToFront?: () => void;
  canvasWidth?: number;
  onFocus?: (memory: Memory) => void;
  onOpenPhotobooth?: (memoryId: string) => void;
  onShare?: (memory: Memory) => void;
}

export const PolaroidCard: React.FC<PolaroidCardProps> = ({
  memory,
  onDelete,
  onEdit,
  onToggleFavorite,
  onOpenScratch,
  onUpdatePosition,
  onReorder,
  isDraggable = true,
  isCompact = false,
  zoomLevel = 1,
  isAbsolute = false,
  isMobile = false,
  isUnlocked = false,
  index = 0,
  defaultPosition,
  overridePosition,
  zIndex = 10,
  onBringToFront,
  canvasWidth,
  onFocus,
  onOpenPhotobooth,
  onShare,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentPhotoIdx, setCurrentPhotoIdx] = useState(0);
  const [imgHasError, setImgHasError] = useState(false);
  const dragControls = useDragControls();

  // Maximum allowed X inside virtual canvas boundary (expanded to the real corkboard edge)
  const cardEstimatedWidth = isMobile ? 260 : 320;
  const maxCanvasX = canvasWidth ? Math.max(200, canvasWidth - cardEstimatedWidth) : 900;

  // Device-aware effective coordinates: on mobile, gracefully re-flows desktop 3rd columns onto row 1!
  const effectivePos = overridePosition || getEffectiveCardPosition(memory, Boolean(isMobile), defaultPosition, index);
  const posX = Math.max(8, Math.min(effectivePos.x, maxCanvasX));
  const posY = Math.max(8, effectivePos.y);
  const rotation = isAbsolute ? effectivePos.rotation : 0;

  // Smooth motion values for fluid 60FPS dragging without React re-render lag or spring glitch
  const x = useMotionValue(posX);
  const y = useMotionValue(posY);

  // Smoothly animate motion values whenever position changes (e.g. Scatter or Tidy)
  useEffect(() => {
    if (isAbsolute) {
      animate(x, posX, { duration: 0.5, ease: [0.25, 1, 0.5, 1] });
      animate(y, posY, { duration: 0.5, ease: [0.25, 1, 0.5, 1] });
    }
  }, [posX, posY, isAbsolute]);

  const photos = memory.photos && memory.photos.length > 0 
    ? memory.photos 
    : [{ id: 'empty', url: 'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=800&q=80', caption: '' }];

  const currentPhoto = photos[currentPhotoIdx];
  const formattedPhotoUrl = formatImageUrl(currentPhoto.url);

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImgHasError(false);
    setCurrentPhotoIdx((prev) => (prev + 1) % photos.length);
  };

  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    setImgHasError(false);
    setCurrentPhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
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

  return (
    <motion.div
      drag={isAbsolute && isDraggable}
      dragControls={dragControls}
      dragListener={isDraggable}
      dragMomentum={false}
      dragElastic={0.05}
      dragConstraints={{
        top: 8,
        left: 8,
        right: maxCanvasX,
        bottom: 4500,
      }}
      onPointerDown={() => {
        onBringToFront?.();
      }}
      animate={isAbsolute ? { rotate: rotation } : undefined}
      transition={{ duration: 0.5, ease: [0.25, 1, 0.5, 1] }}
      style={
        isAbsolute
          ? {
              position: 'absolute',
              top: 0,
              left: 0,
              x,
              y,
              zIndex,
            }
          : undefined
      }
      onDragEnd={(_e, _info) => {
        if (!isAbsolute || !isDraggable) return;
        const currentX = Math.round(x.get());
        const currentY = Math.round(y.get());
        const clampedX = Math.max(8, Math.min(currentX, maxCanvasX));
        const clampedY = Math.max(8, Math.min(currentY, 4000));
        x.set(clampedX);
        y.set(clampedY);
        onUpdatePosition?.(memory.id, {
          x: clampedX,
          y: clampedY,
          rotation,
        }, isMobile);
      }}
      className={`${isAbsolute ? 'absolute' : 'relative'} select-none touch-pan-y ${
        isCompact 
          ? 'w-full max-w-[210px] sm:max-w-xs' 
          : 'w-72 sm:w-80'
      } ${
        isDraggable && isAbsolute
          ? 'cursor-grab active:cursor-grabbing ring-2 ring-rose-400/80 ring-offset-2 ring-offset-[#f6f2ea] shadow-2xl' 
          : 'cursor-pointer'
      } crisp-text hover:z-40 transition-shadow duration-200`}
    >
      {/* Floating Reorder Controls (Top / Up / Down / Back) when in Rearrange Mode */}
      {isDraggable && onReorder && (
        <div 
          className="absolute -top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1 bg-stone-900/90 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold shadow-xl border border-white/20 select-none whitespace-nowrap cursor-default"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReorder(memory.id, 'front');
            }}
            className="hover:text-rose-400 px-1 py-0.5 rounded transition-colors cursor-pointer"
            title="Bring to Front (top layer)"
          >
            Top
          </button>
          <span className="text-stone-500">·</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReorder(memory.id, 'up');
            }}
            className="hover:text-rose-400 px-1 py-0.5 rounded transition-colors cursor-pointer text-xs"
            title="Move Earlier in story order"
          >
            ▲
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReorder(memory.id, 'down');
            }}
            className="hover:text-rose-400 px-1 py-0.5 rounded transition-colors cursor-pointer text-xs"
            title="Move Later in story order"
          >
            ▼
          </button>
          <span className="text-stone-500">·</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onReorder(memory.id, 'back');
            }}
            className="hover:text-rose-400 px-1 py-0.5 rounded transition-colors cursor-pointer"
            title="Send to Back (bottom layer)"
          >
            Back
          </button>
        </div>
      )}

      {/* Decorative Washi Tape on top (also acts as drag handle) */}
      <div 
        onPointerDown={(e) => {
          if (isDraggable) {
            dragControls.start(e);
          }
        }}
        className={`washi-tape ${getTapeClass(memory.tapeStyle)} -top-3 left-1/2 -translate-x-1/2 rotate-[-1.5deg] ${
          isCompact ? 'scale-75' : ''
        } ${isDraggable ? 'cursor-grab active:cursor-grabbing hover:brightness-95' : ''}`}
        title={isDraggable ? "Drag to move polaroid" : undefined}
      />

      {/* Whimsical Sticker */}
      <div className={`absolute -top-2 -right-2 z-30 ${isCompact ? 'text-xl sm:text-2xl' : 'text-3xl'} filter drop-shadow-xs transform hover:scale-110 transition-transform`}>
        {getStickerEmoji(memory.sticker)}
      </div>

      {/* Card Body */}
      <div className={`w-full relative ${isCompact ? 'min-h-[300px] sm:min-h-[420px]' : 'min-h-[460px]'}`}>
        {/* ==================== FRONT OF POLAROID ==================== */}
        <div 
          onClick={() => {
            if (onFocus && !isDraggable) {
              onFocus(memory);
            } else {
              setIsFlipped(true);
            }
          }}
          className={`w-full bg-[#fdfcf9] border-2 border-stone-200/90 rounded-2xl ${
            isCompact ? 'p-2.5 sm:p-4 pb-3 sm:pb-5' : 'p-4 pb-5'
          } shadow-md hover:shadow-xl transition-all duration-300 flex flex-col justify-between cursor-pointer ${
            isFlipped ? 'hidden' : 'block'
          }`}
        >
          {/* Photo / Video frame */}
          <div className="relative bg-stone-900 rounded-xl overflow-hidden aspect-[4/4] group/photo shadow-inner">
            {imgHasError ? (
              <div className="w-full h-full bg-stone-800 p-4 flex flex-col items-center justify-center text-center text-stone-200 select-text">
                <AlertCircle className="w-6 h-6 text-amber-400 mb-2" />
                <p className="text-xs font-bold text-amber-200">Media Couldn't Load</p>
                <p className="text-[11px] text-stone-300 mt-1 leading-snug">
                  If using Google Drive, set Share permission to <b>"Anyone with the link can view"</b>.
                </p>
                <a
                  href={currentPhoto.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 text-[11px] text-rose-400 hover:text-rose-300 underline font-bold"
                  onClick={(e) => e.stopPropagation()}
                >
                  Open media in new tab
                </a>
              </div>
            ) : isVideoMedia(currentPhoto.url, currentPhoto.mediaType) ? (
              (() => {
                const embedInfo = getVideoEmbedDetails(currentPhoto.url);
                return (
                  <div className="relative w-full h-full bg-black">
                    {embedInfo?.thumbnail ? (
                      <img
                        src={embedInfo.thumbnail}
                        alt={memory.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <video
                        src={formattedPhotoUrl}
                        className="w-full h-full object-cover pointer-events-none"
                        muted
                        loop
                        playsInline
                        autoPlay
                      />
                    )}
                    <div className="absolute inset-0 bg-black/25 flex items-center justify-center group-hover/photo:bg-black/15 transition-colors">
                      <div className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-xs flex items-center justify-center text-white border border-white/40 shadow-lg group-hover/photo:scale-110 transition-transform">
                        <Play className="w-5 h-5 fill-white text-white ml-0.5" />
                      </div>
                    </div>
                    <span className="absolute bottom-2 left-2 bg-black/70 text-[9px] font-bold text-white px-2 py-0.5 rounded-full backdrop-blur-xs flex items-center gap-1">
                      <Video className="w-3 h-3 text-rose-400" />
                      <span>Video</span>
                    </span>
                  </div>
                );
              })()
            ) : (
              <img
                src={formattedPhotoUrl}
                alt={memory.title}
                onError={() => setImgHasError(true)}
                className={`w-full h-full object-cover transition-transform duration-500 group-hover/photo:scale-105 ${
                  currentPhoto.filter ? `filter-${currentPhoto.filter}` : ''
                }`}
                loading="lazy"
                decoding="async"
              />
            )}

            {/* Multi-photo carousel buttons */}
            {photos.length > 1 && (
              <>
                <button
                  onClick={handlePrevPhoto}
                  className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/90 text-white rounded-full p-1.5 opacity-90 transition-opacity"
                  title="Previous Photo"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextPhoto}
                  className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/60 hover:bg-black/90 text-white rounded-full p-1.5 opacity-90 transition-opacity"
                  title="Next Photo"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/40 px-2 py-0.5 rounded-full">
                  {photos.map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 rounded-full transition-all ${
                        idx === currentPhotoIdx ? 'w-4 bg-white' : 'w-2 bg-white/60'
                      }`}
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
              className="absolute top-2.5 left-2.5 p-2 rounded-full bg-white/95 hover:bg-white text-rose-500 transition-colors shadow-sm"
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
                className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-amber-400 text-amber-950 text-xs font-bold tracking-wide flex items-center gap-1 shadow-sm cursor-pointer hover:bg-amber-300"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-950" />
                <span>{memory.isSecretScratched ? 'Revealed' : 'Secret!'}</span>
              </div>
            )}
          </div>

          {/* Sharp, High-Contrast Title & Details */}
          <div className={`mt-2 sm:mt-4 px-1 ${isCompact ? 'space-y-1' : ''}`}>
            <h3 className={`font-serif ${
              isCompact ? 'text-sm sm:text-xl' : 'text-xl sm:text-2xl'
            } font-bold text-stone-900 leading-snug tracking-tight truncate`}>
              {memory.title}
            </h3>
            
            <div className="flex items-center justify-between mt-1 sm:mt-2 gap-1 sm:gap-2 flex-wrap">
              <span className={`font-sans ${
                isCompact ? 'text-[10px] sm:text-xs px-1.5' : 'text-xs sm:text-sm px-2'
              } font-bold text-rose-700 flex items-center gap-1 bg-rose-50 py-0.5 rounded-md border border-rose-200/80`}>
                <MapPin className={`${isCompact ? 'w-2.5 h-2.5 sm:w-3.5 sm:h-3.5' : 'w-3.5 h-3.5'} text-rose-500 shrink-0`} />
                <span className={`truncate ${isCompact ? 'max-w-[75px] sm:max-w-[130px]' : 'max-w-[150px]'}`}>{memory.location.name}</span>
              </span>
              <span className={`font-mono ${
                isCompact ? 'text-[10px] sm:text-xs px-1.5' : 'text-xs px-2'
              } font-bold text-stone-600 bg-stone-100 py-0.5 rounded-md border border-stone-200`}>
                {memory.date}
              </span>
            </div>

            {/* Photo Caption: only display if present and not generic "Photo" */}
            {currentPhoto.caption && currentPhoto.caption.trim() !== '' && currentPhoto.caption !== 'Photo' && (
              <p className={`font-handwriting ${
                isCompact ? 'text-xs sm:text-lg' : 'text-lg sm:text-xl'
              } font-bold text-stone-800 mt-1 sm:mt-2 line-clamp-1 sm:line-clamp-2 leading-tight`}>
                "{currentPhoto.caption}"
              </p>
            )}

            {/* Flip action hint button & Photobooth link */}
            <div className={`mt-2 sm:mt-4 pt-2 sm:pt-3 border-t border-stone-200 flex flex-wrap items-center justify-between gap-1.5 w-full ${isCompact ? 'text-[10px] sm:text-xs' : 'text-xs'}`}>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFlipped(true);
                  }}
                  className="inline-flex items-center gap-1 text-rose-700 font-bold bg-rose-50 hover:bg-rose-100 px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full border border-rose-200/80 transition-colors cursor-pointer"
                >
                  <RotateCw className="w-3 h-3 text-rose-600" />
                  <span>{isCompact ? 'Note' : 'Flip'}</span>
                </button>

                {onShare && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onShare(memory);
                    }}
                    className={`inline-flex items-center gap-1 ${isCompact ? 'text-[10px] px-1.5 py-0.5' : 'text-[11px] px-2 py-0.5 sm:py-1'} font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-full border border-emerald-200/80 transition-colors cursor-pointer shadow-2xs`}
                    title="Share this date card as a private image"
                  >
                    <Share2 className="w-3 h-3 text-emerald-600" />
                    {!isCompact && <span>Share</span>}
                  </button>
                )}

                {onOpenPhotobooth && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenPhotobooth(memory.id);
                    }}
                    className="inline-flex items-center gap-1 text-pink-700 hover:text-pink-900 font-bold bg-pink-50 hover:bg-pink-100 px-2 py-0.5 sm:py-1 rounded-full border border-pink-200/80 transition-colors shadow-2xs cursor-pointer"
                    title="Make a photobooth strip with this date's photos"
                  >
                    <Camera className="w-3 h-3 text-pink-600" />
                    <span>{isCompact ? 'Strip' : 'Strip'}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 ml-auto">
                {isUnlocked && onReorder && (
                  <div 
                    className="flex items-center gap-0.5 bg-stone-100 rounded-full px-1 py-0.5 border border-stone-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorder(memory.id, 'up');
                      }}
                      className="text-[10px] font-bold text-stone-600 hover:text-stone-900 px-1 rounded hover:bg-stone-200 transition-colors cursor-pointer"
                      title="Move Earlier in story order"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorder(memory.id, 'down');
                      }}
                      className="text-[10px] font-bold text-stone-600 hover:text-stone-900 px-1 rounded hover:bg-stone-200 transition-colors cursor-pointer"
                      title="Move Later in story order"
                    >
                      ▶
                    </button>
                  </div>
                )}

                <span className="text-[10px] sm:text-[11px] font-semibold bg-stone-100 text-stone-600 px-1.5 sm:px-2 py-0.5 rounded-full border border-stone-200 truncate max-w-[75px]">
                  {memory.writtenBy}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== BACK OF POLAROID ==================== */}
        <div 
          className={`w-full h-full bg-[#fcfaf4] border-2 border-dashed border-rose-300/80 rounded-2xl ${
            isCompact ? 'p-3 sm:p-5' : 'p-5'
          } shadow-lg flex flex-col justify-between ${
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

              {/* Whimsical Love Postmark Stamp */}
              <div className={`${isCompact ? 'w-10 h-10 text-[8px]' : 'w-13 h-13 text-[9px]'} rounded-full border-2 border-rose-400 flex flex-col items-center justify-center rotate-6 font-mono font-bold text-rose-600 bg-rose-50 uppercase tracking-tighter shrink-0 shadow-xs`}>
                <span>POST</span>
                <Heart className={`${isCompact ? 'w-2.5 h-2.5' : 'w-3 h-3'} fill-rose-500 text-rose-500 my-0.5`} />
                <span>A &amp; S</span>
              </div>
            </div>

            {/* The Written Story / Letter Note */}
            <div className={`mt-3 sm:mt-4 ${isCompact ? 'min-h-[100px] max-h-[160px]' : 'min-h-[170px] max-h-[220px]'} overflow-y-auto pr-1`}>
              <p className={`font-handwriting ${isCompact ? 'text-base sm:text-xl' : 'text-xl sm:text-2xl'} font-bold text-stone-900 leading-relaxed whitespace-pre-line`}>
                {memory.note}
              </p>
            </div>

            {/* Secret scratch-off button if present */}
            {memory.secretNote && (
              <div className={`mt-2 sm:mt-3 ${isCompact ? 'p-1.5' : 'p-2.5'} rounded-xl bg-amber-100/80 border border-amber-300 flex items-center justify-between`}>
                <span className={`${isCompact ? 'text-[10px]' : 'text-xs'} text-amber-950 font-bold flex items-center gap-1`}>
                  <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                  {isCompact ? 'Secret Note' : 'Secret Surprise Note'}
                </span>
                <button
                  onClick={() => onOpenScratch(memory)}
                  className={`px-2 sm:px-3 py-0.5 sm:py-1 ${isCompact ? 'text-[10px]' : 'text-xs'} font-bold bg-amber-400 hover:bg-amber-300 text-amber-950 rounded-lg shadow-xs transition-colors`}
                >
                  {memory.isSecretScratched ? 'Read' : 'Scratch!'}
                </button>
              </div>
            )}

            {/* Song player if attached */}
            {(memory.songTitle || memory.songUrl) && (
              <div className="mt-2 sm:mt-3">
                <MemoryAudioPlayer
                  songTitle={memory.songTitle}
                  songUrl={memory.songUrl}
                  autoPlay={isFlipped}
                  variant="card"
                />
              </div>
            )}

            {/* Tags */}
            <div className="flex flex-wrap gap-1 mt-2 sm:mt-3">
              {memory.tags.map((t, i) => (
                <span key={i} className={`${isCompact ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-0.5'} font-bold bg-stone-200 text-stone-800 rounded-full`}>
                  #{t}
                </span>
              ))}
            </div>
          </div>

          {/* Back Footer Actions */}
          <div className="pt-2 sm:pt-3 border-t-2 border-stone-200 flex flex-wrap items-center justify-between gap-1.5 mt-2 sm:mt-4 w-full">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setIsFlipped(false)}
                className={`inline-flex items-center gap-1 ${isCompact ? 'text-[10px] px-2.5 py-1' : 'text-xs px-3 py-1.5'} font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 rounded-full border border-stone-300 transition-colors cursor-pointer`}
              >
                <RotateCw className="w-3 h-3" />
                <span>{isCompact ? 'Photo' : 'Flip photo'}</span>
              </button>

              {onShare && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShare(memory);
                  }}
                  className={`inline-flex items-center gap-1 ${isCompact ? 'text-[10px] px-2 py-1' : 'text-xs px-2.5 py-1'} font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-full border border-emerald-200/80 transition-colors cursor-pointer shadow-2xs`}
                  title="Share this date card as a private image"
                >
                  <Share2 className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                  {!isCompact && <span>Share</span>}
                </button>
              )}

              {onOpenPhotobooth && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenPhotobooth(memory.id);
                  }}
                  className={`inline-flex items-center gap-1 ${isCompact ? 'text-[10px] px-2 py-1' : 'text-xs px-2.5 py-1.5'} font-bold text-pink-700 bg-pink-50 hover:bg-pink-100 rounded-full border border-pink-200 transition-colors cursor-pointer shadow-2xs`}
                  title="Make a photobooth strip with this date's photos"
                >
                  <Camera className="w-3 h-3 text-pink-600" />
                  <span>{isCompact ? 'Strip' : 'Photostrip'}</span>
                </button>
              )}
            </div>

            {isUnlocked && (
              <div className="flex items-center gap-1 sm:gap-2">
                {onReorder && (
                  <div className="flex items-center bg-stone-100 rounded-lg p-0.5 border border-stone-200">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorder(memory.id, 'up');
                      }}
                      className="p-1 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded cursor-pointer text-xs"
                      title="Move Earlier in story order"
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorder(memory.id, 'down');
                      }}
                      className="p-1 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded cursor-pointer text-xs"
                      title="Move Later in story order"
                    >
                      ▶
                    </button>
                  </div>
                )}
                <button
                  onClick={() => onEdit(memory)}
                  className="p-1.5 sm:p-2 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
                  title="Edit Memory"
                >
                  <Edit3 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <button
                  onClick={() => onDelete(memory.id)}
                  className="p-1.5 sm:p-2 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  title="Delete Memory"
                >
                  <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
