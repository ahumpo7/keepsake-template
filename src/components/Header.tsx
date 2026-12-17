import React, { useState, useEffect, useRef } from 'react';
import { 
  Heart, 
  MapPin, 
  Film, 
  Sparkles, 
  Plus, 
  Settings, 
  HelpCircle, 
  Dices,
  Clock, 
  Camera, 
  Cloud, 
  Lock, 
  Unlock, 
  Compass, 
  ChevronDown,
  Menu,
  X,
  Check,
  LayoutGrid
} from 'lucide-react';
import type { CoupleSettings, AppTab } from '../types';
import { getCouplePartners } from '../types';
import { parseLocalDate } from '../utils/dateUtils';
import { getHolidayCountdownText, type BoardTheme } from '../utils/yearTheme';

interface HeaderProps {
  settings: CoupleSettings;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  onOpenAddModal: () => void;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onOpenWrapped?: () => void;
  memoriesCount: number;
  isCloudConnected?: boolean;
  isUnlocked?: boolean;
  onOpenUnlockModal?: () => void;
  onLock?: () => void;
  activeTheme?: BoardTheme;
  isHolidayMode?: boolean;
}

interface NavItem {
  id: AppTab;
  label: string;
  emoji: string;
  category: 'Memories' | 'Activities';
  description: string;
  primary: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'scrapbook',
    label: 'Corkboard',
    emoji: '📌',
    category: 'Memories',
    description: 'Scrapbook canvas with pinned photos & notes',
    primary: true,
  },
  {
    id: 'map',
    label: 'Love Map',
    emoji: '🗺️',
    category: 'Memories',
    description: 'Interactive map trail of places we’ve visited',
    primary: true,
  },
  {
    id: 'bucketlist',
    label: 'Bucket List',
    emoji: '🌲',
    category: 'Activities',
    description: 'Travel goals & dream adventures together',
    primary: true,
  },
  {
    id: 'photobooth',
    label: 'Photo Booth',
    emoji: '📸',
    category: 'Memories',
    description: 'Vintage 4-photo film strips & keepsake prints',
    primary: false,
  },
  {
    id: 'roulette',
    label: 'Date Roulette',
    emoji: '🎲',
    category: 'Activities',
    description: 'Spin the wheel for spontaneous date ideas',
    primary: false,
  },
  {
    id: 'milestones',
    label: 'Milestones & Story',
    emoji: '📖',
    category: 'Memories',
    description: 'Our romantic timeline & milestones together',
    primary: false,
  },
];

