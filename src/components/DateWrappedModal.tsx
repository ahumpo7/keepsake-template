import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import confetti from 'canvas-confetti';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  Pause, 
  Volume2, 
  VolumeX, 
  X, 
  Download, 
  Sparkles, 
  Heart, 
  MapPin, 
  Calendar, 
  RotateCcw,
  Film,
  Camera,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import type { Memory, CoupleSettings } from '../types';
import { formatImageUrl } from '../utils/imageUrl';

interface DateWrappedModalProps {
  isOpen: boolean;
  onClose: () => void;
  memories: Memory[];
  settings: CoupleSettings;
  partner1: string;
  partner2: string;
  daysTogether: number;
}

export const DateWrappedModal: React.FC<DateWrappedModalProps> = ({
  isOpen,
  onClose,
  memories,
  partner1,
  partner2,
  daysTogether,
}) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);

  // Audio Synth for cozy background ambient soundtrack
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isPlayingAudioRef = useRef(false);
  const musicTimerRef = useRef<any>(null);

  // Auto-advance timer (5.8 seconds per movie scene)
  const SLIDE_DURATION = 5800;
  const [slideProgress, setSlideProgress] = useState(0);

  // Collect all unique photos from memories with deduplication
  const uniquePhotos = useMemo(() => {
    const list: {
      url: string;
      title: string;
      date: string;
      location?: string;
      mood?: string;
      memoryId: string;
      priority: number;
    }[] = [];

    const seenUrls = new Set<string>();

    memories.forEach((m) => {
      (m.photos || []).forEach((p) => {
        if (p?.url && !seenUrls.has(p.url)) {
          seenUrls.add(p.url);
          const isRealPhoto = p.url.startsWith('data:') || p.url.includes('cloudinary') || p.url.includes('google');
          const isCoffeeOrStock = p.url.includes('coffee') || p.caption?.toLowerCase().includes('coffee') || p.url.includes('unsplash');

          list.push({
            url: p.url,
            title: m.title || 'Our Date',
            date: m.date,
            location: m.location?.name || m.location?.city || '',
            mood: m.mood || 'romantic',
            memoryId: m.id,
            priority: isCoffeeOrStock ? 0 : isRealPhoto ? 2 : 1,
          });
        }
      });
    });

    // Prioritize real couple photos first
    list.sort((a, b) => b.priority - a.priority);

    if (list.length === 0) {
      list.push({
        url: '',
        title: 'Our Journey',
        date: '2026-09-18',
        location: '',
        mood: 'romantic',
        memoryId: 'fallback',
        priority: 1,
      });
    }

    return list;
  }, [memories]);

  // Pick distinct photos for every scene so NO SCENE EVER REPEATS A PICTURE
  const sceneItems = useMemo(() => {
    const usedUrls = new Set<string>();
    const usedMemoryIds = new Set<string>();

    const pickPhoto = (preferredKeyword?: string) => {
      // 1. Try to find a photo from a memory matching preferredKeyword that hasn't been used
      if (preferredKeyword) {
        const match = uniquePhotos.find(
          (p) =>
            !usedUrls.has(p.url) &&
            !usedMemoryIds.has(p.memoryId) &&
            p.title.toLowerCase().includes(preferredKeyword.toLowerCase())
        );
        if (match) {
          usedUrls.add(match.url);
          usedMemoryIds.add(match.memoryId);
          return match;
        }
      }

      // 2. Try to find an unused photo from a memory whose memoryId hasn't been featured yet
      const fromNewMemory = uniquePhotos.find(
        (p) => !usedUrls.has(p.url) && !usedMemoryIds.has(p.memoryId)
      );
      if (fromNewMemory) {
        usedUrls.add(fromNewMemory.url);
        usedMemoryIds.add(fromNewMemory.memoryId);
        return fromNewMemory;
      }

      // 3. Fallback: Any photo whose URL hasn't been used
      const nextUnusedUrl = uniquePhotos.find((p) => !usedUrls.has(p.url));
      if (nextUnusedUrl) {
        usedUrls.add(nextUnusedUrl.url);
        return nextUnusedUrl;
      }

      // 4. Absolute fallback by index
      const fallback = uniquePhotos[usedUrls.size % (uniquePhotos.length || 1)];
      return fallback || uniquePhotos[0];
    };

    // Scene 0: The Beginning (e.g. Meet the Mom / Football Game)
    const s0 = pickPhoto('meet-the-mom');
    // Scene 1: The Journey (e.g. Moonlight Dancing / Stargazing)
    const s1 = pickPhoto('moonlight');
    // Scene 2: Sweetest Moments (e.g. Corn Maze)
    const s2 = pickPhoto('corn maze');
    // Scene 3: The Big Adventure (e.g. Halloween in AC)
    const s3 = pickPhoto('halloween');
    // Scene 4: Love Trail (e.g. AC in the rain)
    const s4 = pickPhoto('rain');
    // Scene 5: The Superlative (Another unique couple portrait)
    const s5 = pickPhoto();

    return [s0, s1, s2, s3, s4, s5];
  }, [uniquePhotos]);

  // Calculate dynamic stats from memories
  const stats = useMemo(() => {
    const totalDates = memories.length;
    const totalPhotos = memories.reduce((acc, m) => acc + (m.photos?.length || 0), 0);

    // Unique cities / places
    const locations = memories
      .map((m) => m.location?.city || m.location?.name)
      .filter((loc): loc is string => Boolean(loc));
    const uniqueLocations = Array.from(new Set(locations));

    // Date with most photos
    const mostPhotographedDate = [...memories].sort(
      (a, b) => (b.photos?.length || 0) - (a.photos?.length || 0)
    )[0] || memories[0];

    // Couple archetype
    let archetype = 'The Inseparable Soulmates';
    let archetypeDesc = 'You turn every everyday moment into an unforgettable date night.';
    let archetypeEmoji = '💫';

    const topMood = memories[0]?.mood?.toLowerCase() || 'romantic';
    if (topMood.includes('laugh') || topMood.includes('funny')) {
      archetype = 'The Partners in Laughter';
      archetypeDesc = 'Cracking up together, non-stop smiles, and making ordinary days extraordinary.';
      archetypeEmoji = '✨';
    } else if (topMood.includes('adventure')) {
      archetype = 'The Wild Explorers';
      archetypeDesc = 'Always ready for road trips, scenic overlooks, and spontaneous detours.';
      archetypeEmoji = '🌲';
    } else {
      archetype = 'The Hopeless Romantics';
      archetypeDesc = 'Deep conversations, tight hugs, holding hands, and endless sweet memories.';
      archetypeEmoji = '🌹';
    }

    return {
      totalDates,
      totalPhotos,
      uniqueLocations,
      mostPhotographedDate,
      archetype,
      archetypeDesc,
      archetypeEmoji,
    };
  }, [memories]);

  const TOTAL_SLIDES = 7;

  // Romantic acoustic Rhodes / music-box synthesizer
  const playRomanticNote = (
    ctx: AudioContext,
    freq: number,
    time: number,
    gainLevel = 0.038,
    decay = 2.4
  ) => {
    try {
      const osc1 = ctx.createOscillator();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, time);

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, time);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, time);
      filter.Q.setValueAtTime(1.1, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(gainLevel, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + decay);
      osc2.stop(time + decay);
    } catch {}
  };

  const playRomanticBass = (ctx: AudioContext, freq: number, time: number) => {
    try {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(220, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(0.045, time + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 3.4);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(time);
      osc.stop(time + 3.4);
    } catch {}
  };

  const startBackgroundMelody = () => {
    if (isMuted) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }

      isPlayingAudioRef.current = true;
      const ctx = audioCtxRef.current;

      const sequence = [
        // Bar 0: Cmaj7
        { bass: 65.41, harmony: 130.81, melody: 523.25 }, // C2, C3, C5
        { bass: 0, harmony: 196.00, melody: 329.63 },     // G3, E4
        { bass: 0, harmony: 246.94, melody: 392.00 },     // B3, G4
        { bass: 0, harmony: 0, melody: 493.88 },          // B4
        // Bar 1: Am9
        { bass: 55.00, harmony: 110.00, melody: 523.25 }, // A1, A2, C5
        { bass: 0, harmony: 164.81, melody: 493.88 },     // E3, B4
        { bass: 0, harmony: 196.00, melody: 392.00 },     // G3, G4
        { bass: 0, harmony: 0, melody: 329.63 },          // E4
        // Bar 2: Fmaj9
        { bass: 43.65, harmony: 87.31, melody: 440.00 },  // F1, F2, A4
        { bass: 0, harmony: 130.81, melody: 523.25 },     // C3, C5
        { bass: 0, harmony: 164.81, melody: 659.25 },     // E3, E5
        { bass: 0, harmony: 0, melody: 587.33 },          // D5
        // Bar 3: G6
        { bass: 49.00, harmony: 98.00, melody: 493.88 },  // G1, G2, B4
        { bass: 0, harmony: 146.83, melody: 392.00 },     // D3, G4
        { bass: 0, harmony: 196.00, melody: 587.33 },     // G3, D5
        { bass: 0, harmony: 0, melody: 523.25 },          // C5
      ];

      let stepIndex = 0;

      const scheduleNextStep = () => {
        if (!isPlayingAudioRef.current || !ctx || ctx.state !== 'running') return;
        const current = sequence[stepIndex % sequence.length];
        const now = ctx.currentTime;

        if (current.bass > 0) playRomanticBass(ctx, current.bass, now);
        if (current.harmony > 0) playRomanticNote(ctx, current.harmony, now, 0.025, 2.0);
        if (current.melody > 0) playRomanticNote(ctx, current.melody, now, 0.038, 2.2);

        stepIndex++;
        musicTimerRef.current = setTimeout(scheduleNextStep, 380);
      };

      scheduleNextStep();
    } catch {}
  };

  const stopBackgroundMelody = () => {
    isPlayingAudioRef.current = false;
    if (musicTimerRef.current) {
      clearTimeout(musicTimerRef.current);
      musicTimerRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'running') {
      audioCtxRef.current.suspend();
    }
  };

  useEffect(() => {
    if (isOpen && !isMuted) {
      startBackgroundMelody();
    } else {
      stopBackgroundMelody();
    }
    return () => stopBackgroundMelody();
  }, [isOpen, isMuted]);

  // Cinema Auto-Advance Timer
  useEffect(() => {
    if (!isOpen || isPaused) return;

    const intervalTime = 50;
    const step = (intervalTime / SLIDE_DURATION) * 100;

    const timer = setInterval(() => {
      setSlideProgress((prev) => {
        if (prev >= 100) {
          if (currentSlide < TOTAL_SLIDES - 1) {
            setCurrentSlide((curr) => curr + 1);
            return 0;
          } else {
            setIsPaused(true);
            return 100;
          }
        }
        return prev + step;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isOpen, isPaused, currentSlide, TOTAL_SLIDES]);

  const handleNextSlide = () => {
    if (currentSlide < TOTAL_SLIDES - 1) {
      setCurrentSlide((prev) => prev + 1);
      setSlideProgress(0);
    }
  };

  const handlePrevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide((prev) => prev - 1);
      setSlideProgress(0);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' || e.key === ' ') handleNextSlide();
      else if (e.key === 'ArrowLeft') handlePrevSlide();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, currentSlide]);

  // Load image helper for canvas export
  const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = formatImageUrl(url);
    });
  };

  // Multi-Photo Movie Poster Export (1080x1920)
  const handleGenerateVideo = async () => {
    setIsGeneratingVideo(true);
    setDownloadProgress(20);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Dark cinema background
      const grad = ctx.createLinearGradient(0, 0, 1080, 1920);
      grad.addColorStop(0, '#0a0312');
      grad.addColorStop(0.35, '#1e042b');
      grad.addColorStop(0.7, '#11031c');
      grad.addColorStop(1, '#050108');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1920);

      // Top glowing orb
      ctx.beginPath();
      ctx.arc(540, 360, 420, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
      ctx.fill();

      // Top Header
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 32px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`🎬 A LOVE STORY IN MOTION 🎬`, 540, 140);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 78px Georgia, serif';
      ctx.fillText(`${partner1} & ${partner2}`, 540, 230);

      ctx.fillStyle = '#fbcfe8';
      ctx.font = 'bold 30px sans-serif';
      ctx.fillText(`${daysTogether} Days Together • ${stats.totalDates} Dates Logged`, 540, 290);

      setDownloadProgress(50);

      // Load top distinct couple photos for poster
      const photoUrls = [
        sceneItems[0]?.url,
        sceneItems[1]?.url,
        sceneItems[2]?.url,
        sceneItems[3]?.url,
      ].filter(Boolean);

      const loadedImages = await Promise.allSettled(photoUrls.map((u) => loadImage(u)));
      const validImgs: HTMLImageElement[] = [];
      loadedImages.forEach((res) => {
        if (res.status === 'fulfilled' && res.value.width > 0) {
          validImgs.push(res.value);
        }
      });

      // Render 2x2 Movie Gallery Grid
      const gridY = 345;
      const cellW = 440;
      const cellH = 430;
      const gap = 30;
      const startX = 85;

      const positions = [
        { x: startX, y: gridY },
        { x: startX + cellW + gap, y: gridY },
        { x: startX, y: gridY + cellH + gap },
        { x: startX + cellW + gap, y: gridY + cellH + gap },
      ];

      for (let i = 0; i < 4; i++) {
        const pos = positions[i];
        const img = validImgs[i] || validImgs[0];

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(pos.x, pos.y, cellW, cellH, 20);
        ctx.fill();

        if (img) {
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(pos.x + 14, pos.y + 14, cellW - 28, cellH - 70, 14);
          ctx.clip();
          ctx.drawImage(img, pos.x + 14, pos.y + 14, cellW - 28, cellH - 70);
          ctx.restore();
        }

        ctx.fillStyle = '#475569';
        ctx.font = 'bold 20px Georgia, serif';
        ctx.textAlign = 'center';
        const photoLabel = sceneItems[i]?.title || `Scene ${i + 1}`;
        ctx.fillText(photoLabel.slice(0, 24), pos.x + cellW / 2, pos.y + cellH - 22);
      }

      setDownloadProgress(80);

      // Archetype Banner
      const archY = 1300;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.roundRect(85, archY, 910, 160, 28);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 44px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${stats.archetypeEmoji} ${stats.archetype}`, 540, archY + 68);

      ctx.fillStyle = '#fbcfe8';
      ctx.font = 'italic 26px sans-serif';
      ctx.fillText(`"${stats.archetypeDesc}"`, 540, archY + 118);

      // Stat Pills
      const pillY = 1510;
      const pillW = 280;
      const pillH = 150;

      // Pill 1
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(85, pillY, pillW, pillH, 22);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(`TOTAL DATES`, 85 + pillW / 2, pillY + 50);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 50px sans-serif';
      ctx.fillText(`${stats.totalDates}`, 85 + pillW / 2, pillY + 115);

      // Pill 2
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(400, pillY, pillW, pillH, 22);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(`PHOTOS`, 400 + pillW / 2, pillY + 50);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 50px sans-serif';
      ctx.fillText(`${stats.totalPhotos}`, 400 + pillW / 2, pillY + 115);

      // Pill 3
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(715, pillY, pillW, pillH, 22);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 24px monospace';
      ctx.fillText(`PLACES`, 715 + pillW / 2, pillY + 50);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 50px sans-serif';
      ctx.fillText(`${stats.uniqueLocations.length}`, 715 + pillW / 2, pillY + 115);

      // Bottom signature
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`KEEPSAKE CINEMA • ${partner1.toUpperCase()} & ${partner2.toUpperCase()} ❤️`, 540, 1780);

      setDownloadProgress(95);

      const link = document.createElement('a');
      link.download = `date-movie-${partner1.toLowerCase()}-${partner2.toLowerCase()}-${new Date().getFullYear()}.png`;
      link.href = canvas.toDataURL('image/png', 0.95);
      link.click();

      confetti({
        particleCount: 80,
        spread: 80,
        origin: { y: 0.5 },
      });
    } catch (err) {
      console.error('Error generating movie poster', err);
    } finally {
      setIsGeneratingVideo(false);
      setDownloadProgress(null);
    }
  };

  if (!isOpen) return null;

  // Movie scene slide definitions (each using a guaranteed distinct photo from our dates)
  const movieScenes = [
    {
      sceneNum: 'SCENE 01 / 07',
      tag: 'A LOVE STORY',
      title: `${partner1} & ${partner2}`,
      subtitle: `${sceneItems[0]?.title || 'Our Adventure'} • Day ${daysTogether}`,
      photo: sceneItems[0]?.url || '',
      quote: 'Where it all began and every moment since.',
    },
    {
      sceneNum: 'SCENE 02 / 07',
      tag: 'CHAPTER I: THE JOURNEY',
      title: `${daysTogether} Days of Love`,
      subtitle: `${sceneItems[1]?.title || 'Everyday Magic'} • ${sceneItems[1]?.date || ''}`,
      photo: sceneItems[1]?.url || '',
      quote: `${stats.totalDates} dates captured • ${stats.totalPhotos} photos of us.`,
    },
    {
      sceneNum: 'SCENE 03 / 07',
      tag: 'CHAPTER II: THE SWEETEST MOMENTS',
      title: sceneItems[2]?.title || 'Laughing Till Our Stomachs Hurt',
      subtitle: `📍 ${sceneItems[2]?.location || 'Our Sweet Spot'} • ${sceneItems[2]?.date || ''}`,
      photo: sceneItems[2]?.url || '',
      quote: 'With you, even the simplest nights feel magical.',
    },
    {
      sceneNum: 'SCENE 04 / 07',
      tag: 'CHAPTER III: THE BIG ADVENTURE',
      title: sceneItems[3]?.title || 'Our Most Captured Date',
      subtitle: `📍 ${sceneItems[3]?.location || 'Unforgettable Date'} • ${sceneItems[3]?.date || ''}`,
      photo: sceneItems[3]?.url || '',
      quote: 'A day we wished would never end.',
    },
    {
      sceneNum: 'SCENE 05 / 07',
      tag: 'CHAPTER IV: OUR LOVE TRAIL',
      title: sceneItems[4]?.title || 'Footprints Across Every City',
      subtitle: `📍 ${sceneItems[4]?.location || stats.uniqueLocations[0] || 'Our Favorite Place'} • ${sceneItems[4]?.date || ''}`,
      photo: sceneItems[4]?.url || '',
      quote: `${stats.uniqueLocations.length} unforgettable destinations side by side.`,
    },
    {
      sceneNum: 'SCENE 06 / 07',
      tag: 'CHAPTER V: THE SUPERLATIVE',
      title: `${stats.archetypeEmoji} ${stats.archetype}`,
      subtitle: `${partner1} & ${partner2} • 100% In Love`,
      photo: sceneItems[5]?.url || '',
      quote: stats.archetypeDesc,
    },
  ];

  const currentScene = movieScenes[currentSlide];

  const modalContent = (
    <div className="fixed inset-0 z-[99999] bg-black/98 backdrop-blur-2xl flex items-center justify-center select-none overflow-hidden animate-in fade-in duration-300">
      
      {/* Phone / Cinema Frame (Widescreen 9:16 vertical theatre screen) */}
      <div className="relative w-full max-w-[430px] h-[94vh] max-h-[890px] rounded-3xl overflow-hidden shadow-2xl flex flex-col justify-between border border-white/20 bg-black">
        
        {/* Top Film Strip Progress Bars */}
        <div className="absolute top-3 left-3 right-3 z-50 flex items-center gap-1.5 pointer-events-none">
          {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
            const isCompleted = idx < currentSlide;
            const isCurrent = idx === currentSlide;
            return (
              <div
                key={idx}
                className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden backdrop-blur-xs"
              >
                <div
                  className="h-full bg-rose-400 transition-all duration-75"
                  style={{
                    width: isCompleted ? '100%' : isCurrent ? `${slideProgress}%` : '0%',
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Top Cinema Control Bar */}
        <div className="absolute top-6 left-4 right-4 z-50 flex items-center justify-between text-white pointer-events-auto">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono font-bold tracking-widest uppercase bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/15 flex items-center gap-1.5 shadow-lg">
              <Film className="w-3 h-3 text-rose-400" />
              <span>{currentSlide === 6 ? 'THE FINALE' : `SCENE 0${currentSlide + 1} / 07`}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPaused(!isPaused)}
              className="p-2 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white transition-colors cursor-pointer border border-white/10"
              title={isPaused ? 'Play movie' : 'Pause movie'}
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white transition-colors cursor-pointer border border-white/10"
              title={isMuted ? 'Unmute soundtrack' : 'Mute soundtrack'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-rose-400" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md text-white transition-colors cursor-pointer border border-white/10"
              title="Close Movie"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tap targets for navigation */}
        <div 
          onClick={handlePrevSlide}
          className="absolute inset-y-0 left-0 w-1/4 z-30 cursor-pointer"
          title="Previous Scene"
        />
        <div 
          onClick={handleNextSlide}
          className="absolute inset-y-0 right-0 w-1/4 z-30 cursor-pointer"
          title="Next Scene"
        />

        {/* ================= CINEMATIC MOVIE SCENES (SLIDES 0 - 5) ================= */}
        <AnimatePresence mode="wait">
          {currentSlide < 6 && currentScene && (
            <motion.div
              key={`scene-${currentSlide}`}
              initial={{ opacity: 0, scale: 1.04, filter: 'blur(4px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.96, filter: 'blur(4px)' }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full h-full flex flex-col justify-between p-4 pt-14 pb-5 overflow-hidden"
            >
              {/* Giant Cinema Frame Photo (Takes up 80%+ of the screen) */}
              <div className="relative w-full h-[76vh] max-h-[690px] rounded-3xl overflow-hidden shadow-2xl border border-white/20 bg-stone-950 flex flex-col justify-end">
                
                {/* Slow Ken Burns pan & zoom animation */}
                <motion.div
                  key={`kenburns-${currentSlide}`}
                  initial={{ scale: 1.0 }}
                  animate={{ scale: 1.09, x: currentSlide % 2 === 0 ? 8 : -8 }}
                  transition={{ duration: 6.0, ease: 'linear' }}
                  className="absolute inset-0 w-full h-full"
                >
                  {currentScene.photo ? (
                    <img
                      src={formatImageUrl(currentScene.photo)}
                      alt={currentScene.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-rose-950 to-purple-950 flex items-center justify-center">
                      <Heart className="w-16 h-16 text-rose-400 fill-rose-400 animate-pulse" />
                    </div>
                  )}
                </motion.div>

                {/* Subtle cinematic film grain & warm corner light leak */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent pointer-events-none" />

                {/* Lower Third Movie Subtitle Caption */}
                <div className="relative z-20 p-5 pb-6 text-left">
                  {/* Scene Badge */}
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-500/30 border border-rose-400/40 text-rose-300 text-[10px] font-mono font-bold uppercase tracking-wider mb-2 backdrop-blur-md">
                    {currentScene.tag}
                  </span>

                  {/* Big Movie Title */}
                  <h2 className="font-serif text-2xl sm:text-3xl font-black text-white leading-tight drop-shadow-md">
                    {currentScene.title}
                  </h2>

                  {/* Subtitle location / dates */}
                  <p className="text-stone-300 text-xs sm:text-sm font-medium mt-1 drop-shadow-xs flex items-center gap-1.5">
                    {currentScene.subtitle}
                  </p>

                  {/* Emotional quote */}
                  <p className="text-rose-200 text-xs font-serif italic mt-2.5 leading-relaxed border-l-2 border-rose-400 pl-2.5">
                    "{currentScene.quote}"
                  </p>
                </div>
              </div>

              {/* Bottom Subtle Bar */}
              <div className="flex items-center justify-between text-white/50 text-[10px] font-mono px-2 pt-2">
                <span>{partner1} &amp; {partner2}</span>
                <span className="flex items-center gap-1 text-rose-400">
                  <span>Tap screen to skip</span>
                  <ChevronRight className="w-3 h-3" />
                </span>
              </div>
            </motion.div>
          )}

          {/* ================= SCENE 07: THE FINALE & CREDITS (SLIDE 6) ================= */}
          {currentSlide === 6 && (
            <motion.div
              key="scene-finale"
              initial={{ opacity: 0, scale: 1.04, filter: 'blur(4px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.96, filter: 'blur(4px)' }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full h-full flex flex-col justify-between p-4 pt-14 pb-5 overflow-hidden text-center"
            >
              {/* Cinema Backdrop */}
              <div className="relative w-full h-[76vh] max-h-[690px] rounded-3xl overflow-hidden shadow-2xl border border-white/20 bg-gradient-to-br from-rose-950 via-purple-950 to-stone-950 p-5 flex flex-col justify-between">
                
                {/* Header */}
                <div className="pt-2">
                  <span className="text-[10px] font-mono font-bold text-rose-300 tracking-widest uppercase">
                    THE END CREDITS
                  </span>
                  <h2 className="font-serif text-3xl font-black text-white mt-1">
                    {partner1} &amp; {partner2}
                  </h2>
                  <p className="text-xs text-stone-300 mt-0.5">
                    2026 Recap • Forever &amp; Always ❤️
                  </p>
                </div>

                {/* 4-Photo Moving Film Reel of Us */}
                <div className="w-full my-auto space-y-2">
                  <div className="grid grid-cols-2 gap-2 max-w-[280px] mx-auto">
                    {[0, 1, 2, 3].map((idx) => {
                      const photoItem = sceneItems[idx] || sceneItems[0];
                      return (
                        <div
                          key={idx}
                          className="aspect-[4/4] rounded-2xl overflow-hidden bg-stone-900 border border-white/25 shadow-lg group relative"
                        >
                          <img
                            src={formatImageUrl(photoItem.url)}
                            alt="Us"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-80" />
                          <div className="absolute bottom-1 left-2 right-2 text-[10px] font-bold text-white truncate text-left">
                            {photoItem.title || 'Us'}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Summary Strip */}
                  <div className="bg-black/40 backdrop-blur-md rounded-2xl py-2 px-3 border border-white/15 max-w-[280px] mx-auto text-xs text-stone-200 flex items-center justify-between">
                    <span className="font-serif font-bold text-white">Day {daysTogether}</span>
                    <span className="font-mono text-[11px] text-rose-300 font-bold">
                      {stats.totalDates} Dates • {stats.totalPhotos} Photos
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-2 pb-2">
                  <button
                    type="button"
                    onClick={handleGenerateVideo}
                    disabled={isGeneratingVideo}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-500 via-pink-500 to-purple-600 hover:from-rose-600 hover:to-purple-700 text-white font-bold text-xs sm:text-sm shadow-xl flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    {isGeneratingVideo ? (
                      <>
                        <Sparkles className="w-4 h-4 animate-spin" />
                        <span>Rendering Movie Poster {downloadProgress ? `(${downloadProgress}%)` : ''}...</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-4 h-4" />
                        <span>Download Movie Poster &amp; Story 📸</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentSlide(0);
                      setSlideProgress(0);
                      setIsPaused(false);
                    }}
                    className="w-full py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay Movie From Beginning</span>
                  </button>
                </div>
              </div>

              {/* Bottom Subtle Bar */}
              <div className="flex items-center justify-between text-white/50 text-[10px] font-mono px-2 pt-2">
                <span>The End</span>
                <span className="text-rose-400 font-bold">{partner1} &amp; {partner2} ❤️</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scene Indicator */}
        <div className="absolute bottom-2 left-0 right-0 z-40 text-center pointer-events-none">
          <span className="text-[10px] text-white/40 font-mono">
            {currentSlide + 1} of {TOTAL_SLIDES}
          </span>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
