import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, 
  Heart, 
  LayoutGrid, 
  Plus, 
  RotateCcw, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Columns,
  Move,
  Lock,
  Sparkles,
  Calendar,
  ChevronDown,
  X
} from 'lucide-react';
import type { Memory } from '../types';
import { PolaroidCard } from './PolaroidCard';
import { MemoryFocusModal } from './MemoryFocusModal';
import { ShareMemoryModal } from './ShareMemoryModal';
import { CorkboardDecorations } from './CorkboardDecorations';
import { getEffectiveCardPosition, getCanonicalSlotPositions } from '../utils/positionUtils';
import { CORKBOARD_WALLPAPERS } from '../data/corkboardWallpapers';

interface ScrapbookBoardProps {
  memories: Memory[];
  onDelete: (id: string) => void;
  onEdit: (memory: Memory) => void;
  onToggleFavorite: (id: string) => void;
  onOpenScratch: (memory: Memory) => void;
  onOpenAddModal: () => void;
  onUpdatePosition: (id: string, pos: { x: number; y: number; rotation: number }, isMobileContext?: boolean) => void;
  onResetPositions: () => void;
  onScatterPositions: () => void;
  onTidyPositions?: (order: 'newest' | 'oldest') => void;
  onReorder?: (id: string, direction: 'up' | 'down' | 'front' | 'back') => void;
  isUnlocked?: boolean;
  wallpaperId?: string;
  onUpdateWallpaper?: (wallpaperId: string) => void;
  onOpenPhotobooth?: (memoryId: string) => void;
  coupleName?: string;
  startDate?: string;
  initialFocusMemoryId?: string | null;
  onClearInitialFocus?: () => void;
  is2027Active?: boolean;
  is80sTheme?: boolean;
  isHolidayMode?: boolean;
}

export type ViewMode = 'canvas' | 'compact' | 'grid';

