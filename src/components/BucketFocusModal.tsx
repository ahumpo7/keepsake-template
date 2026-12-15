import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  MapPin, 
  Calendar, 
  ExternalLink, 
  Lightbulb, 
  Star, 
  Edit3, 
  Trash2, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  Navigation,
  Compass,
  CheckCircle2,
  Clock,
  Heart
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { BucketListItem, BucketListStatus } from '../types';
import { getSourceMeta } from './BucketList';
import { useBodyScrollLock } from '../utils/scrollLock';

interface BucketFocusModalProps {
  item: BucketListItem | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleStatus: (item: BucketListItem, newStatus: BucketListStatus) => void;
  onEdit: (item: BucketListItem) => void;
  onDelete: (id: string) => void;
  onFlyTo?: (item: BucketListItem) => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  currentIndex?: number;
  totalCount?: number;
  isUnlocked?: boolean;
  originName?: string;
  distanceMiles?: number | null;
  partner1?: string;
  partner2?: string;
}

export const BucketFocusModal: React.FC<BucketFocusModalProps> = ({
  item,
  isOpen,
  onClose,
  onToggleStatus,
  onEdit,
  onDelete,
  onFlyTo,
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
  currentIndex,
  totalCount,
  isUnlocked = false,
  originName,
  distanceMiles,
  partner1 = 'Partner 1',
  partner2 = 'Partner 2',
}) => {
  // Lock background body scroll while the destination card is popped up
  useBodyScrollLock(isOpen && !!item);

  // Keyboard navigation (Esc to close, Left/Right arrows to navigate)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && hasPrev && onPrev) {
        onPrev();
      } else if (e.key === 'ArrowRight' && hasNext && onNext) {
        onNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hasPrev, hasNext, onPrev, onNext, onClose]);

  if (!isOpen || !item) return null;

  const mapsUrl = item.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.title} ${item.location}`)}`;
  const sourceMeta = item.sourceUrl ? getSourceMeta(item.sourceUrl) : null;

  const handleMarkVisited = () => {
    onToggleStatus(item, 'completed');
    confetti({
      particleCount: 90,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#10b981', '#34d399', '#6ee7b7', '#fb7185', '#fbbf24'],
    });
  };

  const handleFlyAndClose = () => {
    if (onFlyTo) {
      onFlyTo(item);
    }
    onClose();
  };

  const modalContent = (
    <div 
      className="fixed inset-0 z-[99999] overflow-y-auto overscroll-contain p-3 sm:p-6 bg-stone-950/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Romantic Blurred Backdrop click target */}
      <div 
        className="fixed inset-0 -z-10"
        onClick={onClose}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      />

      {/* Pop-up Centering Wrapper */}
      <div 
        className="min-h-full flex items-start sm:items-center justify-center py-4 sm:py-8"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="relative z-10 w-full max-w-[500px] animate-in zoom-in-95 duration-200">
          {/* Top Control Bar: Destination index & Close Button */}
        <div className="flex items-center justify-between mb-2.5 text-white">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full backdrop-blur-md flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-rose-300" />
              <span>
                {currentIndex !== undefined && totalCount !== undefined 
                  ? `Destination ${currentIndex + 1} of ${totalCount}` 
                  : 'Bucket List Destination'}
              </span>
            </span>
            <span className="text-[11px] text-stone-300 hidden sm:inline">
              Use ← → arrows to explore
            </span>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-full bg-white/20 hover:bg-white/30 active:bg-white/40 text-white transition-all cursor-pointer flex items-center justify-center shadow-xs"
            title="Close (Esc)"
            aria-label="Close destination details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* The Enlarged Keepsake Destination Card */}
        <div className="relative select-none filter drop-shadow-2xl">
          {/* Washi Tape */}
          <div className="washi-tape washi-rose -top-3.5 left-1/2 -translate-x-1/2 rotate-[-1deg] scale-110" />

          {/* Travel Stamp Sticker */}
          <div className="absolute -top-3 -right-2 z-30 transform hover:scale-110 transition-transform pointer-events-none">
            <div className="w-13 h-13 rounded-full border-2 border-rose-400 flex flex-col items-center justify-center rotate-6 text-[8px] font-mono font-bold text-rose-600 bg-rose-50/95 uppercase tracking-tighter shadow-md backdrop-blur-xs">
              <span>EXPLORE</span>
              <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500 my-0.2" />
              <span>{partner1[0]} &amp; {partner2[0]}</span>
            </div>
          </div>

          {/* Card Body */}
          <div className="w-full bg-[#fdfcf9] border-2 border-stone-200 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col justify-between">
            <div>
              {/* Cover Photo Header */}
              <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-stone-900 group shadow-inner">
                <img
                  src={item.imageUrl || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80'}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />

                {/* Top Badges on Photo */}
                <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5 max-w-[80%]">
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider backdrop-blur-md shadow-xs ${
                    item.status === 'completed'
                      ? 'bg-emerald-500/95 text-white'
                      : item.status === 'planned'
                        ? 'bg-sky-600/95 text-white'
                        : 'bg-amber-500/95 text-white'
                  }`}>
                    {item.status === 'completed' ? 'Visited ✅' : item.status === 'planned' ? 'Planned 📅' : 'Wishlist 💭'}
                  </span>
                  
                  <span className="text-[10px] font-bold bg-white/95 text-stone-800 px-2.5 py-1 rounded-full backdrop-blur-md shadow-xs">
                    {item.category}
                  </span>

                  {item.rating && (
                    <span className="text-[10px] font-bold bg-amber-400 text-stone-900 px-2 py-1 rounded-full backdrop-blur-md shadow-xs flex items-center gap-0.5">
                      <Star className="w-2.5 h-2.5 fill-stone-900 text-stone-900" />
                      <span>{item.rating.toFixed(1)}</span>
                    </span>
                  )}
                </div>

                {/* Video / Reel Button on Photo if available */}
                {item.sourceUrl && sourceMeta && (
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-pink-600/95 hover:bg-pink-700 text-white text-[10px] font-bold shadow-md transition-colors"
                    title={sourceMeta.label}
                  >
                    <span>{sourceMeta.icon}</span>
                    <span>{sourceMeta.shortLabel}</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                )}

                {/* Season & Coordinates tag on photo bottom */}
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-white text-[11px] font-mono pointer-events-none">
                  <span className="bg-black/50 backdrop-blur-xs px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-rose-300" />
                    <span>{item.season ? `Best: ${item.season}` : 'Year-round'}</span>
                  </span>
                  {distanceMiles !== null && distanceMiles !== undefined && (
                    <span className="bg-black/50 backdrop-blur-xs px-2.5 py-0.5 rounded-full text-emerald-300 font-bold">
                      🚗 ~{distanceMiles} mi {originName ? `from ${originName}` : ''}
                    </span>
                  )}
                </div>
              </div>

              {/* Destination Title & Location Details */}
              <div className="mt-4 px-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 leading-snug tracking-tight">
                    {item.title}
                  </h3>
                  
                  {isUnlocked && (
                    <div className="flex items-center gap-1 shrink-0 pt-1">
                      <button
                        onClick={() => {
                          onClose();
                          onEdit(item);
                        }}
                        className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-lg transition-colors cursor-pointer"
                        title="Edit Destination"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Delete "${item.title}" from your bucket list?`)) {
                            onClose();
                            onDelete(item.id);
                          }
                        }}
                        className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Destination"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Location row */}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="font-sans text-xs font-bold text-rose-700 flex items-center gap-1.5 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200">
                    <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                    <span>{item.location}</span>
                  </span>
                  {distanceMiles !== null && distanceMiles !== undefined && (
                    <span className="font-sans text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                      🚗 ~{distanceMiles} miles {originName ? `from ${originName}` : ''}
                    </span>
                  )}
                </div>

                {/* What Makes It Special (Full Story Note) */}
                <div className="mt-3.5 p-3 sm:p-3.5 rounded-2xl bg-[#faf6ee] border border-amber-200/80 text-stone-800 shadow-2xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 mb-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>Why We Want to Go</span>
                  </div>
                  <p className="text-xs sm:text-sm text-stone-800 leading-relaxed italic">
                    "{item.special}"
                  </p>
                </div>

                {/* Couple's Pro-Tip if present */}
                {item.coupleTip && (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-snug flex items-start gap-1.5 shadow-2xs">
                    <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Couple's Pro-Tip: </span>
                      <span>{item.coupleTip}</span>
                    </div>
                  </div>
                )}

                {/* Couple Personal Notes if present */}
                {item.notes && (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 font-handwriting text-base leading-snug shadow-2xs">
                    📝 "{item.notes}"
                  </div>
                )}

                {/* Direct External Action Links */}
                <div className="mt-4 pt-3 border-t border-stone-200 flex flex-wrap items-center gap-2">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-xl border border-rose-200 transition-colors shadow-2xs"
                    title="Open in Google Maps"
                  >
                    <MapPin className="w-3.5 h-3.5 text-rose-500" />
                    <span>Open in Google Maps</span>
                    <ExternalLink className="w-3 h-3 text-rose-400" />
                  </a>

                  {item.sourceUrl && sourceMeta && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-700 hover:text-pink-800 bg-pink-50 hover:bg-pink-100 px-3 py-1.5 rounded-xl border border-pink-200 transition-colors shadow-2xs"
                      title={sourceMeta.label}
                    >
                      <span>{sourceMeta.icon}</span>
                      <span>{sourceMeta.label}</span>
                      <ExternalLink className="w-3 h-3 text-pink-400" />
                    </a>
                  )}

                  {onFlyTo && (
                    <button
                      onClick={handleFlyAndClose}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-700 hover:text-stone-900 bg-stone-100 hover:bg-stone-200 px-3 py-1.5 rounded-xl border border-stone-200 transition-colors shadow-2xs cursor-pointer ml-auto"
                      title="Center Map on this destination"
                    >
                      <Navigation className="w-3.5 h-3.5 text-stone-500" />
                      <span>Show on Map</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Status Switcher Footer (Stephanie & Andrew) */}
            <div className="mt-4 pt-3 border-t border-stone-200 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <div className="text-[11px] font-bold text-stone-500">
                {partner1} &amp; {partner2}'s Status:
              </div>

              <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
                <button
                  onClick={() => onToggleStatus(item, 'wishlist')}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    item.status === 'wishlist'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300 ring-2 ring-amber-300/60 font-extrabold shadow-2xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200 border border-stone-200'
                  }`}
                >
                  💭 Wishlist
                </button>
                <button
                  onClick={() => onToggleStatus(item, 'planned')}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    item.status === 'planned'
                      ? 'bg-sky-100 text-sky-900 border border-sky-300 ring-2 ring-sky-300/60 font-extrabold shadow-2xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200 border border-stone-200'
                  }`}
                >
                  📅 Planned
                </button>
                <button
                  onClick={handleMarkVisited}
                  className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    item.status === 'completed'
                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 ring-2 ring-emerald-300/60 font-extrabold shadow-2xs'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200 border border-stone-200'
                  }`}
                >
                  ✅ Visited!
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Navigation: Prev / Next Destination Buttons */}
        <div className="flex items-center justify-between mt-3 text-white">
          <button
            onClick={onPrev}
            disabled={!hasPrev}
            className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-white bg-white/20 hover:bg-white/30 rounded-full backdrop-blur-md transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Prev Destination</span>
          </button>

          <span className="text-xs font-bold bg-white/10 px-3 py-1 rounded-full text-stone-200">
            {currentIndex !== undefined && totalCount !== undefined 
              ? `${currentIndex + 1} / ${totalCount}` 
              : ''}
          </span>

          <button
            onClick={onNext}
            disabled={!hasNext}
            className="inline-flex items-center gap-1 px-4 py-2 text-xs font-bold text-white bg-white/20 hover:bg-white/30 rounded-full backdrop-blur-md transition-all disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
          >
            <span>Next Destination</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Close Button at bottom for mobile convenience */}
        <div className="mt-3.5 text-center">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-white/15 hover:bg-white/25 active:bg-white/30 text-white text-xs font-bold backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-md"
          >
            <X className="w-4 h-4" />
            <span>Close Details</span>
          </button>
        </div>
      </div>
    </div>
  </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
