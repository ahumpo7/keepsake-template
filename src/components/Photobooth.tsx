import React, { useState, useRef, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import { 
  Download, 
  Sparkles, 
  Palette, 
  Sliders, 
  Camera, 
  RefreshCw,
  Heart,
  Check,
  Layers,
  Calendar,
  Smartphone,
  Filter,
  CheckCircle2
} from 'lucide-react';
import type { Memory, PhotoFilter } from '../types';
import { formatImageUrl, isVideoMedia, getVideoEmbedDetails } from '../utils/imageUrl';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg 
    viewBox="0 0 24 24" 
    width="24" 
    height="24" 
    stroke="currentColor" 
    strokeWidth="2" 
    fill="none" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

interface PhotoboothProps {
  memories: Memory[];
  coupleName: string;
  initialMemoryId?: string | null;
  onClearInitialMemory?: () => void;
  isHolidayMode?: boolean;
}

export type InstagramFormat = 'story' | 'feed' | 'strip';

export const Photobooth: React.FC<PhotoboothProps> = ({
  memories,
  coupleName,
  initialMemoryId,
  onClearInitialMemory,
  isHolidayMode = false,
}) => {
  // Collect all photos from all memories (or video thumbnails)
  const allPhotos = useMemo(() => {
    return memories.flatMap((m) =>
      m.photos.map((p) => {
        const isVideo = isVideoMedia(p.url, p.mediaType);
        const ytThumb = p.url ? getVideoEmbedDetails(p.url)?.thumbnail : null;
        return { 
          ...p, 
          url: ytThumb || formatImageUrl(p.url),
          date: m.date, 
          location: m.location.name,
          memoryId: m.id,
          memoryTitle: m.title,
          isVideo
        };
      }).filter((p) => !p.isVideo || p.url.startsWith('http'))
    );
  }, [memories]);

  const defaultPhotos = [
    allPhotos[0]?.url || 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=1000&q=80',
    allPhotos[1]?.url || 'https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=1000&q=80',
    allPhotos[2]?.url || 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1000&q=80',
    allPhotos[3]?.url || 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1000&q=80',
  ];

  const [selectedPhotoUrls, setSelectedPhotoUrls] = useState<string[]>(defaultPhotos.slice(0, 4));
  const [photoCount, setPhotoCount] = useState<3 | 4>(4);
  const [selectedCardId, setSelectedCardId] = useState<string | 'all'>(initialMemoryId || 'all');
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [igFormat, setIgFormat] = useState<InstagramFormat>('story'); // 'story' | 'feed' | 'strip'
  const [activeFilter, setActiveFilter] = useState<PhotoFilter>('warm');
  const [frameTheme, setFrameTheme] = useState<'white' | 'noir' | 'pink' | 'lavender' | 'evergreen' | 'cranberry' | 'frost'>('white');
  const [canvasBgColor, setCanvasBgColor] = useState<string>('#f4f0ea'); // IG background canvas
  const [showDateStamp, setShowDateStamp] = useState<boolean>(true); // 90s camera orange date stamp
  const [stripTitle, setStripTitle] = useState(`${coupleName}`);
  const [stripSubtitle, setStripSubtitle] = useState('forever & always ❤️');
  const [isExporting, setIsExporting] = useState(false);

  // Sync when initialMemoryId is passed (e.g. from corkboard card's Photostrip link)
  useEffect(() => {
    if (initialMemoryId) {
      setSelectedCardId(initialMemoryId);
      const targetMemory = memories.find((m) => m.id === initialMemoryId);
      if (targetMemory) {
        const cardPhotos = targetMemory.photos.map((p) => {
          const isVideo = isVideoMedia(p.url, p.mediaType);
          const ytThumb = p.url ? getVideoEmbedDetails(p.url)?.thumbnail : null;
          return {
            ...p,
            url: ytThumb || formatImageUrl(p.url),
            date: targetMemory.date,
            location: targetMemory.location.name,
            memoryId: targetMemory.id,
            memoryTitle: targetMemory.title,
            isVideo
          };
        }).filter((p) => !p.isVideo || p.url.startsWith('http'));

        if (cardPhotos.length > 0) {
          const newUrls = [
            cardPhotos[0]?.url || defaultPhotos[0],
            cardPhotos[1]?.url || cardPhotos[0]?.url || defaultPhotos[1],
            cardPhotos[2]?.url || cardPhotos[1]?.url || defaultPhotos[2],
            cardPhotos[3]?.url || cardPhotos[2]?.url || defaultPhotos[3],
          ];
          setSelectedPhotoUrls(newUrls.slice(0, photoCount));
        }

        setStripTitle(targetMemory.title);
        const formattedDate = new Date(targetMemory.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        setStripSubtitle(`${formattedDate} • ${targetMemory.location.name}`);
      }
    }
  }, [initialMemoryId, memories]);

  const handleSelectCardFilter = (cardId: string | 'all') => {
    setSelectedCardId(cardId);
    if (cardId !== 'all') {
      const targetMemory = memories.find((m) => m.id === cardId);
      if (targetMemory) {
        const cardPhotos = targetMemory.photos.map((p) => {
          const isVideo = isVideoMedia(p.url, p.mediaType);
          const ytThumb = p.url ? getVideoEmbedDetails(p.url)?.thumbnail : null;
          return {
            ...p,
            url: ytThumb || formatImageUrl(p.url),
            date: targetMemory.date,
            location: targetMemory.location.name,
            memoryId: targetMemory.id,
            memoryTitle: targetMemory.title,
            isVideo
          };
        }).filter((p) => !p.isVideo || p.url.startsWith('http'));

        if (cardPhotos.length > 0) {
          const newUrls = [
            cardPhotos[0]?.url || defaultPhotos[0],
            cardPhotos[1]?.url || cardPhotos[0]?.url || defaultPhotos[1],
            cardPhotos[2]?.url || cardPhotos[1]?.url || defaultPhotos[2],
            cardPhotos[3]?.url || cardPhotos[2]?.url || defaultPhotos[3],
          ];
          setSelectedPhotoUrls(newUrls.slice(0, photoCount));
        }

        setStripTitle(targetMemory.title);
        const formattedDate = new Date(targetMemory.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        setStripSubtitle(`${formattedDate} • ${targetMemory.location.name}`);
      }
    } else {
      if (onClearInitialMemory) onClearInitialMemory();
      setStripTitle(coupleName);
      setStripSubtitle('forever & always ❤️');
    }
  };

  // Photos filtered by the selected date card or all
  const displayedPhotos = useMemo(() => {
    if (selectedCardId === 'all') {
      return allPhotos;
    }
    const targetMemory = memories.find((m) => m.id === selectedCardId);
    if (!targetMemory) return allPhotos;
    return targetMemory.photos.map((p) => {
      const isVideo = isVideoMedia(p.url, p.mediaType);
      const ytThumb = p.url ? getVideoEmbedDetails(p.url)?.thumbnail : null;
      return {
        ...p,
        url: ytThumb || formatImageUrl(p.url),
        date: targetMemory.date,
        location: targetMemory.location.name,
        memoryId: targetMemory.id,
        memoryTitle: targetMemory.title,
        isVideo
      };
    }).filter((p) => !p.isVideo || p.url.startsWith('http'));
  }, [allPhotos, memories, selectedCardId]);

  const filters: { label: string; value: PhotoFilter; desc: string }[] = [
    { label: 'Warm Sunset', value: 'warm', desc: 'Golden hour glow' },
    { label: 'Vintage 90s', value: 'vintage', desc: 'Disposable film' },
    { label: 'Portra Film', value: 'sunset', desc: 'Pastel rich tones' },
    { label: 'Noir B&W', value: 'bw', desc: 'High-contrast monochrome' },
    { label: 'Flash Disposable', value: 'disposable', desc: 'Night flash punch' },
    { label: 'Original', value: 'normal', desc: 'Natural true colors' },
  ];

  const frameThemes = [
    { id: 'white', label: 'Paper Cream', bg: 'bg-[#fdfcf9]', hex: '#fdfcf9', text: 'text-stone-900', border: 'border-stone-200', isDark: false },
    { id: 'noir', label: 'Film Noir', bg: 'bg-[#18181b]', hex: '#18181b', text: 'text-stone-100', border: 'border-stone-700', isDark: true },
    { id: 'pink', label: 'Pastel Rose', bg: 'bg-[#fdf2f4]', hex: '#fdf2f4', text: 'text-rose-950', border: 'border-rose-200', isDark: false },
    { id: 'lavender', label: 'Lilac Dream', bg: 'bg-[#f5f3ff]', hex: '#f5f3ff', text: 'text-purple-950', border: 'border-purple-200', isDark: false },
    ...(isHolidayMode
      ? [
          { id: 'evergreen', label: '🎄 Evergreen', bg: 'bg-[#113325]', hex: '#113325', text: 'text-amber-100', border: 'border-emerald-700', isDark: true },
          { id: 'cranberry', label: '🎁 Cranberry', bg: 'bg-[#6b1426]', hex: '#6b1426', text: 'text-rose-50', border: 'border-red-800', isDark: true },
          { id: 'frost', label: '❄️ Snowy Frost', bg: 'bg-[#eff6ff]', hex: '#eff6ff', text: 'text-sky-950', border: 'border-sky-200', isDark: false },
        ]
      : []),
  ];

  const canvasBackgrounds = [
    { label: 'Oatmeal Paper', hex: '#f4f0ea' },
    { label: 'Blush Silk', hex: '#fae8eb' },
    { label: 'Cozy Latte', hex: '#ebe3d8' },
    { label: 'Matcha Sage', hex: '#e6ebe0' },
    { label: 'Midnight Film', hex: '#141416' },
    ...(isHolidayMode
      ? [
          { label: '🎄 Holiday Pine', hex: '#0f291e' },
          { label: '❄️ Winter Frost', hex: '#e6f2fa' },
        ]
      : []),
  ];

  const currentTheme = frameThemes.find((t) => t.id === frameTheme) || frameThemes[0];

  const handleSelectPhotoCount = (count: 3 | 4) => {
    setPhotoCount(count);
    if (count === 4 && selectedPhotoUrls.length < 4) {
      setSelectedPhotoUrls([...selectedPhotoUrls, defaultPhotos[3]]);
    } else if (count === 3 && selectedPhotoUrls.length > 3) {
      setSelectedPhotoUrls(selectedPhotoUrls.slice(0, 3));
    }
  };

  const handleSelectPhotoForSlot = (index: number, url: string) => {
    const updated = [...selectedPhotoUrls];
    updated[index] = url;
    setSelectedPhotoUrls(updated);
  };

  const handleAssignActiveSlot = (url: string) => {
    handleSelectPhotoForSlot(activeSlotIndex, url);
    // Auto advance to next slot for easy multi-selection
    setActiveSlotIndex((prev) => (prev + 1) % photoCount);
  };

  const handleShufflePhotos = () => {
    if (displayedPhotos.length < 3) return;
    const shuffled = [...displayedPhotos].sort(() => 0.5 - Math.random());
    setSelectedPhotoUrls(shuffled.slice(0, photoCount).map((p) => p.url));
  };

  const handleFillFromCurrentCard = () => {
    if (displayedPhotos.length === 0) return;
    const newUrls = [
      displayedPhotos[0]?.url || defaultPhotos[0],
      displayedPhotos[1]?.url || displayedPhotos[0]?.url || defaultPhotos[1],
      displayedPhotos[2]?.url || displayedPhotos[1]?.url || defaultPhotos[2],
      displayedPhotos[3]?.url || displayedPhotos[2]?.url || defaultPhotos[3],
    ];
    setSelectedPhotoUrls(newUrls.slice(0, photoCount));
  };

  // High-Resolution Instagram Canvas Rendering (1080p)
  const handleDownloadInstagram = async () => {
    setIsExporting(true);
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#f43f5e', '#ec4899', '#fde047', '#38bdf8'],
      });

      const canvas = document.createElement('canvas');
      let targetW = 1080;
      let targetH = 1920;

      if (igFormat === 'story') {
        targetW = 1080;
        targetH = 1920; // 9:16 Instagram Story
      } else if (igFormat === 'feed') {
        targetW = 1080;
        targetH = 1350; // 4:5 Instagram Portrait Feed
      } else {
        targetW = 720;
        targetH = photoCount === 4 ? 2400 : 1900; // Classic Vertical Strip
      }

      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // 1. Draw Instagram canvas background
      if (igFormat === 'strip') {
        // Strip only mode
        ctx.fillStyle = currentTheme.hex;
        ctx.fillRect(0, 0, targetW, targetH);
      } else {
        ctx.fillStyle = canvasBgColor;
        ctx.fillRect(0, 0, targetW, targetH);
      }

      // 2. Calculate Filmstrip dimensions inside the Instagram canvas
      let stripW: number;
      let stripH: number;
      let stripX: number;
      let stripY: number;

      if (igFormat === 'story') {
        stripW = 680;
        stripH = photoCount === 4 ? 1680 : 1560;
        stripX = (targetW - stripW) / 2;
        stripY = (targetH - stripH) / 2;
      } else if (igFormat === 'feed') {
        stripW = 540;
        stripH = 1220;
        stripX = (targetW - stripW) / 2;
        stripY = (targetH - stripH) / 2;
      } else {
        stripW = targetW;
        stripH = targetH;
        stripX = 0;
        stripY = 0;
      }

      // Draw Filmstrip Drop Shadow (for Story / Feed)
      if (igFormat !== 'strip') {
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
        ctx.shadowBlur = 35;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 15;
        ctx.fillStyle = currentTheme.hex;
        ctx.beginPath();
        ctx.roundRect(stripX, stripY, stripW, stripH, 24);
        ctx.fill();
        ctx.restore();
      }

      // Draw Filmstrip Body
      ctx.fillStyle = currentTheme.hex;
      ctx.beginPath();
      ctx.roundRect(stripX, stripY, stripW, stripH, igFormat === 'strip' ? 0 : 24);
      ctx.fill();

      // Filmstrip Inner Layout
      const stripPadding = igFormat === 'feed' ? 32 : 40;
      const gap = igFormat === 'feed' ? 20 : 26;
      const footerH = igFormat === 'feed' ? 140 : 180;
      const availablePhotoH = stripH - stripPadding * 2 - footerH - gap * (photoCount - 1);
      const photoSlotH = Math.floor(availablePhotoH / photoCount);
      const photoSlotW = stripW - stripPadding * 2;

      // Draw Top Perforation Holes (Retro 35mm film holes)
      const holeRadius = 6;
      const holeY = stripY + stripPadding / 2;
      ctx.fillStyle = currentTheme.isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)';
      for (let h = 0; h < 6; h++) {
        const hX = stripX + stripPadding + h * (photoSlotW / 5);
        ctx.beginPath();
        ctx.arc(hX, holeY, holeRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Photos
      const dateText = `'26 ${new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' })}`;

      for (let i = 0; i < photoCount; i++) {
        const url = selectedPhotoUrls[i] || defaultPhotos[i];
        const img = new Image();
        img.crossOrigin = 'anonymous';

        await new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = () => {
            // fallback placeholder if crossOrigin image fails
            resolve(null);
          };
          img.src = url;
        });

        const pX = stripX + stripPadding;
        const pY = stripY + stripPadding + i * (photoSlotH + gap);

        // Photo slot container background
        ctx.fillStyle = '#0a0a0a';
        ctx.beginPath();
        ctx.roundRect(pX, pY, photoSlotW, photoSlotH, 12);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(pX, pY, photoSlotW, photoSlotH, 12);
        ctx.clip();

        if (img.width && img.height) {
          const imgRatio = img.width / img.height;
          const targetRatio = photoSlotW / photoSlotH;
          let sWidth = img.width;
          let sHeight = img.height;
          let sx = 0;
          let sy = 0;

          if (imgRatio > targetRatio) {
            sWidth = img.height * targetRatio;
            sx = (img.width - sWidth) / 2;
          } else {
            sHeight = img.width / targetRatio;
            sy = (img.height - sHeight) / 2;
          }

          // Apply filter effects in canvas
          if (activeFilter === 'bw') {
            ctx.filter = 'grayscale(100%) contrast(120%)';
          } else if (activeFilter === 'warm') {
            ctx.filter = 'saturate(125%) contrast(108%) sepia(15%)';
          } else if (activeFilter === 'vintage') {
            ctx.filter = 'sepia(35%) contrast(110%) brightness(95%)';
          } else if (activeFilter === 'disposable') {
            ctx.filter = 'contrast(125%) saturate(130%) brightness(105%)';
          }

          ctx.drawImage(img, sx, sy, sWidth, sHeight, pX, pY, photoSlotW, photoSlotH);
        }

        ctx.restore();

        // 90s Orange Date Stamp on Photo (Instagram aesthetic trend!)
        if (showDateStamp) {
          ctx.save();
          ctx.fillStyle = '#ff7a00';
          ctx.shadowColor = 'rgba(255, 122, 0, 0.7)';
          ctx.shadowBlur = 4;
          ctx.font = 'bold 20px "Courier New", monospace';
          ctx.textAlign = 'right';
          ctx.fillText(dateText, pX + photoSlotW - 14, pY + photoSlotH - 14);
          ctx.restore();
        }

        // Film edge numbering (e.g. 01, 02...)
        ctx.fillStyle = currentTheme.isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.35)';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`0${i + 1} • KODAK PORTRA 400`, pX + 8, pY - 8);
      }

      // Draw Footer Inscription
      const footerY = stripY + stripH - footerH + (igFormat === 'feed' ? 45 : 60);

      // Title
      ctx.fillStyle = currentTheme.isDark ? '#f4f4f5' : '#1c1917';
      ctx.font = 'bold 36px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(stripTitle, stripX + stripW / 2, footerY);

      // Subtitle
      ctx.fillStyle = currentTheme.isDark ? '#fde68a' : '#e11d48';
      ctx.font = 'italic 26px "Caveat", cursive, sans-serif';
      ctx.fillText(stripSubtitle, stripX + stripW / 2, footerY + 40);

      // Date Stamp
      ctx.fillStyle = currentTheme.isDark ? '#cbd5e1' : '#78716c';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(
        new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
        stripX + stripW / 2,
        footerY + 74
      );

      // Download
      const link = document.createElement('a');
      link.download = `photobooth-${igFormat}-${coupleName.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png', 0.95);
      link.click();
    } catch (err) {
      console.error('Error generating Instagram filmstrip:', err);
      alert('Could not export image. Please verify photo formats.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {/* Header with Format Selector & Action */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white text-xs font-bold shadow-xs">
              <InstagramIcon className="w-3.5 h-3.5" />
              <span>Instagram Ready</span>
            </span>
            <span className="text-xs bg-rose-100 text-rose-800 font-bold px-2 py-0.5 rounded-full">
              1080p High-Res
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold font-serif text-stone-900">
            Retro Photobooth Strip
          </h2>
          <p className="text-sm font-handwriting text-stone-600 text-xl">
            Create picture-perfect filmstrips sized for Instagram Stories, Reels, and Feed posts!
          </p>
        </div>

        {/* Download Button */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleShufflePhotos}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-stone-700 bg-white border border-stone-300 rounded-full hover:bg-stone-50 shadow-xs transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-stone-500" />
            <span>Randomize Shots</span>
          </button>

          <button
            onClick={handleDownloadInstagram}
            disabled={isExporting}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 hover:opacity-95 rounded-full shadow-md shadow-rose-200 transition-all active:scale-95 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>
              {isExporting ? 'Creating 1080p Image...' : `Save for ${igFormat === 'story' ? 'IG Story (9:16)' : igFormat === 'feed' ? 'IG Post (4:5)' : 'Filmstrip'}`}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= LEFT: LIVE INSTAGRAM PREVIEW ================= */}
        <div className="lg:col-span-6 flex justify-center">
          {/* Outer container matching chosen Instagram ratio */}
          <div
            className={`transition-all duration-300 rounded-3xl p-6 sm:p-8 flex items-center justify-center border border-stone-300 shadow-2xl relative ${
              igFormat === 'story'
                ? 'w-[320px] sm:w-[350px] aspect-[9/16]'
                : igFormat === 'feed'
                ? 'w-[340px] sm:w-[380px] aspect-[4/5]'
                : 'w-[280px] sm:w-[320px]'
            }`}
            style={{ backgroundColor: igFormat === 'strip' ? currentTheme.hex : canvasBgColor }}
          >
            {/* The Filmstrip inside */}
            <div
              className={`w-full max-w-[280px] sm:max-w-[300px] p-4 sm:p-5 rounded-2xl shadow-xl border ${currentTheme.bg} ${currentTheme.border} transition-colors duration-300 relative`}
            >
              {/* Top Film Sprocket Holes */}
              <div className="flex justify-between px-2 mb-2.5 opacity-30">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-600 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-stone-600 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-stone-600 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-stone-600 inline-block"></span>
              </div>

              {/* Photos */}
              <div className="space-y-3">
                {selectedPhotoUrls.slice(0, photoCount).map((url, idx) => (
                  <div
                    key={idx}
                    onClick={() => setActiveSlotIndex(idx)}
                    className={`relative group aspect-[4/3] bg-black rounded-xl overflow-hidden border shadow-inner cursor-pointer transition-all ${
                      activeSlotIndex === idx
                        ? 'border-rose-500 ring-3 ring-rose-400/80 scale-[1.02]'
                        : 'border-black/10 hover:border-rose-300'
                    }`}
                    title={`Click to assign photo to Shot ${idx + 1}`}
                  >
                    <img
                      src={url}
                      alt={`Photobooth shot ${idx + 1}`}
                      className={`w-full h-full object-cover transition-all duration-300 ${
                        activeFilter ? `filter-${activeFilter}` : ''
                      }`}
                    />
                    
                    {/* Film Index */}
                    <span className={`absolute top-1.5 left-2 font-mono text-[9px] px-1.5 py-0.5 rounded font-bold transition-colors ${
                      activeSlotIndex === idx ? 'bg-rose-500 text-white' : 'text-white/80 bg-black/50'
                    }`}>
                      0{idx + 1}
                    </span>

                    {/* Active Slot Pill */}
                    {activeSlotIndex === idx && (
                      <span className="absolute top-1.5 right-2 font-sans text-[9px] font-bold bg-rose-500 text-white px-2 py-0.5 rounded-full shadow-md animate-pulse">
                        Selected #{idx + 1}
                      </span>
                    )}

                    {/* 90s Orange Date Stamp */}
                    {showDateStamp && (
                      <span className="absolute bottom-1.5 right-2 font-mono text-[11px] text-[#ff7a00] font-black tracking-wider drop-shadow-xs">
                        '26 {new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' })}
                      </span>
                    )}
                  </div>
                ))}
              </div>

              {/* Strip Footer Branding */}
              <div className="mt-4 text-center px-1 pb-1">
                <h4 className={`font-serif font-bold text-lg tracking-tight ${currentTheme.text}`}>
                  {stripTitle}
                </h4>
                <p className="font-script text-2xl text-rose-500 -mt-1">
                  {stripSubtitle}
                </p>
                <p className="font-mono text-[10px] text-stone-500 font-bold mt-1 uppercase tracking-widest">
                  {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>

              {/* Bottom Film Sprocket Holes */}
              <div className="flex justify-between px-2 mt-2 opacity-30">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-600 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-stone-600 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-stone-600 inline-block"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-stone-600 inline-block"></span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT: INSTAGRAM CONTROLS ================= */}
        <div className="lg:col-span-6 space-y-6 bg-white/95 backdrop-blur-md p-6 sm:p-7 rounded-3xl border border-stone-200/90 shadow-sm">
          {/* 1. Instagram Post Format (Story vs Feed vs Strip) */}
          <div>
            <h3 className="font-serif font-bold text-stone-900 text-sm mb-2.5 flex items-center gap-1.5">
              <InstagramIcon className="w-4 h-4 text-pink-600" />
              <span>Instagram Post Size</span>
            </h3>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setIgFormat('story')}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  igFormat === 'story'
                    ? 'border-pink-500 bg-pink-50/70 ring-2 ring-pink-300'
                    : 'border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Smartphone className="w-5 h-5 mx-auto text-pink-600 mb-1" />
                <div className="font-bold text-xs text-stone-900">IG Story</div>
                <div className="text-[10px] text-stone-500">9:16 (1080×1920)</div>
              </button>

              <button
                onClick={() => setIgFormat('feed')}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  igFormat === 'feed'
                    ? 'border-pink-500 bg-pink-50/70 ring-2 ring-pink-300'
                    : 'border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Layers className="w-5 h-5 mx-auto text-pink-600 mb-1" />
                <div className="font-bold text-xs text-stone-900">IG Feed</div>
                <div className="text-[10px] text-stone-500">4:5 (1080×1350)</div>
              </button>

              <button
                onClick={() => setIgFormat('strip')}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  igFormat === 'strip'
                    ? 'border-pink-500 bg-pink-50/70 ring-2 ring-pink-300'
                    : 'border-stone-200 hover:bg-stone-50'
                }`}
              >
                <Camera className="w-5 h-5 mx-auto text-pink-600 mb-1" />
                <div className="font-bold text-xs text-stone-900">Pure Strip</div>
                <div className="text-[10px] text-stone-500">Bookmark strip</div>
              </button>
            </div>
          </div>

          {/* 2. Photo Count & 90s Orange Date Stamp Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-stone-100">
            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1.5 uppercase tracking-wider">
                Number of Shots
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => handleSelectPhotoCount(3)}
                  className={`flex-1 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                    photoCount === 3 ? 'bg-rose-500 text-white border-rose-500' : 'bg-stone-50 text-stone-700 border-stone-200'
                  }`}
                >
                  3 Photos
                </button>
                <button
                  onClick={() => handleSelectPhotoCount(4)}
                  className={`flex-1 py-1.5 rounded-xl border text-xs font-bold transition-all ${
                    photoCount === 4 ? 'bg-rose-500 text-white border-rose-500' : 'bg-stone-50 text-stone-700 border-stone-200'
                  }`}
                >
                  4 Photos
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-800 mb-1.5 uppercase tracking-wider">
                90s Camera Orange Date
              </label>
              <button
                onClick={() => setShowDateStamp(!showDateStamp)}
                className={`w-full py-1.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  showDateStamp ? 'bg-amber-100 text-amber-950 border-amber-300' : 'bg-stone-50 text-stone-500 border-stone-200'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-amber-700" />
                <span>{showDateStamp ? "Orange Date: ON ('26 11 12)" : 'Orange Date: OFF'}</span>
              </button>
            </div>
          </div>

          {/* 3. Instagram Background Texture (for Story / Feed) */}
          {igFormat !== 'strip' && (
            <div>
              <h3 className="font-serif font-bold text-stone-900 text-xs mb-2 uppercase tracking-wider">
                Instagram Background Palette
              </h3>
              <div className="flex gap-2 flex-wrap">
                {canvasBackgrounds.map((bg) => (
                  <button
                    key={bg.hex}
                    onClick={() => setCanvasBgColor(bg.hex)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all ${
                      canvasBgColor === bg.hex ? 'ring-2 ring-rose-400 border-rose-400' : 'border-stone-200'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full border border-black/10 inline-block" style={{ backgroundColor: bg.hex }}></span>
                    <span>{bg.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 4. Vintage Photo Filter */}
          <div>
            <h3 className="font-serif font-bold text-stone-900 text-xs mb-2 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-rose-500" />
              <span>Vintage Photo Filter</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {filters.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setActiveFilter(f.value)}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    activeFilter === f.value
                      ? 'border-rose-400 bg-rose-50/80 ring-2 ring-rose-300'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <div className="font-bold text-xs text-stone-900">{f.label}</div>
                  <div className="text-[10px] text-stone-500 mt-0.5">{f.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 5. Filmstrip Frame Theme */}
          <div>
            <h3 className="font-serif font-bold text-stone-900 text-xs mb-2 uppercase tracking-wider flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-rose-500" />
              <span>Strip Paper Color</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {frameThemes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFrameTheme(t.id as any)}
                  className={`p-2 rounded-xl border text-center transition-all ${
                    frameTheme === t.id
                      ? 'border-rose-400 bg-rose-50 ring-2 ring-rose-300'
                      : 'border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  <div className={`w-full h-5 rounded-md mb-1 border ${t.bg} ${t.border}`} />
                  <span className="text-xs font-bold text-stone-800">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 6. Inscriptions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[10px] font-bold text-stone-700 mb-1 uppercase tracking-wider">Strip Inscription</label>
              <input
                type="text"
                value={stripTitle}
                onChange={(e) => setStripTitle(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-serif font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-stone-700 mb-1 uppercase tracking-wider">Handwritten Subtitle</label>
              <input
                type="text"
                value={stripSubtitle}
                onChange={(e) => setStripSubtitle(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-stone-50 border border-stone-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-rose-400 font-handwriting text-base font-bold"
              />
            </div>
          </div>

          {/* 7. Date Card Source & 4-Photo Slot Assignment */}
          <div className="space-y-4 pt-1 border-t border-stone-100">
            {/* Header & Date Card Filter Dropdown */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                <h3 className="font-serif font-bold text-stone-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-rose-500" />
                  <span>Choose Photos &amp; Assign to Slots</span>
                </h3>

                <div className="flex items-center gap-1.5">
                  {selectedCardId !== 'all' && (
                    <button
                      type="button"
                      onClick={handleFillFromCurrentCard}
                      className="px-2.5 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                      title="Fill all 4 slots with photos from this card"
                    >
                      Fill All Slots
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleShufflePhotos}
                    className="px-2.5 py-1 text-[11px] font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 border border-stone-200 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    title="Randomly shuffle photos into the photostrip"
                  >
                    <RefreshCw className="w-3 h-3 text-stone-500" />
                    <span>Shuffle</span>
                  </button>
                </div>
              </div>

              {/* Card Filter Selector */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Filter className="w-3.5 h-3.5 text-stone-400" />
                </div>
                <select
                  value={selectedCardId}
                  onChange={(e) => handleSelectCardFilter(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 text-xs font-medium bg-stone-50 hover:bg-stone-100/80 border border-stone-300 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 text-stone-900 cursor-pointer transition-colors"
                >
                  <option value="all">🌟 All Dates &amp; Photos ({allPhotos.length} photos available)</option>
                  {memories.map((m) => (
                    <option key={m.id} value={m.id}>
                      📅 {new Date(m.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} — {m.title} ({m.photos.length} {m.photos.length === 1 ? 'photo' : 'photos'})
                    </option>
                  ))}
                </select>
              </div>

              {selectedCardId !== 'all' && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-stone-600 bg-rose-50/70 border border-rose-100 px-2.5 py-1 rounded-lg">
                  <span className="truncate">
                    Showing photos from: <strong className="text-rose-900">{memories.find(m => m.id === selectedCardId)?.title}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectCardFilter('all')}
                    className="text-rose-600 hover:text-rose-800 font-bold ml-2 underline shrink-0 cursor-pointer"
                  >
                    Show all photos
                  </button>
                </div>
              )}
            </div>

            {/* 4 Interactive Slot Tiles (1, 2, 3, 4) */}
            <div className="bg-stone-50 border border-stone-200/90 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-stone-700 uppercase tracking-wider">
                  Photostrip Slots
                </span>
                <span className="text-[11px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                  Assigning to Slot #{activeSlotIndex + 1}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {Array.from({ length: photoCount }).map((_, slotIdx) => {
                  const isCurrentActive = activeSlotIndex === slotIdx;
                  const photoUrl = selectedPhotoUrls[slotIdx];
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      onClick={() => setActiveSlotIndex(slotIdx)}
                      className={`relative rounded-xl overflow-hidden border-2 p-1 text-left transition-all cursor-pointer ${
                        isCurrentActive
                          ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300 shadow-xs scale-[1.02]'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      }`}
                    >
                      <div className="relative aspect-4/3 rounded-lg overflow-hidden bg-stone-900 mb-1">
                        {photoUrl ? (
                          <img src={photoUrl} alt={`Slot ${slotIdx + 1}`} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs font-bold">
                            Empty
                          </div>
                        )}
                        <span className={`absolute top-1 left-1 w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shadow-sm ${
                          isCurrentActive ? 'bg-rose-500 text-white' : 'bg-black/70 text-white'
                        }`}>
                          {slotIdx + 1}
                        </span>
                      </div>
                      <div className="text-center font-bold text-[10px] text-stone-800 truncate">
                        Shot {slotIdx + 1}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Photo Gallery Grid with Direct [1] [2] [3] [4] Slot Assign Buttons */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-stone-600">
                  Select a photo (tap to assign to Slot #{activeSlotIndex + 1}, or tap a slot number):
                </span>
                <span className="text-[10px] text-stone-400">
                  {displayedPhotos.length} {displayedPhotos.length === 1 ? 'photo' : 'photos'}
                </span>
              </div>

              {displayedPhotos.length === 0 ? (
                <div className="p-6 text-center bg-stone-50 rounded-2xl border border-dashed border-stone-200 text-stone-500 text-xs">
                  No photos found for this selection. Try picking "All Dates &amp; Photos".
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 max-h-[290px] overflow-y-auto p-1.5 bg-stone-50/50 rounded-2xl border border-stone-200">
                  {displayedPhotos.map((p, idx) => {
                    // Check if this photo is assigned to any slots
                    const assignedSlots = selectedPhotoUrls
                      .slice(0, photoCount)
                      .map((url, sIdx) => (url === p.url ? sIdx + 1 : null))
                      .filter((val): val is number => val !== null);

                    return (
                      <div
                        key={idx}
                        className={`group relative rounded-xl overflow-hidden border-2 transition-all bg-white flex flex-col justify-between shadow-2xs ${
                          assignedSlots.length > 0
                            ? 'border-rose-400 ring-1 ring-rose-300'
                            : 'border-stone-200 hover:border-stone-400'
                        }`}
                      >
                        {/* Thumbnail clickable area */}
                        <button
                          type="button"
                          onClick={() => handleAssignActiveSlot(p.url)}
                          className="relative aspect-square w-full overflow-hidden cursor-pointer focus:outline-hidden"
                          title={`Click to assign to active Slot #${activeSlotIndex + 1}`}
                        >
                          <img
                            src={p.url}
                            alt="thumbnail"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                          />

                          {/* Slot Badges on thumbnail */}
                          {assignedSlots.length > 0 && (
                            <div className="absolute top-1 left-1 flex gap-0.5 z-10">
                              {assignedSlots.map((slotNum) => (
                                <span
                                  key={slotNum}
                                  className="w-4 h-4 rounded-full bg-rose-500 text-white font-bold text-[9px] flex items-center justify-center shadow-xs"
                                  title={`Assigned to Shot ${slotNum}`}
                                >
                                  {slotNum}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Quick Assign Overlay on Hover */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                            <span className="text-[10px] font-bold text-white bg-rose-600 px-2 py-0.5 rounded-full shadow-sm">
                              + Slot #{activeSlotIndex + 1}
                            </span>
                          </div>
                        </button>

                        {/* Direct Slot Assignment Buttons: [1] [2] [3] [4] */}
                        <div className="p-1 bg-white border-t border-stone-100 flex items-center justify-center gap-1">
                          {Array.from({ length: photoCount }).map((_, sIdx) => {
                            const isAssignedToThisSlot = selectedPhotoUrls[sIdx] === p.url;
                            return (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSelectPhotoForSlot(sIdx, p.url);
                                }}
                                className={`flex-1 py-0.5 rounded font-bold text-[10px] transition-all cursor-pointer ${
                                  isAssignedToThisSlot
                                    ? 'bg-rose-500 text-white shadow-2xs'
                                    : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
                                }`}
                                title={`Assign to Slot ${sIdx + 1}`}
                              >
                                {sIdx + 1}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