export const ScrapbookBoard: React.FC<ScrapbookBoardProps> = ({
  memories,
  onDelete,
  onEdit,
  onToggleFavorite,
  onOpenScratch,
  onOpenAddModal,
  onUpdatePosition,
  onResetPositions,
  onScatterPositions,
  onTidyPositions,
  onReorder,
  isUnlocked = false,
  wallpaperId,
  onUpdateWallpaper,
  onOpenPhotobooth,
  coupleName = 'Partner 1 & Partner 2',
  startDate,
  initialFocusMemoryId,
  onClearInitialFocus,
  is2027Active = false,
  is80sTheme = false,
  isHolidayMode = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMood, setSelectedMood] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>(() => (is2027Active ? '2027' : 'all'));
  const [showTidyMenu, setShowTidyMenu] = useState<boolean>(false);

  useEffect(() => {
    setSelectedYear(is2027Active ? '2027' : 'all');
  }, [is2027Active]);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('canvas');

  // Rearrange / Lock mode: When locked (default), page scrolls effortlessly with zero drag hijacking!
  const [isRearrangeMode, setIsRearrangeMode] = useState(false);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  // Pop-up Focus modal state: click any card to pop it up in high-res focus!
  const [focusedMemoryId, setFocusedMemoryId] = useState<string | null>(null);
  const [shareMemory, setShareMemory] = useState<Memory | null>(null);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  // Open specific memory when navigated from Love Map
  useEffect(() => {
    if (initialFocusMemoryId) {
      setFocusedMemoryId(initialFocusMemoryId);
      onClearInitialFocus?.();
    }
  }, [initialFocusMemoryId, onClearInitialFocus]);

  // "On This Day" memory & Next Anniversary / Monthly Milestone calculation
  const { onThisDayMemory, anniversaryText } = useMemo(() => {
    const now = new Date();
    const todayMonth = now.getMonth() + 1;
    const todayDay = now.getDate();
    const todayYear = now.getFullYear();

    const matched = memories.find((m) => {
      const parts = (m.date || '').split('-').map(Number);
      if (parts.length !== 3) return false;
      const [y, mo, d] = parts;
      return mo === todayMonth && d === todayDay && y < todayYear;
    });

    let annivStr: string | null = null;
    if (startDate) {
      const sp = startDate.split('-').map(Number);
      if (sp.length === 3) {
        const [sy, sm, sd] = sp;
        const todayMidnight = new Date(todayYear, todayMonth - 1, todayDay);
        let nextAnniv = new Date(todayYear, sm - 1, sd);
        if (nextAnniv < todayMidnight) {
          nextAnniv = new Date(todayYear + 1, sm - 1, sd);
        }
        const daysToAnniv = Math.round((nextAnniv.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
        const nextYears = nextAnniv.getFullYear() - sy;

        if (daysToAnniv === 0 && nextYears > 0) {
          annivStr = `🎉 Happy ${nextYears}-Year Anniversary, ${coupleName}!`;
        } else if (daysToAnniv <= 45 && nextYears > 0) {
          annivStr = `💖 ${daysToAnniv} day${daysToAnniv === 1 ? '' : 's'} until our ${nextYears}-Year Anniversary!`;
        } else {
          // Next monthly milestone
          let nextMonthDate = new Date(todayYear, todayMonth - 1, sd);
          if (nextMonthDate < todayMidnight) {
            nextMonthDate = new Date(todayYear, todayMonth, sd);
          }
          const daysToMonth = Math.round((nextMonthDate.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));
          const totalMonths =
            (nextMonthDate.getFullYear() - sy) * 12 + (nextMonthDate.getMonth() - (sm - 1));
          if (daysToMonth === 0 && totalMonths > 0) {
            annivStr = `✨ Happy ${totalMonths}-Month Anniversary!`;
          } else if (totalMonths > 0) {
            annivStr = `💕 ${daysToMonth} day${daysToMonth === 1 ? '' : 's'} until Month ${totalMonths} together`;
          }
        }
      }
    }

    return { onThisDayMemory: matched || null, anniversaryText: annivStr };
  }, [memories, startDate, coupleName]);

  // Cozy fairy lights toggle
  const [showFairyLights, setShowFairyLights] = useState(true);

  // Corkboard wallpaper / canvas pattern customization (persisted cross-device)
  const [selectedWallpaperId, setSelectedWallpaperId] = useState<string>(() => {
    if (wallpaperId) return wallpaperId;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('pom_corkboard_wallpaper') || 'cork';
    }
    return 'cork';
  });

  useEffect(() => {
    if (wallpaperId && wallpaperId !== selectedWallpaperId) {
      setSelectedWallpaperId(wallpaperId);
    }
  }, [wallpaperId]);

  const [showWallpaperPicker, setShowWallpaperPicker] = useState<boolean>(false);

  const activeWallpaper = useMemo(() => {
    return (
      CORKBOARD_WALLPAPERS.find((w) => w.id === selectedWallpaperId) ||
      CORKBOARD_WALLPAPERS[0]
    );
  }, [selectedWallpaperId]);

  // Responsive device check
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth < 640 : false;
  });

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Safe zoom level: DEFAULT TO 45% ON MOBILE ONLY, 100% on desktop!
  const [zoomLevel, setZoomLevel] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      return 0.45; // Default to 45% on mobile
    }
    return 1.0;
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 640) {
      setZoomLevel(0.45);
    }
  }, []);

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(1.20, Math.round((prev + 0.15) * 100) / 100));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(0.45, Math.round((prev - 0.15) * 100) / 100));
  };

  const handleFit45 = () => {
    setZoomLevel(0.45);
  };

  const handleFit75 = () => {
    setZoomLevel(0.75);
  };

  const handleResetZoom = () => {
    setZoomLevel(1.0);
  };


  // Aesthetic default staggered collage positions for unpositioned cards (expanded across the full corkboard):
  const getDefaultPosition = (index: number) => {
    const { desktopPosition, mobilePosition } = getCanonicalSlotPositions(index);
    return isMobile ? mobilePosition : desktopPosition;
  };

  const moods: { label: string; value: string; emoji: string }[] = [
    { label: 'All Moments', value: 'all', emoji: '✨' },
    { label: 'Romantic', value: 'romantic', emoji: '🌹' },
    { label: 'Cozy', value: 'cozy', emoji: '☕' },
    { label: 'Adventure', value: 'adventure', emoji: '🌲' },
    { label: 'Laughs', value: 'laughing', emoji: '😂' },
    { label: 'First Times', value: 'first-time', emoji: '💫' },
    { label: 'Stargazing', value: 'stargazing', emoji: '🌌' },
  ];

  // Computed list of years for the yearly calendar board switcher (2027+)
  const availableYears = useMemo(() => {
    const counts = new Map<string, number>();
    if (is2027Active) {
      counts.set('2027', 0);
    }
    memories.forEach((m) => {
      const y = (m.date || '').split('-')[0];
      if (/^\d{4}$/.test(y)) {
        counts.set(y, (counts.get(y) || 0) + 1);
      }
    });
    return Array.from(counts.entries())
      .map(([year, count]) => ({ year, count }))
      .sort((a, b) => Number(b.year) - Number(a.year));
  }, [memories, is2027Active]);

  // Computed list of months that have memories (sorted newest first)
  const availableMonths = useMemo(() => {
    const monthMap = new Map<string, { key: string; label: string; count: number; timestamp: number }>();
    memories.forEach((m) => {
      if (!m.date) return;
      if (selectedYear !== 'all' && !m.date.startsWith(`${selectedYear}-`)) return;
      const d = new Date(m.date);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      const existing = monthMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        monthMap.set(key, { key, label, count: 1, timestamp: new Date(d.getFullYear(), d.getMonth(), 1).getTime() });
      }
    });
    return Array.from(monthMap.values()).sort((a, b) => b.timestamp - a.timestamp);
  }, [memories, selectedYear]);

  const filteredMemories = useMemo(() => {
    return memories.filter((mem) => {
      if (selectedYear !== 'all' && !mem.date.startsWith(`${selectedYear}-`)) return false;
      if (favoritesOnly && !mem.favorite) return false;
      if (selectedMood !== 'all' && mem.mood !== selectedMood) return false;
      if (selectedMonth !== 'all' && !mem.date.startsWith(selectedMonth)) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const matchesTitle = mem.title.toLowerCase().includes(q);
        const matchesLocation = mem.location.name.toLowerCase().includes(q) || mem.location.city.toLowerCase().includes(q);
        const matchesNote = mem.note.toLowerCase().includes(q);
        const matchesTag = mem.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesLocation && !matchesNote && !matchesTag) {
          return false;
        }
      }

      return true;
    });
  }, [memories, searchQuery, selectedMood, selectedMonth, selectedYear, favoritesOnly]);

  const isFiltered = useMemo(() => {
    return selectedMonth !== 'all' || selectedMood !== 'all' || searchQuery.trim() !== '' || favoritesOnly;
  }, [selectedMonth, selectedMood, searchQuery, favoritesOnly]);

  const corkboardFrameRef = useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = useState<number>(0);

  useEffect(() => {
    if (!corkboardFrameRef.current) return;
    const updateWidth = () => {
      if (corkboardFrameRef.current) {
        setFrameWidth(corkboardFrameRef.current.clientWidth);
      }
    };
    updateWidth();

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setFrameWidth(Math.floor(entry.contentRect.width));
        }
      }
    });
    observer.observe(corkboardFrameRef.current);
    window.addEventListener('resize', updateWidth);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, []);

  // Dynamic corkboard dimensions that fit the exact amount of cards on the board
  const { canvasWidth, canvasHeight } = useMemo(() => {
    const cardW = isMobile ? 280 : 320;
    const cardH = isMobile ? 490 : 530;

    if (filteredMemories.length === 0) {
      return {
        canvasWidth: isMobile ? 700 : 1120,
        canvasHeight: 380,
      };
    }

    let maxRight = 0;
    let maxBottom = 0;

    filteredMemories.forEach((m, idx) => {
      const def = getDefaultPosition(idx);
      const pos = isFiltered ? def : getEffectiveCardPosition(m, isMobile, def, idx);
      const right = pos.x + cardW;
      const bottom = pos.y + cardH;
      if (right > maxRight) maxRight = right;
      if (bottom > maxBottom) maxBottom = bottom;
    });

    // In Move Mode: provide extra open space so user can comfortably drag cards around!
    const extraSpaceY = isRearrangeMode ? 350 : 0;
    const extraSpaceX = isRearrangeMode ? (isMobile ? 120 : 180) : 0;

    const baseWidth = isMobile
      ? Math.max(700, maxRight + 20)
      : Math.max(1100, maxRight + 24);

    return {
      canvasWidth: baseWidth + extraSpaceX,
      canvasHeight: Math.max(isMobile ? 520 : 560, maxBottom + 64 + extraSpaceY),
    };
  }, [filteredMemories, isMobile, isRearrangeMode, isFiltered]);

  // When not moving things around: auto-fit the corkboard to fit container width with 0 horizontal scroll!
  // When in Move mode: user can zoom and scroll freely
  const effectiveZoom = useMemo(() => {
    if (isRearrangeMode) {
      return zoomLevel;
    }
    if (frameWidth > 0 && canvasWidth > 0) {
      const fitRatio = frameWidth / canvasWidth;
      // Auto-fit to screen width so it NEVER forces horizontal scroll when browsing
      if (fitRatio < 1.0) {
        return Math.round(fitRatio * 1000) / 1000;
      }
    }
    return zoomLevel;
  }, [isRearrangeMode, zoomLevel, frameWidth, canvasWidth]);

  // Exact card bounding boxes on the corkboard for auto-detecting open spaces
  const cardBoxes = useMemo(() => {
    const cardW = isMobile ? 280 : 320;
    const cardH = isMobile ? 490 : 530;
    return filteredMemories.map((mem, idx) => {
      const def = getDefaultPosition(idx);
      const pos = isFiltered ? def : getEffectiveCardPosition(mem, isMobile, def, idx);
      return {
        id: mem.id,
        x: pos.x,
        y: pos.y,
        width: cardW,
        height: cardH,
      };
    });
  }, [filteredMemories, isMobile, isFiltered]);

  // Active focused memory for the pop-up modal
  const focusedMemory = useMemo(() => {
    if (!focusedMemoryId) return null;
    return memories.find((m) => m.id === focusedMemoryId) || null;
  }, [focusedMemoryId, memories]);

  const focusedIndex = useMemo(() => {
    if (!focusedMemoryId) return -1;
    return filteredMemories.findIndex((m) => m.id === focusedMemoryId);
  }, [focusedMemoryId, filteredMemories]);

  const handlePrevFocused = () => {
    if (focusedIndex > 0) {
      setFocusedMemoryId(filteredMemories[focusedIndex - 1].id);
    }
  };

  const handleNextFocused = () => {
    if (focusedIndex >= 0 && focusedIndex < filteredMemories.length - 1) {
      setFocusedMemoryId(filteredMemories[focusedIndex + 1].id);
    }
  };

  return (
    <div className="w-full relative">
      {/* Controls Bar: Search, Filters, View toggle, Lock & Zoom */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3 pb-2 relative z-30">
        <div className="bg-white/95 backdrop-blur-md p-3 sm:p-3.5 rounded-2xl border border-stone-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3 relative z-30">
          
          {/* Top row on mobile: Search bar + Month Filter + Favorites */}
          <div className="flex items-center gap-1.5 sm:gap-2 w-full md:w-auto flex-wrap sm:flex-nowrap">
            <div className="relative flex-1 min-w-[140px] md:w-56 lg:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dates, places..."
                className="w-full pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm bg-stone-50 border border-stone-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 focus:bg-white transition-all text-stone-900 placeholder:text-stone-400 font-medium"
              />
            </div>

            {/* Month Filter Dropdown */}
            {availableMonths.length > 0 && (
              <div className="relative shrink-0">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className={`pl-7 pr-6 sm:pr-7 py-1.5 sm:py-2 text-xs font-bold border rounded-xl focus:outline-hidden focus:ring-2 focus:ring-rose-400 cursor-pointer transition-all ${
                    selectedMonth !== 'all'
                      ? 'bg-rose-50 border-rose-300 text-rose-700 ring-1 ring-rose-200 shadow-2xs'
                      : 'bg-stone-50 hover:bg-stone-100 border-stone-200 text-stone-700'
                  }`}
                  title="Filter memories by Month"
                >
                  <option value="all">📅 All Dates ({memories.length})</option>
                  {availableMonths.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label} ({m.count})
                    </option>
                  ))}
                </select>
                <Calendar className={`w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none ${
                  selectedMonth !== 'all' ? 'text-rose-600' : 'text-stone-400'
                }`} />
              </div>
            )}

            <button
              onClick={() => setFavoritesOnly(!favoritesOnly)}
              className={`p-1.5 sm:p-2 rounded-xl border text-xs font-bold transition-colors flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 shrink-0 ${
                favoritesOnly
                  ? 'bg-rose-50 border-rose-300 text-rose-600'
                  : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
              }`}
              title="Filter by Favorites"
            >
              <Heart className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-rose-500 text-rose-500' : 'text-stone-400'}`} />
              <span className="hidden sm:inline">Favorites</span>
            </button>
          </div>

          {/* Mood Filter Pills - Clean touch scroll without scrollbars */}
          <div className="flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap w-full md:w-auto py-0.5 no-scrollbar">
            {moods.map((m) => (
              <button
                key={m.value}
                onClick={() => setSelectedMood(m.value)}
                className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 shrink-0 ${
                  selectedMood === m.value
                    ? 'bg-rose-500 text-white shadow-xs'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200/80 hover:text-stone-900'
                }`}
              >
                <span>{m.emoji}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {/* Right Action buttons: View Modes, Lock & Zoom */}
          <div className="flex items-center gap-1.5 sm:gap-2 justify-between sm:justify-end border-t md:border-t-0 pt-2 md:pt-0 border-stone-100 flex-wrap">
            {/* View Mode Switcher Pills */}
            <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200 text-xs font-bold">
              <button
                onClick={() => setViewMode('canvas')}
                className={`px-2 sm:px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
                  viewMode === 'canvas'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
                title="Free Drag Corkboard"
              >
                <span>📌</span>
                <span className="hidden sm:inline">Scrapbook</span>
              </button>
              
              <button
                onClick={() => setViewMode('compact')}
                className={`px-2 sm:px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
                  viewMode === 'compact'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
                title="Mobile 2-Column Gallery (Easy Browsing)"
              >
                <Columns className="w-3.5 h-3.5 text-stone-600" />
                <span>2-Col</span>
              </button>

              <button
                onClick={() => setViewMode('grid')}
                className={`px-2 sm:px-2.5 py-1 rounded-lg transition-all flex items-center gap-1 ${
                  viewMode === 'grid'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
                title="Classic Large Grid"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-stone-600" />
                <span className="hidden sm:inline">Grid</span>
              </button>
            </div>

            {/* Rearrange Mode Toggle (Only in Canvas view for unlocked editors) */}
            {viewMode === 'canvas' && isUnlocked && (
              <button
                onClick={() => setIsRearrangeMode(!isRearrangeMode)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs ${
                  isRearrangeMode
                    ? 'bg-rose-500 text-white border-rose-600 animate-pulse'
                    : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                }`}
                title={isRearrangeMode ? "Lock positions so page scrolls smoothly" : "Unlock to rearrange photos"}
              >
                {isRearrangeMode ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Done</span>
                  </>
                ) : (
                  <>
                    <Move className="w-3.5 h-3.5 text-stone-500" />
                    <span>Move</span>
                  </>
                )}
              </button>
            )}

            {/* Canvas Zoom Controls (Desktop / Tablet - mobile uses thumb pill at bottom) */}
            {viewMode === 'canvas' && (
              <div className="hidden sm:flex items-center bg-stone-50 border border-stone-200 rounded-xl p-0.5">
                <button
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 0.45}
                  className="p-1 sm:p-1.5 text-stone-600 hover:text-stone-900 hover:bg-white rounded-lg transition-colors disabled:opacity-30"
                  title="Zoom Out (Down to 45%)"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>

                {/* Direct 45% / 75% / 100% quick pill */}
                <button
                  onClick={() => {
                    if (zoomLevel > 0.8) handleFit75();
                    else if (zoomLevel > 0.5) handleFit45();
                    else handleResetZoom();
                  }}
                  className="px-1.5 sm:px-2 py-0.5 text-[11px] sm:text-xs font-mono font-bold text-stone-700 hover:text-rose-600 transition-colors"
                  title="Click to cycle: 75% -> 45% -> 100%"
                >
                  {Math.round(zoomLevel * 100)}%
                </button>

                <button
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 1.20}
                  className="p-1 sm:p-1.5 text-stone-600 hover:text-stone-900 hover:bg-white rounded-lg transition-colors disabled:opacity-30"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>

                {/* 45% Quick Button */}
                <button
                  onClick={handleFit45}
                  className={`hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-bold rounded-md transition-colors ${
                    zoomLevel === 0.45 
                      ? 'bg-rose-500 text-white shadow-2xs' 
                      : 'text-stone-500 hover:text-stone-900 hover:bg-stone-200/60'
                  }`}
                  title="Zoom to 45% (Birds-Eye View)"
                >
                  45%
                </button>
              </div>
            )}

            {/* Fairy Lights Toggle Button */}
            {viewMode === 'canvas' && (
              <button
                onClick={() => setShowFairyLights(!showFairyLights)}
                className={`p-1.5 sm:p-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 shadow-2xs active:scale-95 cursor-pointer ${
                  showFairyLights
                    ? 'bg-amber-50/90 hover:bg-amber-100/90 text-amber-900 border-amber-300'
                    : 'bg-white hover:bg-stone-50 text-stone-500 border-stone-200'
                }`}
                title={showFairyLights ? "Turn off cozy fairy lights" : "Turn on cozy fairy lights"}
              >
                <span className={showFairyLights ? 'animate-pulse' : 'grayscale opacity-60'}>💡</span>
                <span className="hidden sm:inline">Lights</span>
              </button>
            )}

            {/* Wallpaper & Canvas Pattern Picker Button */}
            {viewMode === 'canvas' && (
              <div className="relative">
                <button
                  onClick={() => setShowWallpaperPicker(!showWallpaperPicker)}
                  className={`p-1.5 sm:p-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1 sm:gap-1.5 shadow-2xs active:scale-95 cursor-pointer ${
                    showWallpaperPicker
                      ? 'bg-rose-50 text-rose-700 border-rose-300 ring-2 ring-rose-200/50'
                      : 'bg-white hover:bg-stone-50 text-stone-700 border-stone-200'
                  }`}
                  title="Choose Corkboard Wallpaper & Pattern"
                >
                  <span>{activeWallpaper.emoji}</span>
                  <span className="hidden sm:inline">Wallpaper</span>
                </button>

                {/* Wallpaper Dropdown Popover */}
                {showWallpaperPicker && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setShowWallpaperPicker(false)} 
                    />
                    <div className="absolute right-0 top-full mt-2 w-80 sm:w-[460px] bg-white/98 backdrop-blur-lg rounded-2xl p-3.5 shadow-2xl border border-stone-200 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-stone-100">
                        <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                          <span>🎨</span>
                          <span>Corkboard Wallpaper ({CORKBOARD_WALLPAPERS.length} subtle patterns)</span>
                        </span>
                        <button
                          onClick={() => setShowWallpaperPicker(false)}
                          className="text-xs font-bold text-stone-400 hover:text-stone-700 px-2 py-0.5 rounded-md hover:bg-stone-100 cursor-pointer transition-colors"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {CORKBOARD_WALLPAPERS.map((wp) => (
                          <button
                            key={wp.id}
                            onClick={() => {
                              setSelectedWallpaperId(wp.id);
                              if (typeof window !== 'undefined') {
                                localStorage.setItem('pom_corkboard_wallpaper', wp.id);
                              }
                              onUpdateWallpaper?.(wp.id);
                              setShowWallpaperPicker(false);
                            }}
                            className={`p-2 rounded-xl border text-left flex flex-col sm:items-center sm:text-center gap-1.5 transition-all cursor-pointer ${
                              selectedWallpaperId === wp.id
                                ? 'border-rose-400 ring-2 ring-rose-300/50 bg-rose-50/70 shadow-xs'
                                : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50/80 bg-white'
                            }`}
                          >
                            {/* Swatch preview */}
                            <div
                              className="w-full sm:w-12 h-6 sm:h-8 rounded-lg border border-stone-300/80 shrink-0 shadow-2xs"
                              style={{
                                backgroundColor: wp.backgroundColor,
                                backgroundImage: wp.backgroundImage,
                                backgroundSize: wp.backgroundSize || '14px 14px',
                                backgroundPosition: wp.backgroundPosition || '0 0',
                              }}
                            />
                            <div className="w-full truncate">
                              <div className="text-[11px] font-bold text-stone-800 truncate flex items-center justify-start sm:justify-center gap-1">
                                <span>{wp.emoji}</span>
                                <span>{wp.name}</span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Auto Scatter Positions Button (Unlocked only) */}
            {viewMode === 'canvas' && isUnlocked && (
              <button
                onClick={onScatterPositions}
                className="p-1.5 sm:p-2 rounded-xl border border-rose-200 bg-rose-50/80 hover:bg-rose-100 text-rose-700 transition-colors flex items-center gap-1 px-2 sm:px-2.5 text-xs font-bold shadow-2xs active:scale-95 cursor-pointer"
                title="Randomly toss and scatter polaroids on the corkboard"
              >
                <Sparkles className="w-3.5 h-3.5 text-rose-500" />
                <span>Scatter</span>
              </button>
            )}

            {/* Smart Tidy by Date Button & Dropdown Menu (Unlocked only) */}
            {viewMode === 'canvas' && isUnlocked && (
              <div className="relative">
                <div className="inline-flex rounded-xl shadow-2xs border border-stone-200 bg-white overflow-hidden">
                  <button
                    onClick={() => {
                      if (onTidyPositions) {
                        onTidyPositions('newest');
                      } else {
                        onResetPositions();
                      }
                    }}
                    className="p-1.5 sm:p-2 hover:bg-stone-50 text-stone-700 transition-colors flex items-center gap-1 px-2 sm:px-2.5 text-xs font-bold active:scale-95 cursor-pointer"
                    title="Tidy all photos: Newest dates on top (Zero Overlaps)"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-stone-500" />
                    <span>Tidy</span>
                  </button>
                  <button
                    onClick={() => setShowTidyMenu(!showTidyMenu)}
                    className="p-1.5 sm:p-2 border-l border-stone-200 hover:bg-stone-50 text-stone-500 hover:text-stone-800 transition-colors px-1.5 text-xs font-bold active:scale-95 cursor-pointer flex items-center"
                    title="Choose Tidy order"
                  >
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>

                {/* Tidy Menu Popover */}
                {showTidyMenu && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowTidyMenu(false)} />
                    <div className="absolute right-0 top-full mt-1.5 w-64 bg-white/98 backdrop-blur-lg rounded-2xl p-2 shadow-2xl border border-stone-200 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-2 py-1 text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                        Auto-Tidy (Zero Overlaps)
                      </div>

                      <button
                        onClick={() => {
                          onTidyPositions ? onTidyPositions('newest') : onResetPositions();
                          setShowTidyMenu(false);
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-rose-50 text-stone-800 transition-colors flex items-center gap-2.5 cursor-pointer group"
                      >
                        <div className="w-7 h-7 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0 text-sm">
                          📅
                        </div>
                        <div>
                          <div className="text-xs font-bold text-stone-900 group-hover:text-rose-700">Newest on Top</div>
                          <div className="text-[10px] text-stone-500 leading-tight">Latest memories first, staggered neatly</div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          onTidyPositions ? onTidyPositions('oldest') : onResetPositions();
                          setShowTidyMenu(false);
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-rose-50 text-stone-800 transition-colors flex items-center gap-2.5 cursor-pointer group mt-0.5"
                      >
                        <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 text-sm">
                          ⏳
                        </div>
                        <div>
                          <div className="text-xs font-bold text-stone-900 group-hover:text-rose-700">Oldest on Top (Story Order)</div>
                          <div className="text-[10px] text-stone-500 leading-tight">Chronological journey from Day 1</div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          onScatterPositions();
                          setShowTidyMenu(false);
                        }}
                        className="w-full text-left p-2 rounded-xl hover:bg-rose-50 text-stone-800 transition-colors flex items-center gap-2.5 cursor-pointer group border-t border-stone-100 mt-1 pt-1.5"
                      >
                        <div className="w-7 h-7 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center shrink-0 text-sm">
                          ✨
                        </div>
                        <div>
                          <div className="text-xs font-bold text-stone-900 group-hover:text-rose-700">Casually Tossed</div>
                          <div className="text-[10px] text-stone-500 leading-tight">Scattered playfully across board</div>
                        </div>
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Whimsical Board Header Message & Memory Counter (Off the corkboard and right above it) */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2.5 pb-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <span className="font-handwriting text-base sm:text-2xl font-bold text-stone-700 flex items-center gap-2">
          <span>✨</span>
          <span>
            {viewMode === 'canvas' 
              ? isRearrangeMode 
                ? '✋ Move Mode: Drag any polaroid anywhere on the corkboard! Tap Done when finished.'
                : 'Corkboard Collage — tap cards to read notes, tap "Move" to rearrange'
              : viewMode === 'compact'
              ? 'Mobile 2-Column Gallery — scroll effortlessly, tap to flip'
              : 'Classic Album View'}
          </span>
        </span>
        
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {viewMode === 'canvas' && isRearrangeMode && (
            <span className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200">
              Zoom: {Math.round(zoomLevel * 100)}%
            </span>
          )}
          <span className="text-xs font-bold text-stone-600 bg-white px-2.5 py-0.5 rounded-full border border-stone-200 shadow-2xs">
            {filteredMemories.length} memories
          </span>
        </div>
      </div>

      {/* Yearly Calendar Board Switcher (Appears once 2027 hits or in Private 2027 Preview) */}
      {is2027Active && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-3">
          <div className="p-2 sm:p-2.5 rounded-2xl bg-[#160a38]/90 border border-cyan-400/35 shadow-lg flex items-center justify-between gap-2 flex-wrap backdrop-blur-md">
            <div className="flex items-center gap-2 pl-1.5">
              <span className="text-base">🗓️</span>
              <div>
                <span className="font-80s text-xs sm:text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 via-pink-300 to-cyan-300">
                  Yearly Scrapbook Editions
                </span>
                <p className="text-[10px] text-slate-300 hidden sm:block">
                  Fresh board every new year — switch anytime to revisit past chapters
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {availableYears.map(({ year, count }) => {
                const isSelected = selectedYear === year;
                const isYear2027 = Number(year) >= 2027;
                return (
                  <button
                    key={year}
                    type="button"
                    onClick={() => {
                      setSelectedYear(year);
                      setSelectedMonth('all');
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                      isSelected
                        ? isYear2027
                          ? 'bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white border-cyan-300/70 shadow-md shadow-fuchsia-500/30'
                          : 'bg-amber-100 text-amber-950 border-amber-300 shadow-xs'
                        : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
                    }`}
                  >
                    <span>{isYear2027 ? '📼' : '📌'}</span>
                    <span className={isYear2027 ? 'font-80s' : ''}>{year} Board</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-black/20 text-white' : 'bg-white/15 text-slate-200'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setSelectedYear('all');
                  setSelectedMonth('all');
                }}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                  selectedYear === 'all'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/15'
                }`}
              >
                All Years
              </button>
            </div>
          </div>
        </div>
      )}

      {/* "On This Day" or Next Anniversary Countdown Banner */}
      {!dismissedBanner && (onThisDayMemory || anniversaryText) && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-gradient-to-r from-rose-50 via-amber-50/80 to-pink-50 border border-rose-200/80 shadow-2xs flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              {onThisDayMemory && (
                <button
                  type="button"
                  onClick={() => setFocusedMemoryId(onThisDayMemory.id)}
                  className="inline-flex items-center gap-1.5 font-bold text-rose-800 hover:text-rose-950 bg-white/80 hover:bg-white px-2.5 py-1 rounded-full border border-rose-200 transition-colors cursor-pointer shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">
                    On This Day ({onThisDayMemory.date}): “{onThisDayMemory.title}” — Tap to view
                  </span>
                </button>
              )}
              {anniversaryText && (
                <span className="font-bold text-stone-700 px-1.5">
                  {anniversaryText}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDismissedBanner(true)}
              className="p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-white/60 transition-colors cursor-pointer shrink-0"
              title="Dismiss banner"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Rearrange hint banner if active (above corkboard) */}
      {isRearrangeMode && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-2">
          <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl flex items-center justify-between text-xs text-rose-800 font-bold shadow-xs flex-wrap gap-2">
            <span className="flex items-center gap-1.5">
              <Move className="w-4 h-4 text-rose-600 animate-bounce shrink-0" />
              <span>Move Mode: Drag any card to its new spot across the full corkboard.</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onTidyPositions ? onTidyPositions('newest') : onResetPositions()}
                className="px-2.5 py-1 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-lg transition-colors shrink-0 shadow-2xs flex items-center gap-1 font-bold active:scale-95 cursor-pointer"
                title="Tidy: Newest on Top"
              >
                <RotateCcw className="w-3 h-3 text-stone-500" />
                <span>📅 Tidy Newest</span>
              </button>
              <button
                onClick={() => onTidyPositions ? onTidyPositions('oldest') : onResetPositions()}
                className="px-2.5 py-1 bg-white hover:bg-stone-100 text-stone-700 border border-stone-300 rounded-lg transition-colors shrink-0 shadow-2xs flex items-center gap-1 font-bold active:scale-95 cursor-pointer"
                title="Tidy: Oldest on Top (Story Order)"
              >
                <span>⏳ Tidy Oldest</span>
              </button>
              <button
                onClick={onScatterPositions}
                className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-800 border border-rose-300 rounded-lg transition-colors shrink-0 shadow-2xs flex items-center gap-1 font-bold active:scale-95 cursor-pointer"
                title="Auto-scatter polaroids like they were casually tossed on the corkboard"
              >
                <Sparkles className="w-3 h-3 text-rose-600" />
                <span>Scatter</span>
              </button>
              <button
                onClick={() => setIsRearrangeMode(false)}
                className="px-3 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded-lg transition-colors shrink-0 shadow-2xs font-bold active:scale-95 cursor-pointer"
              >
                Done (Lock)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Filter Pill Cue Banner */}
      {isFiltered && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 mb-2 flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 bg-rose-50 border border-rose-200 px-3 py-1 rounded-full text-xs font-bold text-rose-800 shadow-2xs">
            <span>Filtering:</span>
            {selectedMonth !== 'all' && (
              <span className="bg-rose-200/80 text-rose-900 px-1.5 py-0.5 rounded-md flex items-center gap-1">
                <Calendar className="w-3 h-3 text-rose-600" />
                <span>{availableMonths.find(m => m.key === selectedMonth)?.label || selectedMonth}</span>
              </span>
            )}
            {selectedMood !== 'all' && (
              <span className="bg-rose-200/80 text-rose-900 px-1.5 py-0.5 rounded-md">
                {moods.find(m => m.value === selectedMood)?.emoji} {moods.find(m => m.value === selectedMood)?.label}
              </span>
            )}
            {favoritesOnly && (
              <span className="bg-rose-200/80 text-rose-900 px-1.5 py-0.5 rounded-md">
                ❤️ Favorites
              </span>
            )}
            {searchQuery.trim() !== '' && (
              <span className="bg-rose-200/80 text-rose-900 px-1.5 py-0.5 rounded-md">
                🔍 "{searchQuery}"
              </span>
            )}
            <span className="text-stone-500 font-normal">({filteredMemories.length} found)</span>
            <button
              onClick={() => {
                setSelectedMonth('all');
                setSelectedMood('all');
                setSearchQuery('');
                setFavoritesOnly(false);
              }}
              className="ml-1 text-[11px] font-bold text-rose-700 hover:text-rose-900 underline cursor-pointer flex items-center gap-0.5"
            >
              <span>Reset all</span>
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Main Corkboard / Canvas Container */}
      <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 pb-3 sm:pb-6">
        {filteredMemories.length === 0 ? (
          is2027Active && selectedYear === '2027' && !isFiltered ? (
            <div className="text-center py-16 sm:py-20 theme-80s-board border-2 rounded-3xl p-6 sm:p-10 text-white">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/50 text-fuchsia-200 text-xs font-80s font-bold mb-4">
                <span>📼✨ NEW CHAPTER • 80s EDITION</span>
              </div>
              <h3 className="font-80s text-2xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 via-white to-cyan-300 mb-2">
                Welcome to 2027!
              </h3>
              <p className="text-sm text-slate-200 max-w-md mx-auto leading-relaxed">
                A brand-new board for a brand-new year together. Pin your first 2027 date memory to kick off the retro chapter, or revisit your 2026 board anytime!
              </p>
              <div className="mt-6 flex items-center justify-center gap-3 flex-wrap">
                {isUnlocked && (
                  <button
                    type="button"
                    onClick={onOpenAddModal}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 text-white font-bold rounded-full text-sm shadow-lg shadow-fuchsia-500/30 ring-1 ring-cyan-300/60 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Pin First 2027 Memory</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedYear('2026')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 text-cyan-200 border border-cyan-400/40 font-bold rounded-full text-sm transition-all cursor-pointer"
                >
                  <span>📌 View 2026 Board</span>
                </button>
              </div>
            </div>
          ) : (
          <div className="text-center py-20 bg-white/80 border-2 border-dashed border-stone-300 rounded-3xl p-8 backdrop-blur-xs">
            <div className="w-16 h-16 bg-rose-100 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-3">
              <Heart className="w-8 h-8" />
            </div>
            <h3 className="font-serif text-2xl font-bold text-stone-900">No date memories found</h3>
            <p className="text-sm font-medium text-stone-500 mt-1 max-w-sm mx-auto">
              {searchQuery || selectedMood !== 'all' || favoritesOnly
                ? 'Try adjusting your search or filters to see more moments.'
                : 'Start documenting your journey together by adding your first date!'}
            </p>
            <button
              onClick={onOpenAddModal}
              className="mt-5 inline-flex items-center gap-2 px-6 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-bold rounded-full text-sm shadow-md shadow-rose-200 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Add A New Memory</span>
            </button>
          </div>
          )
        ) : (
          <div 
            ref={corkboardFrameRef}
            className={`relative w-full rounded-2xl sm:rounded-3xl p-1 sm:p-2 border-2 shadow-inner overflow-hidden transition-colors duration-300 ${
              is80sTheme && selectedYear !== '2026' ? 'theme-80s-board' : ''
            }`}
            style={
              is80sTheme && selectedYear !== '2026'
                ? { isolation: 'isolate' }
                : {
                    backgroundColor: activeWallpaper.backgroundColor,
                    borderColor: activeWallpaper.borderColor,
                    isolation: 'isolate',
                    backgroundImage: activeWallpaper.backgroundImage,
                    backgroundSize: activeWallpaper.backgroundSize,
                    backgroundPosition: activeWallpaper.backgroundPosition,
                  }
            }
          >
            {/* ================= 1. CANVAS / FREE BOARD (WITH ZOOM & OVERLAPPING) ================= */}
            {viewMode === 'canvas' && (
              <div className={`w-full no-scrollbar ${
                isRearrangeMode 
                  ? 'overflow-auto touch-pan-x touch-pan-y' 
                  : 'overflow-hidden touch-pan-y'
              }`}>
                <div 
                  className="mx-auto transition-all duration-200"
                  style={{
                    width: `${canvasWidth * effectiveZoom}px`,
                    height: `${canvasHeight * effectiveZoom}px`,
                  }}
                >
                  <div 
                    className="relative origin-top-left transition-transform duration-200"
                    style={{
                      width: `${canvasWidth}px`,
                      height: `${canvasHeight}px`,
                      transform: `scale(${effectiveZoom})`,
                      transformOrigin: 'top left',
                    }}
                  >
                    {/* Cozy Fairy Lights & Romantic Corkboard Ephemera (Auto-gravitating to open spaces) */}
                    <CorkboardDecorations
                      canvasWidth={canvasWidth}
                      canvasHeight={canvasHeight}
                      isMobile={isMobile}
                      cards={cardBoxes}
                      showFairyLights={showFairyLights}
                      isHolidayMode={isHolidayMode}
                    />

                    {filteredMemories.map((mem, idx) => (
                      <PolaroidCard
                        key={mem.id}
                        memory={mem}
                        index={idx}
                        isMobile={isMobile}
                        isUnlocked={isUnlocked}
                        onDelete={onDelete}
                        onEdit={onEdit}
                        onToggleFavorite={onToggleFavorite}
                        onOpenScratch={onOpenScratch}
                        onUpdatePosition={onUpdatePosition}
                        onReorder={onReorder}
                        isDraggable={isUnlocked && isRearrangeMode && !isFiltered}
                        isCompact={false}
                        isAbsolute={true}
                        defaultPosition={getDefaultPosition(idx)}
                        overridePosition={isFiltered ? getDefaultPosition(idx) : undefined}
                        zIndex={focusedId === mem.id ? 50 : 10 + idx}
                        onBringToFront={() => setFocusedId(mem.id)}
                        zoomLevel={effectiveZoom}
                        canvasWidth={canvasWidth}
                        onFocus={(m) => setFocusedMemoryId(m.id)}
                        onOpenPhotobooth={onOpenPhotobooth}
                        onShare={(m) => setShareMemory(m)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ================= 2. 2-COLUMN COMPACT GRID (MOBILE & DESKTOP) ================= */}
            {viewMode === 'compact' && (
              <div className="max-w-4xl mx-auto grid grid-cols-2 gap-3 sm:gap-6 justify-items-center pt-2 pb-16">
                {filteredMemories.map((mem) => (
                  <div key={mem.id} className="w-full flex justify-center">
                    <PolaroidCard
                      memory={mem}
                      isUnlocked={isUnlocked}
                      onDelete={onDelete}
                      onEdit={onEdit}
                      onToggleFavorite={onToggleFavorite}
                      onOpenScratch={onOpenScratch}
                      onUpdatePosition={onUpdatePosition}
                      onReorder={onReorder}
                      isDraggable={false}
                      isCompact={true}
                      isAbsolute={false}
                      onFocus={(m) => setFocusedMemoryId(m.id)}
                      onOpenPhotobooth={onOpenPhotobooth}
                      onShare={(m) => setShareMemory(m)}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* ================= 3. CLASSIC FULL-SIZE GRID ================= */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8 justify-items-center pt-2 pb-16">
                {filteredMemories.map((mem) => (
                  <div key={mem.id} className="w-full flex justify-center">
                    <PolaroidCard
                      memory={mem}
                      isUnlocked={isUnlocked}
                      onDelete={onDelete}
                      onEdit={onEdit}
                      onToggleFavorite={onToggleFavorite}
                      onOpenScratch={onOpenScratch}
                      onUpdatePosition={onUpdatePosition}
                      onReorder={onReorder}
                      isDraggable={false}
                      isCompact={false}
                      isAbsolute={false}
                      onFocus={(m) => setFocusedMemoryId(m.id)}
                      onOpenPhotobooth={onOpenPhotobooth}
                      onShare={(m) => setShareMemory(m)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pop-up Focus Modal: Enlarges memory in high definition with flip, notes & photo gallery */}
      <MemoryFocusModal
        memory={focusedMemory}
        isOpen={!!focusedMemory}
        isUnlocked={isUnlocked}
        onClose={() => setFocusedMemoryId(null)}
        onToggleFavorite={onToggleFavorite}
        onEdit={onEdit}
        onDelete={onDelete}
        onOpenScratch={onOpenScratch}
        onPrev={handlePrevFocused}
        onNext={handleNextFocused}
        hasPrev={focusedIndex > 0}
        hasNext={focusedIndex >= 0 && focusedIndex < filteredMemories.length - 1}
        onOpenPhotobooth={onOpenPhotobooth}
        onShare={(m) => setShareMemory(m)}
      />

      {/* Private Social Share / Image Export Modal */}
      <ShareMemoryModal
        memory={shareMemory}
        isOpen={!!shareMemory}
        onClose={() => setShareMemory(null)}
        coupleName={coupleName}
        isHolidayMode={isHolidayMode}
      />

      {/* Floating Quick Controls on Mobile Screens (for Free Canvas) */}
      {viewMode === 'canvas' && (
        <div className="fixed bottom-5 right-4 z-40 sm:hidden bg-stone-900/95 backdrop-blur-md text-white px-3 py-1.5 rounded-full shadow-xl border border-white/20 flex items-center gap-2">
          {/* Quick Zoom Out (Down to 45%) */}
          <button
            onClick={handleZoomOut}
            disabled={zoomLevel <= 0.45}
            className="p-1 rounded-full hover:bg-white/20 active:scale-90 transition-all disabled:opacity-30"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4 text-rose-300" />
          </button>

          {/* Quick 45% / 75% / 100% toggle */}
          <button
            onClick={() => {
              if (zoomLevel > 0.8) handleFit75();
              else if (zoomLevel > 0.5) handleFit45();
              else handleResetZoom();
            }}
            className="text-xs font-mono font-bold px-2 py-0.5 bg-white/10 rounded-full"
            title="Tap to cycle: 75% -> 45% -> 100%"
          >
            {Math.round(zoomLevel * 100)}%
          </button>

          {/* Quick Zoom In */}
          <button
            onClick={handleZoomIn}
            disabled={zoomLevel >= 1.20}
            className="p-1 rounded-full hover:bg-white/20 active:scale-90 transition-all disabled:opacity-30"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4 text-rose-300" />
          </button>

          {/* Quick Move / Lock Toggle on Mobile (Unlocked only) */}
          {isUnlocked && (
            <button
              onClick={() => setIsRearrangeMode(!isRearrangeMode)}
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border-l border-white/20 flex items-center gap-1 ${
                isRearrangeMode 
                  ? 'bg-rose-500 text-white animate-pulse' 
                  : 'text-rose-300 hover:text-white'
              }`}
              title={isRearrangeMode ? "Lock layout" : "Move photos"}
            >
              {isRearrangeMode ? <Lock className="w-3 h-3" /> : <Move className="w-3 h-3" />}
              <span>{isRearrangeMode ? 'Done' : 'Move'}</span>
            </button>
          )}

          {/* Quick Tidy Button on Mobile (Unlocked only) */}
          {isUnlocked && (
            <button
              onClick={() => onTidyPositions ? onTidyPositions('newest') : onResetPositions()}
              className="text-[10px] font-bold px-2 py-0.5 rounded-full border-l border-white/20 flex items-center gap-1 text-rose-300 hover:text-white active:scale-90 transition-all cursor-pointer"
              title="Tidy all photos chronologically"
            >
              <RotateCcw className="w-3 h-3 text-rose-400" />
              <span>Tidy</span>
            </button>
          )}

          {/* Quick Scatter Button on Mobile (Unlocked only) */}
          {isUnlocked && (
            <button
              onClick={onScatterPositions}
              className="text-[10px] font-bold px-2 py-0.5 rounded-full border-l border-white/20 flex items-center gap-1 text-rose-300 hover:text-white active:scale-90 transition-all cursor-pointer"
              title="Auto Scatter polaroids like they were casually tossed on the corkboard"
            >
              <Sparkles className="w-3 h-3 text-rose-400" />
              <span>Scatter</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