export const Header: React.FC<HeaderProps> = ({
  settings,
  activeTab,
  setActiveTab,
  onOpenAddModal,
  onOpenSettings,
  onOpenGuide,
  onOpenWrapped,
  memoriesCount,
  isCloudConnected = false,
  isUnlocked = false,
  onOpenUnlockModal,
  onLock,
  activeTheme,
  isHolidayMode = false,
}) => {
  const is80sTheme = activeTheme?.id === 'synthwave80s';
  const isDarkTheme = activeTheme?.isDark ?? false;
  // Live days counter calculation
  const [daysCount, setDaysCount] = useState<number>(0);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const calculateDays = () => {
      const start = parseLocalDate(settings.startDate);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - start.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      setDaysCount(diffDays);
    };

    calculateDays();
    const interval = setInterval(calculateDays, 60000);
    return () => clearInterval(interval);
  }, [settings.startDate]);

  // Click outside to close desktop dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [partner1, partner2] = getCouplePartners(settings);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const updateHeaderHeight = () => {
      if (headerRef.current) {
        document.documentElement.style.setProperty(
          '--site-header-height',
          `${headerRef.current.offsetHeight}px`
        );
      }
    };
    updateHeaderHeight();
    window.addEventListener('resize', updateHeaderHeight);
    return () => window.removeEventListener('resize', updateHeaderHeight);
  }, []);

  const primaryItems = NAV_ITEMS.filter((item) => item.primary);
  const secondaryItems = NAV_ITEMS.filter((item) => !item.primary);
  const isSecondaryActive = secondaryItems.some((item) => item.id === activeTab);
  const activeSecondaryItem = secondaryItems.find((item) => item.id === activeTab);

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    setIsDropdownOpen(false);
    setIsMobileDrawerOpen(false);
  };

  return (
    <>
      <header ref={headerRef} className={`sticky top-0 z-40 backdrop-blur-md shadow-xs ${activeTheme?.headerClass ? activeTheme.headerClass : isHolidayMode ? 'bg-[#faf7f2]/95 border-b border-emerald-200/80' : 'bg-[#faf7f2]/95 border-b border-stone-200/80'}`}>
        {/* Festive Christmas Garland Lights Strip */}
        {isHolidayMode && !isDarkTheme && (
          <div className="w-full h-2 bg-gradient-to-r from-emerald-800 via-green-900 to-emerald-800 flex items-center justify-around px-2 overflow-hidden">
            {Array.from({ length: 24 }).map((_, i) => {
              const colors = ['bg-red-400', 'bg-amber-300', 'bg-emerald-300', 'bg-sky-300', 'bg-pink-300'];
              return (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${colors[i % colors.length]} shadow-xs ${i % 2 === 0 ? 'fairy-bulb' : 'fairy-bulb-alt'}`}
                />
              );
            })}
          </div>
        )}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          {/* Top Bar: Title, Live Status, Wrapped & Actions */}
          <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between py-2 sm:py-3 gap-2 border-b ${isDarkTheme ? 'border-white/15' : 'border-stone-100'}`}>
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 w-full sm:w-auto">
              <div className="relative group shrink-0">
                <div className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center text-white shadow-md transform group-hover:scale-105 transition-transform duration-300 ${
                  is80sTheme
                    ? 'bg-gradient-to-tr from-fuchsia-600 via-pink-500 to-cyan-400 shadow-fuchsia-500/40 ring-1 ring-cyan-300/60'
                    : 'bg-gradient-to-tr from-rose-400 via-pink-400 to-amber-300 shadow-rose-200'
                }`}>
                  <Camera className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 sm:h-3 sm:w-3">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${is80sTheme ? 'bg-cyan-400' : 'bg-rose-400'}`}></span>
                  <span className={`relative inline-flex rounded-full h-full w-full ${is80sTheme ? 'bg-cyan-400' : 'bg-rose-500'}`}></span>
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap sm:flex-nowrap">
                  <h1 className={`text-lg sm:text-2xl font-bold tracking-tight flex items-center gap-1 flex-wrap sm:flex-nowrap sm:truncate ${activeTheme?.titleClass ? activeTheme.titleClass : isDarkTheme ? 'text-white font-serif' : 'text-stone-900 font-serif'}`}>
                    <span>{partner1}</span>
                    <Heart className={`w-3.5 h-3.5 sm:w-5 sm:h-5 animate-pulse shrink-0 ${is80sTheme ? 'text-fuchsia-400 fill-fuchsia-400' : 'text-rose-500 fill-rose-500'}`} />
                    <span>{partner2}</span>
                  </h1>

                  {activeTheme && activeTheme.id !== 'classic' && (
                    <span className={`hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      is80sTheme
                        ? 'font-80s bg-cyan-500/20 text-cyan-300 border-cyan-400/50'
                        : isDarkTheme
                        ? 'bg-white/10 text-amber-200 border-white/25'
                        : 'bg-white/80 text-stone-700 border-stone-300/80'
                    }`}>
                      <span>{activeTheme.emoji}</span>
                      <span>{activeTheme.name}</span>
                    </span>
                  )}

                  {isHolidayMode && (
                    <span className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-2xs border ${
                      is80sTheme
                        ? 'bg-red-500/20 text-amber-200 border-red-400/50'
                        : 'bg-gradient-to-r from-red-50 to-emerald-50 text-emerald-800 border-emerald-300/80'
                    }`}>
                      <span>{getHolidayCountdownText() || '🎄 Holiday Season'}</span>
                    </span>
                  )}

                  {/* Live Cloud Status Pill */}
                  {isCloudConnected ? (
                    <span 
                      onClick={isUnlocked ? onOpenSettings : undefined}
                      className={`${isUnlocked ? 'cursor-pointer' : 'cursor-default'} bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full border border-emerald-300 inline-flex items-center gap-1 shadow-2xs shrink-0`}
                      title="Live multi-device cloud database connected"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span className="hidden sm:inline">Live Cloud</span>
                    </span>
                  ) : isUnlocked ? (
                    <button
                      onClick={onOpenSettings}
                      className="bg-amber-50 hover:bg-amber-100 text-amber-800 text-[9px] sm:text-[10px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full border border-amber-300 inline-flex items-center gap-1 shrink-0"
                      title="Click to connect free live cloud"
                    >
                      <Cloud className="w-3 h-3 text-amber-600" />
                      <span className="hidden sm:inline">Connect Cloud</span>
                    </button>
                  ) : null}
                </div>
                <p className={`text-[11px] sm:text-xs flex items-center gap-1 sm:gap-1.5 mt-0.5 truncate ${isDarkTheme ? 'text-slate-300' : 'text-stone-500'}`}>
                  <span className={`font-bold px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] border inline-flex items-center gap-1 shrink-0 ${
                    isDarkTheme
                      ? 'bg-white/10 text-amber-200 border-white/20'
                      : 'bg-rose-50 text-rose-700 border-rose-200/60'
                  }`}>
                    <Clock className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${isDarkTheme ? 'text-cyan-300' : 'text-rose-500'}`} />
                    Day {daysCount}
                  </span>
                  <span className="hidden sm:inline">•</span>
                  <span className={`hidden sm:inline font-handwriting text-base font-semibold ${isDarkTheme ? 'text-cyan-200' : 'text-rose-600'}`}>our moments &amp; memories</span>
                  <span>•</span>
                  <span className="font-medium shrink-0">{memoriesCount} dates logged</span>
                </p>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 flex-wrap">
              {/* Spotify-style Date Wrapped Movie Recap */}
              {onOpenWrapped && (
                <button
                  onClick={onOpenWrapped}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 via-pink-600 to-rose-500 hover:from-purple-700 hover:to-rose-600 rounded-full shadow-sm shadow-purple-300 transition-all active:scale-95 cursor-pointer animate-pulse"
                  title="Watch our Date Wrapped movie recap!"
                >
                  <span>🎬</span>
                  <span className="font-mono tracking-tight hidden sm:inline">Our Movie</span>
                  <span className="font-mono tracking-tight sm:hidden">Movie</span>
                </button>
              )}

              <button
                onClick={onOpenGuide}
                className="p-1.5 sm:px-3 sm:py-1.5 text-xs font-bold text-stone-700 bg-white hover:bg-stone-50 border border-stone-200 rounded-full shadow-xs transition-colors"
                title="Google Photos & Storage Guide"
              >
                <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-500" />
                <span className="hidden md:inline ml-1">Guide</span>
              </button>

              {/* If Unlocked: Show Full Editor Controls */}
              {isUnlocked ? (
                <>
                  <button
                    onClick={onOpenSettings}
                    className="p-1.5 sm:px-3 sm:py-1.5 text-xs font-bold text-stone-700 bg-white hover:bg-stone-50 border border-stone-200 rounded-full shadow-xs transition-colors"
                    title="Couple Settings & Live Cloud"
                  >
                    <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-stone-500" />
                    <span className="hidden md:inline ml-1">Settings</span>
                  </button>

                  <button
                    onClick={onOpenAddModal}
                    className="inline-flex items-center gap-1 px-2.5 sm:px-4 py-1.5 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-rose-500 to-pink-500 hover:from-rose-600 hover:to-pink-600 rounded-full shadow-sm shadow-rose-200 hover:shadow-md hover:shadow-rose-300 transition-all active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>Capture</span>
                  </button>

                  <button
                    onClick={onLock}
                    className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-full transition-colors flex items-center gap-1 cursor-pointer"
                    title="Lock Couple Mode (Switch back to View Only)"
                  >
                    <Unlock className="w-3.5 h-3.5 text-rose-500" />
                    <span className="hidden sm:inline">Unlocked</span>
                  </button>
                </>
              ) : (
                /* If Locked */
                <button
                  onClick={onOpenUnlockModal}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 text-xs font-bold text-stone-700 bg-white hover:bg-rose-50 hover:text-rose-600 border border-stone-200 hover:border-rose-300 rounded-full shadow-xs transition-all active:scale-95 cursor-pointer"
                  title="Enter passcode to unlock editing and settings"
                >
                  <Lock className="w-3.5 h-3.5 text-stone-500" />
                  <span>Unlock</span>
                </button>
              )}
            </div>
          </div>

          {/* Desktop Streamlined Navigation Bar: 4 Primary Tabs + "More Pages" Popover */}
          <nav className="py-1.5 sm:py-2.5 flex items-center justify-between sm:justify-center gap-1.5 relative overflow-visible">
            <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto sm:overflow-visible scrollbar-none py-0.5">
              {primaryItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleSelectTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer select-none ${
                    activeTab === item.id
                      ? is80sTheme
                        ? 'bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white shadow-md shadow-fuchsia-500/40 ring-1 ring-cyan-300/60 scale-100'
                        : 'bg-rose-500 text-white shadow-xs scale-100'
                      : isDarkTheme
                      ? 'text-slate-200 hover:text-white hover:bg-white/10'
                      : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100'
                  }`}
                >
                  <span>{item.emoji}</span>
                  <span>{item.label}</span>
                </button>
              ))}

              {/* Desktop "More Pages" Popover Menu Button */}
              <div ref={dropdownRef} className="relative hidden sm:block">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDropdownOpen((prev) => !prev);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer border select-none ${
                    isSecondaryActive
                      ? is80sTheme
                        ? 'bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white border-cyan-300/60 shadow-md shadow-fuchsia-500/40'
                        : 'bg-rose-500 text-white border-rose-500 shadow-xs'
                      : isDropdownOpen
                      ? 'bg-stone-200 text-stone-900 border-stone-300'
                      : isDarkTheme
                      ? 'bg-white/10 hover:bg-white/15 text-slate-200 border-white/25'
                      : 'bg-white/80 hover:bg-stone-100 text-stone-700 border-stone-200'
                  }`}
                >
                  {isSecondaryActive && activeSecondaryItem ? (
                    <>
                      <span>{activeSecondaryItem.emoji}</span>
                      <span>{activeSecondaryItem.label}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>More Activities</span>
                    </>
                  )}
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      isDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Desktop Dropdown Popover Card */}
                {isDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white/95 backdrop-blur-xl border border-stone-200 rounded-3xl shadow-2xl p-2.5 z-[100] animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-2.5 py-1.5 border-b border-stone-100 mb-1 flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-stone-400">
                        Explore Our Activities
                      </span>
                      <span className="text-[10px] bg-amber-100 text-amber-900 font-bold px-1.5 py-0.5 rounded-md">
                        4 Pages
                      </span>
                    </div>

                    <div className="space-y-1">
                      {secondaryItems.map((item) => {
                        const isCurrent = activeTab === item.id;
                        return (
                          <button
                            key={item.id}
                            onClick={() => handleSelectTab(item.id)}
                            className={`w-full p-2.5 rounded-2xl flex items-start gap-3 text-left transition-all cursor-pointer ${
                              isCurrent
                                ? 'bg-rose-50 text-rose-900 border border-rose-200'
                                : 'hover:bg-stone-50 text-stone-800'
                            }`}
                          >
                            <span className="text-xl p-1.5 bg-white rounded-xl shadow-2xs border border-stone-100 shrink-0">
                              {item.emoji}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs truncate">
                                  {item.label}
                                </span>
                                {isCurrent && (
                                  <Check className="w-3.5 h-3.5 text-rose-600" />
                                )}
                              </div>
                              <p className="text-[11px] text-stone-500 truncate mt-0.5 leading-snug">
                                {item.description}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* View All Grid Shortcut */}
                    <div className="mt-2 pt-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => {
                          setIsDropdownOpen(false);
                          setIsMobileDrawerOpen(true);
                        }}
                        className="w-full py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 text-stone-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <LayoutGrid className="w-3.5 h-3.5 text-stone-500" />
                        <span>View All 8 Pages</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile "More" Trigger Button */}
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(true)}
                className={`sm:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all border shrink-0 ${
                  isSecondaryActive
                    ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                    : 'bg-white hover:bg-stone-100 text-stone-700 border-stone-200'
                }`}
              >
                {isSecondaryActive && activeSecondaryItem ? (
                  <>
                    <span>{activeSecondaryItem.emoji}</span>
                    <span>{activeSecondaryItem.label}</span>
                  </>
                ) : (
                  <>
                    <Menu className="w-3.5 h-3.5 text-rose-500" />
                    <span>More</span>
                  </>
                )}
              </button>
            </div>
          </nav>
        </div>
      </header>

      {/* ================= MOBILE BOTTOM NAVIGATION BAR (FIXED DOCK) ================= */}
      <div className={`sm:hidden fixed bottom-0 left-0 right-0 z-40 backdrop-blur-md shadow-lg px-2 py-1.5 flex items-center justify-around safe-area-bottom ${
        activeTheme?.mobileDockClass ? activeTheme.mobileDockClass : 'bg-white/95 border-t border-stone-200/90'
      }`}>
        {primaryItems.map((item) => (
          <button
            key={item.id}
            onClick={() => handleSelectTab(item.id)}
            className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition-all ${
              activeTab === item.id
                ? isDarkTheme
                  ? 'text-cyan-300 font-bold scale-105'
                  : 'text-rose-600 font-bold scale-105'
                : isDarkTheme
                ? 'text-slate-300 hover:text-white font-medium'
                : 'text-stone-500 hover:text-stone-800 font-medium'
            }`}
          >
            <span className="text-lg leading-none mb-0.5">{item.emoji}</span>
            <span className="text-[10px] leading-tight text-center truncate max-w-[72px]">{item.label}</span>
          </button>
        ))}

        {/* Mobile More Button in Bottom Bar */}
        <button
          onClick={() => setIsMobileDrawerOpen(true)}
          className={`flex flex-col items-center justify-center py-1 px-1.5 rounded-xl transition-all ${
            isSecondaryActive
              ? isDarkTheme
                ? 'text-cyan-300 font-bold scale-105'
                : 'text-rose-600 font-bold scale-105'
              : isDarkTheme
              ? 'text-slate-300 hover:text-white font-medium'
              : 'text-stone-500 hover:text-stone-800 font-medium'
          }`}
        >
          <div className="relative">
            <span className="text-lg leading-none mb-0.5 inline-block">
              {isSecondaryActive && activeSecondaryItem ? activeSecondaryItem.emoji : '✨'}
            </span>
            {isSecondaryActive && (
              <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </div>
          <span className="text-[10px] leading-tight text-center truncate max-w-[72px]">
            {isSecondaryActive && activeSecondaryItem ? activeSecondaryItem.label : 'More'}
          </span>
        </button>
      </div>

      {/* ================= ALL-PAGES MODAL DRAWER (MOBILE & DESKTOP QUICK-NAV) ================= */}
      {isMobileDrawerOpen && (
        <div 
          className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setIsMobileDrawerOpen(false)}
        >
          <div 
            className="w-full sm:max-w-xl max-h-[88vh] bg-[#fdfcf9] rounded-t-3xl sm:rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 mb-4">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-500">
                  {partner1} &amp; {partner2} • Day {daysCount}
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-stone-900">
                  All Keepsake Pages 📖
                </h3>
              </div>
              <button
                onClick={() => setIsMobileDrawerOpen(false)}
                className="p-2 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Categorized Grid: Memories & Activities */}
            <div className="space-y-4 mb-4">
              {/* Category 1: Memories */}
              <div>
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block mb-2">
                  💕 Our Memories &amp; Keepsakes
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {NAV_ITEMS.filter((i) => i.category === 'Memories').map((item) => {
                    const isCurrent = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectTab(item.id)}
                        className={`p-3 rounded-2xl flex items-start gap-3 text-left transition-all cursor-pointer border ${
                          isCurrent
                            ? 'bg-rose-50 text-rose-950 border-rose-300 shadow-2xs ring-1 ring-rose-200'
                            : 'bg-white hover:bg-stone-50 text-stone-800 border-stone-200'
                        }`}
                      >
                        <span className="text-2xl shrink-0 p-1 bg-stone-50 rounded-xl">
                          {item.emoji}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs truncate">
                              {item.label}
                            </span>
                            {isCurrent && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-stone-500 mt-0.5 line-clamp-1 leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Category 2: Date Night & Fun */}
              <div>
                <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block mb-2">
                  🎉 Date Night &amp; Adventures
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {NAV_ITEMS.filter((i) => i.category === 'Activities').map((item) => {
                    const isCurrent = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleSelectTab(item.id)}
                        className={`p-3 rounded-2xl flex items-start gap-3 text-left transition-all cursor-pointer border ${
                          isCurrent
                            ? 'bg-rose-50 text-rose-950 border-rose-300 shadow-2xs ring-1 ring-rose-200'
                            : 'bg-white hover:bg-stone-50 text-stone-800 border-stone-200'
                        }`}
                      >
                        <span className="text-2xl shrink-0 p-1 bg-stone-50 rounded-xl">
                          {item.emoji}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs truncate">
                              {item.label}
                            </span>
                            {isCurrent && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-stone-500 mt-0.5 line-clamp-1 leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Quick Shortcuts Footer */}
            <div className="pt-3 border-t border-stone-200 flex items-center justify-between gap-2">
              {onOpenWrapped && (
                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    onOpenWrapped();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-purple-100 hover:bg-purple-200 text-purple-900 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>🎬</span>
                  <span>Date Wrapped Movie</span>
                </button>
              )}

              {isUnlocked ? (
                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    onOpenAddModal();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Capture Moment</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    onOpenUnlockModal?.();
                  }}
                  className="flex-1 py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Unlock to Edit</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
