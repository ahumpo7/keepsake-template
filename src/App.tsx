import React, { useState, useEffect, useMemo, useRef, Suspense, lazy } from 'react';
import { 
  getStoredMemoriesSync,
  loadAllMemories,
  saveMemories, 
  getStoredSettingsSync,
  loadAllSettings,
  saveSettings, 
  getStoredMilestonesSync,
  loadAllMilestones,
  saveMilestones,
  getStoredBucketListSync,
  loadAllBucketList,
  saveBucketList
} from './services/storageService';
import { 
  fetchCloudMemories, 
  saveMemoryToCloud, 
  deleteMemoryFromCloud, 
  syncAllMemoriesToCloud,
  fetchCloudCardOrder,
  saveCloudCardOrder,
  fetchCloudBucketList,
  saveBucketListItemToCloud,
  deleteBucketListItemFromCloud,
  syncAllBucketListToCloud,
  subscribeToCloudUpdates, 
  getSupabaseConfig,
  fetchCloudWallpaper,
  saveCloudWallpaper,
  fetchCloudSettings,
  saveCloudSettings
} from './services/cloudSync';
import { initialMemories, initialSettings, initialMilestones } from './data/initialMemories';
import type { Memory, CoupleSettings, Milestone, BucketListItem } from './types';
import { getCouplePartners } from './types';
import { Header } from './components/Header';
import { ScrapbookBoard } from './components/ScrapbookBoard';
const LoveMap = lazy(() => import('./components/LoveMap').then((m) => ({ default: m.LoveMap })));
const Photobooth = lazy(() => import('./components/Photobooth').then((m) => ({ default: m.Photobooth })));
const MilestonesTimeline = lazy(() => import('./components/MilestonesTimeline').then((m) => ({ default: m.MilestonesTimeline })));
const DateRoulette = lazy(() => import('./components/DateRoulette').then((m) => ({ default: m.DateRoulette })));
const BucketList = lazy(() => import('./components/BucketList').then((m) => ({ default: m.BucketList })));
const DateWrappedModal = lazy(() => import('./components/DateWrappedModal').then((m) => ({ default: m.DateWrappedModal })));
import { parseLocalDate } from './utils/dateUtils';
import { getCanonicalSlotPositions } from './utils/positionUtils';
import { ALL_THEME_BODY_CLASSES, getEasternYear, getThemeById, isDateWrappedAvailable, isHoliday2026Active, resolveActiveThemeId } from './utils/yearTheme';
import { verifyPasscode } from './utils/passcode';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { AddMemoryModal } from './components/AddMemoryModal';
import { SettingsModal } from './components/SettingsModal';
import { GooglePhotosGuideModal } from './components/GooglePhotosGuideModal';
import { ScratchCard } from './components/ScratchCard';
import { UnlockModal } from './components/UnlockModal';
import { OnboardingModal } from './components/OnboardingModal';
import { Heart } from 'lucide-react';
import confetti from 'canvas-confetti';

const mergeMemoriesPreservingLocalMedia = (incoming: Memory[], existing: Memory[]): Memory[] => {
  const existingMap = new Map(existing.map((m) => [m.id, m]));
  return incoming.map((inc) => {
    const local = existingMap.get(inc.id);
    if (!local) return inc;
    const mergedPhotos = (inc.photos || []).map((cp, idx) => {
      const lp = local.photos?.[idx];
      if ((!cp.url || cp.url.length === 0) && lp?.url) {
        return lp;
      }
      return cp;
    });
    return {
      ...inc,
      photos: mergedPhotos.length > 0 ? mergedPhotos : local.photos || inc.photos,
    };
  });
};

const sanitizeMemoriesPositions = (list: Memory[]): Memory[] => {
  return list.map((m, idx) => {
    const effectiveIdx = typeof m.orderIndex === 'number' ? m.orderIndex : idx;
    const { desktopPosition, mobilePosition } = getCanonicalSlotPositions(effectiveIdx);

    const safeX = m.position ? Math.max(20, Math.min(m.position.x, 920)) : desktopPosition.x;
    const safeY = m.position ? Math.max(20, Math.min(m.position.y, 4500)) : desktopPosition.y;
    const rotation = m.position?.rotation ?? desktopPosition.rotation;

    const safeMobileX = m.mobilePosition ? Math.max(10, Math.min(m.mobilePosition.x, 560)) : mobilePosition.x;
    const safeMobileY = m.mobilePosition ? Math.max(10, Math.min(m.mobilePosition.y, 4500)) : mobilePosition.y;
    const mobRotation = m.mobilePosition?.rotation ?? mobilePosition.rotation;

    return {
      ...m,
      orderIndex: effectiveIdx,
      position: { x: safeX, y: safeY, rotation },
      mobilePosition: { x: safeMobileX, y: safeMobileY, rotation: mobRotation },
    };
  });
};

export function App() {
  // Synchronous initial state from localStorage (fast instant paint)
  const [memories, setMemories] = useState<Memory[]>(() => sanitizeMemoriesPositions(getStoredMemoriesSync()));
  const [settings, setSettings] = useState<CoupleSettings>(() => getStoredSettingsSync());
  const [milestones, setMilestones] = useState<Milestone[]>(() => getStoredMilestonesSync());
  const [bucketList, setBucketList] = useState<BucketListItem[]>(() => getStoredBucketListSync());
  const [activeTab, setActiveTab] = useState<'scrapbook' | 'map' | 'bucketlist' | 'photobooth' | 'milestones' | 'roulette'>('scrapbook');

  // Shared corkboard wallpaper (synced across devices via Supabase + local cache)
  const [corkboardWallpaper, setCorkboardWallpaper] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('pom_corkboard_wallpaper') || 'cork';
    }
    return 'cork';
  });

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [isWrappedOpen, setIsWrappedOpen] = useState(false);
  const [scratchMemory, setScratchMemory] = useState<Memory | null>(null);
  const [photoboothInitialMemoryId, setPhotoboothInitialMemoryId] = useState<string | null>(null);
  const [initialFocusMemoryId, setInitialFocusMemoryId] = useState<string | null>(null);

  // Active board theme & seasonal holiday mode
  const [currentYear, setCurrentYear] = useState<number>(() => getEasternYear());
  const [isHolidayMode, setIsHolidayMode] = useState<boolean>(() => isHoliday2026Active());
  const [isMovieAvailable, setIsMovieAvailable] = useState<boolean>(() => isDateWrappedAvailable());
  const activeTheme = useMemo(
    () => getThemeById(resolveActiveThemeId(settings, currentYear)),
    [settings, currentYear]
  );
  const is80sTheme = activeTheme.id === 'synthwave80s';
  const isDarkTheme = activeTheme.isDark;

  const isPublicDemoSite = useMemo(() => {
    if (import.meta.env.VITE_DEMO_MODE === 'true') return true;
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('demo') === '1';
    }
    return false;
  }, []);

  const isSetupComplete = Boolean(
    isPublicDemoSite ||
      settings.setupCompleted ||
      (settings.userName1 && settings.userName1 !== 'Partner 1') ||
      (typeof window !== 'undefined' &&
        localStorage.getItem('keepsake_onboarding_done') === 'true' &&
        Boolean(getSupabaseConfig(settings)))
  );
  const isDemoMode = !isPublicDemoSite && !isSetupComplete;

  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (
      import.meta.env.VITE_DEMO_MODE === 'true' ||
      new URLSearchParams(window.location.search).get('demo') === '1'
    ) {
      return false;
    }
    const s = getStoredSettingsSync();
    const done = Boolean(
      s.setupCompleted ||
        (s.userName1 && s.userName1 !== 'Partner 1') ||
        (localStorage.getItem('keepsake_onboarding_done') === 'true' && Boolean(getSupabaseConfig(s)))
    );
    return !done && localStorage.getItem('keepsake_demo_mode') !== 'true';
  });

  // Check every 15s for New Year's rollover at midnight Eastern Time (America/New_York)
  useEffect(() => {
    const syncTimeFlags = () => {
      const nextYear = getEasternYear();
      const nextHoliday = isHoliday2026Active();
      setCurrentYear((prev) => {
        if (nextYear > prev) {
          confetti({
            particleCount: 120,
            spread: 90,
            origin: { y: 0.6 },
            colors: ['#ff2a85', '#00f0ff', '#fde047', '#ffffff'],
          });
        }
        return nextYear;
      });
      setIsHolidayMode(nextHoliday);
      setIsMovieAvailable(isDateWrappedAvailable());
    };

    const timer = setInterval(syncTimeFlags, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    ALL_THEME_BODY_CLASSES.forEach((cls) => document.body.classList.remove(cls));
    if (activeTheme.bodyClass) {
      document.body.classList.add(activeTheme.bodyClass);
    }
    if (isHolidayMode && !isDarkTheme) {
      document.body.classList.add('holiday-2026');
    } else {
      document.body.classList.remove('holiday-2026');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', activeTheme.metaThemeColor);
    }
    return () => {
      ALL_THEME_BODY_CLASSES.forEach((cls) => document.body.classList.remove(cls));
      document.body.classList.remove('holiday-2026');
    };
  }, [activeTheme, isDarkTheme, isHolidayMode]);

  // Couple Unlock (Editor vs Viewer Mode — disabled in uneditable Demo Mode, unlocked in Public Interactive Demo)
  const [rawUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('picturesofme_editor_unlocked') === 'true';
  });
  const isUnlocked = isPublicDemoSite ? true : isDemoMode ? false : rawUnlocked;

  const openUnlockOrSetup = () => {
    if (isDemoMode) {
      setIsOnboardingOpen(true);
    } else {
      setIsUnlockModalOpen(true);
    }
  };

  useEffect(() => {
    if (isDemoMode && isUnlockModalOpen) {
      setIsUnlockModalOpen(false);
      setIsOnboardingOpen(true);
    }
  }, [isDemoMode, isUnlockModalOpen]);

  const handleUnlock = async (code: string): Promise<boolean> => {
    if (isDemoMode) return false;
    const ok = await verifyPasscode(code, settings, initialSettings.passcode || '1234');
    if (ok) {
      setIsUnlocked(true);
      localStorage.setItem('picturesofme_editor_unlocked', 'true');
      return true;
    }
    return false;
  };

  const handleLock = () => {
    setIsUnlocked(false);
    localStorage.removeItem('picturesofme_editor_unlocked');
  };

  const isCloudConnected = Boolean(getSupabaseConfig(settings));
  const lastUserOrderActionRef = useRef<number>(0);

  // 1. Initial hydration: Load from IndexedDB, then pull latest from Cloud if connected
  useEffect(() => {
    let isMounted = true;
    async function hydrate() {
      // A. Load local IndexedDB
      const [dbMemories, dbSettings, dbMilestones, dbBucketList] = await Promise.all([
        loadAllMemories(),
        loadAllSettings(),
        loadAllMilestones(),
        loadAllBucketList(),
      ]);

      if (!isMounted) return;
      if (dbMemories && dbMemories.length > 0) {
        const sanitized = sanitizeMemoriesPositions(dbMemories);
        setMemories(sanitized);
        saveMemories(sanitized);
      }
      if (dbSettings) setSettings(dbSettings);
      if (dbMilestones && dbMilestones.length > 0) setMilestones(dbMilestones);
      if (dbBucketList && dbBucketList.length > 0) {
        setBucketList(dbBucketList);
        saveBucketList(dbBucketList);
      }

      // B. If cloud database is connected, fetch cloud settings, memories, bucket list & wallpaper
      const effectiveSettings = dbSettings || settings;
      if (getSupabaseConfig(effectiveSettings)) {
        const [cloudSettings, cloudMemories, cloudBucketList, cloudWallpaper] = await Promise.all([
          fetchCloudSettings(effectiveSettings),
          fetchCloudMemories(effectiveSettings),
          fetchCloudBucketList(effectiveSettings),
          fetchCloudWallpaper(effectiveSettings),
        ]);

        if (isMounted && cloudSettings && (cloudSettings.setupCompleted || (cloudSettings.userName1 && cloudSettings.userName1 !== 'Partner 1'))) {
          const mergedSettings: CoupleSettings = {
            ...effectiveSettings,
            ...cloudSettings,
            supabaseUrl: effectiveSettings.supabaseUrl || cloudSettings.supabaseUrl || '',
            supabaseAnonKey: effectiveSettings.supabaseAnonKey || cloudSettings.supabaseAnonKey || '',
          };
          setSettings(mergedSettings);
          await saveSettings(mergedSettings);
          setIsOnboardingOpen(false);
          try {
            localStorage.removeItem('keepsake_demo_mode');
            localStorage.setItem('keepsake_onboarding_done', 'true');
          } catch {}
        } else if (isMounted && !cloudSettings && (effectiveSettings.setupCompleted || (effectiveSettings.userName1 && effectiveSettings.userName1 !== 'Partner 1'))) {
          await saveCloudSettings(effectiveSettings);
        }

        if (isMounted && cloudWallpaper) {
          setCorkboardWallpaper(cloudWallpaper);
          try {
            localStorage.setItem('pom_corkboard_wallpaper', cloudWallpaper);
          } catch {}
        }

        if (isMounted && cloudMemories) {
          if (cloudMemories.length > 0) {
            const merged = mergeMemoriesPreservingLocalMedia(cloudMemories, dbMemories || memories);
            const sanitizedCloud = sanitizeMemoriesPositions(merged);
            setMemories(sanitizedCloud);
            await saveMemories(sanitizedCloud);
          } else if (dbMemories && dbMemories.length > 0) {
            // First time connecting cloud: push existing memories up!
            const sanitizedDb = sanitizeMemoriesPositions(dbMemories);
            await syncAllMemoriesToCloud(sanitizedDb, effectiveSettings);
          }
        }

        if (isMounted && cloudBucketList) {
          if (cloudBucketList.length > 0) {
            setBucketList(cloudBucketList);
            await saveBucketList(cloudBucketList);
          } else if (dbBucketList && dbBucketList.length > 0) {
            await syncAllBucketListToCloud(dbBucketList, effectiveSettings);
          }
        } else if (isMounted && dbBucketList && dbBucketList.length > 0) {
          await syncAllBucketListToCloud(dbBucketList, effectiveSettings);
        }
      }
    }

    hydrate();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Real-time Cloud Subscription (both partners' phones update live!)
  useEffect(() => {
    if (!isCloudConnected) return;

    const unsubscribe = subscribeToCloudUpdates(settings, async () => {
      // Prevent local self-echoes from resetting order while user is actively rearranging
      if (Date.now() - lastUserOrderActionRef.current < 4500) {
        return;
      }

      const [latestMemories, latestBucket, latestWallpaper] = await Promise.all([
        fetchCloudMemories(settings),
        fetchCloudBucketList(settings),
        fetchCloudWallpaper(settings),
      ]);

      if (Date.now() - lastUserOrderActionRef.current < 4500) {
        return;
      }

      if (latestWallpaper) {
        setCorkboardWallpaper(latestWallpaper);
        try {
          localStorage.setItem('pom_corkboard_wallpaper', latestWallpaper);
        } catch {}
      }
      if (latestMemories && latestMemories.length > 0) {
        setMemories((prev) => {
          const merged = mergeMemoriesPreservingLocalMedia(latestMemories, prev);
          const sanitized = sanitizeMemoriesPositions(merged);
          saveMemories(sanitized);
          return sanitized;
        });
      }
      if (latestBucket && latestBucket.length > 0) {
        setBucketList(latestBucket);
        await saveBucketList(latestBucket);
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [settings.supabaseUrl, settings.supabaseAnonKey]);

  // Handlers for Memories
  const handleSaveMemory = async (savedMemory: Memory) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    const existing = memories.find((m) => m.id === savedMemory.id);
    const finalMemory: Memory = {
      ...savedMemory,
      position: savedMemory.position ?? existing?.position,
      mobilePosition: savedMemory.mobilePosition ?? existing?.mobilePosition,
    };

    let updated: Memory[];
    if (existing) {
      updated = memories.map((m) => (m.id === finalMemory.id ? finalMemory : m));
    } else {
      updated = [finalMemory, ...memories];
    }
    const indexed = updated.map((m, idx) => ({ ...m, orderIndex: idx }));
    setMemories(indexed);
    await saveMemories(indexed);

    // Push to cloud database if connected
    if (isCloudConnected) {
      await saveMemoryToCloud(finalMemory, settings);
      await saveCloudCardOrder(indexed.map((m) => m.id), settings);
    }

    setEditingMemory(null);
  };

  const handleDeleteMemory = async (id: string) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    if (window.confirm('Are you sure you want to delete this memory?')) {
      const updated = memories.filter((m) => m.id !== id);
      const indexed = updated.map((m, idx) => ({ ...m, orderIndex: idx }));
      setMemories(indexed);
      await saveMemories(indexed);

      if (isCloudConnected) {
        await deleteMemoryFromCloud(id, settings);
        await saveCloudCardOrder(indexed.map((m) => m.id), settings);
      }
    }
  };

  const handleToggleFavorite = async (id: string) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    const memory = memories.find((m) => m.id === id);
    if (!memory) return;

    const updatedMemory = { ...memory, favorite: !memory.favorite };
    const updated = memories.map((m) => (m.id === id ? updatedMemory : m));

    setMemories(updated);
    await saveMemories(updated);

    if (isCloudConnected) {
      saveMemoryToCloud(updatedMemory, settings);
    }
  };

  const handleEditMemory = (memory: Memory) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    setEditingMemory(memory);
    setIsAddModalOpen(true);
  };

  const handleOpenAddModal = () => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    setEditingMemory(null);
    setIsAddModalOpen(true);
  };

  const handleScratchedComplete = async (memoryId: string) => {
    const memory = memories.find((m) => m.id === memoryId);
    if (!memory) return;

    const updatedMemory = { ...memory, isSecretScratched: true };
    const updated = memories.map((m) => (m.id === memoryId ? updatedMemory : m));

    setMemories(updated);
    await saveMemories(updated);

    if (isCloudConnected) {
      saveMemoryToCloud(updatedMemory, settings);
    }
  };

  // Handler for saving moved picture positions on the board (device-aware and synchronized)
  const handleUpdatePosition = async (
    id: string, 
    pos: { x: number; y: number; rotation: number },
    isMobileContext?: boolean
  ) => {
    if (!isUnlocked) return;
    lastUserOrderActionRef.current = Date.now();
    const memory = memories.find((m) => m.id === id);
    if (!memory) return;

    const isMobile = isMobileContext ?? (typeof window !== 'undefined' ? window.innerWidth < 640 : false);

    // Calculate which canonical slot index this card was dropped near:
    let targetSlot = 0;
    if (isMobile) {
      const col = pos.x < 240 ? 0 : 1;
      const row = Math.max(0, Math.floor((pos.y - 10) / 415));
      targetSlot = row * 2 + col;
    } else {
      const col = Math.min(2, Math.max(0, Math.floor((pos.x - 10) / 410)));
      const row = Math.max(0, Math.floor((pos.y - 10) / 420));
      targetSlot = row * 3 + col;
    }

    targetSlot = Math.max(0, Math.min(memories.length - 1, targetSlot));

    const currentIndex = memories.findIndex((m) => m.id === id);
    let updated = [...memories];
    if (currentIndex >= 0 && currentIndex !== targetSlot) {
      const [target] = updated.splice(currentIndex, 1);
      updated.splice(targetSlot, 0, target);
    }

    // Assign unified coordinated slot positions to all cards in the new order
    const positionsMap: Record<string, any> = {};
    const indexed = updated.map((m, idx) => {
      const { desktopPosition, mobilePosition } = getCanonicalSlotPositions(idx);
      const posObj = (m.id === id && currentIndex === targetSlot)
        ? {
            position: isMobile ? desktopPosition : { ...pos },
            mobilePosition: isMobile ? { ...pos } : mobilePosition,
          }
        : {
            position: desktopPosition,
            mobilePosition: mobilePosition,
          };

      positionsMap[m.id] = {
        ...posObj,
        orderIndex: idx,
      };

      return {
        ...m,
        orderIndex: idx,
        ...posObj,
      };
    });

    setMemories(indexed);
    await saveMemories(indexed);

    if (isCloudConnected) {
      await saveCloudCardOrder(indexed.map((m) => m.id), positionsMap, settings);
    }
  };

  // Smart Tidy: automatically arranges all cards chronologically with guaranteed zero overlaps
  const handleTidyPositions = async (order: 'newest' | 'oldest' = 'newest') => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    lastUserOrderActionRef.current = Date.now();

    confetti({
      particleCount: 28,
      spread: 60,
      origin: { y: 0.55 },
      colors: ['#10b981', '#34d399', '#f43f5e', '#fb7185'],
      ticks: 120,
    });

    // 1. Sort memories by date
    const sorted = [...memories].sort((a, b) => {
      const timeA = new Date(a.date).getTime() || 0;
      const timeB = new Date(b.date).getTime() || 0;
      return order === 'newest' ? timeB - timeA : timeA - timeB;
    });

    // 2. Assign aesthetic, non-overlapping staggered positions for both mobile and desktop
    const positionsMap: Record<string, any> = {};
    const updated = sorted.map((m, index) => {
      const { desktopPosition, mobilePosition } = getCanonicalSlotPositions(index);
      positionsMap[m.id] = {
        position: desktopPosition,
        mobilePosition: mobilePosition,
        orderIndex: index,
      };
      return {
        ...m,
        orderIndex: index,
        position: desktopPosition,
        mobilePosition: mobilePosition,
      };
    });

    setMemories(updated);
    await saveMemories(updated);

    if (isCloudConnected) {
      await saveCloudCardOrder(updated.map((m) => m.id), positionsMap, settings);
    }
  };

  const handleResetPositions = async () => {
    return handleTidyPositions('newest');
  };

  // Auto-arrange: randomly scatters cards across the corkboard in a device-aware "tossed" layout
  const handleScatterPositions = async () => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    const isMobile = typeof window !== 'undefined' ? window.innerWidth < 640 : false;

    // Trigger whimsical sparkle confetti
    confetti({
      particleCount: 22,
      spread: 55,
      origin: { y: 0.55 },
      colors: ['#fb7185', '#fda4af', '#f43f5e', '#fecdd3'],
      ticks: 120,
    });

    const updated = memories.map((m, index) => {
      if (isMobile) {
        // Mobile 2-column whimsical scatter
        const col = index % 2;
        const row = Math.floor(index / 2);
        const baseX = col === 0 ? 30 : 415;
        const jitterX = Math.round(Math.random() * 40 - 20);
        const jitterY = Math.round(Math.random() * 60 - 30);
        const baseY = 65 + row * 440 + (col === 1 ? 35 : 0);
        const safeX = Math.max(20, Math.min(baseX + jitterX, 515));
        const safeY = Math.max(50, baseY + jitterY);
        const randomTilt = Math.round((Math.random() * 14 - 7) * 10) / 10;

        return {
          ...m,
          orderIndex: index,
          mobilePosition: {
            x: safeX,
            y: safeY,
            rotation: randomTilt,
          },
        };
      } else {
        // Desktop 3-column whimsical scatter
        const col = index % 3;
        const row = Math.floor(index / 3);
        const baseX = col === 0 ? 45 : col === 1 ? 425 : 790;
        const jitterX = Math.round(Math.random() * 56 - 28);
        const jitterY = Math.round(Math.random() * 76 - 38);
        const baseY = 65 + row * 450 + (col === 1 ? 35 : col === 2 ? 18 : 0);
        const safeX = Math.max(20, Math.min(baseX + jitterX, 880));
        const safeY = Math.max(50, baseY + jitterY);
        const randomTilt = Math.round((Math.random() * 15 - 7.5) * 10) / 10;

        return {
          ...m,
          orderIndex: index,
          position: {
            x: safeX,
            y: safeY,
            rotation: randomTilt,
          },
        };
      }
    });

    setMemories(updated);
    await saveMemories(updated);

    if (isCloudConnected) {
      const positionsMap: Record<string, any> = {};
      updated.forEach((m, idx) => {
        positionsMap[m.id] = {
          position: m.position,
          mobilePosition: m.mobilePosition,
          orderIndex: idx,
        };
      });
      await saveCloudCardOrder(updated.map((m) => m.id), positionsMap, settings);
    }
  };

  // Reorders cards (e.g. Move Earlier, Move Later, Bring to Front, Send to Back) and saves order for everyone
  const handleReorderMemory = async (
    id: string,
    direction: 'up' | 'down' | 'front' | 'back'
  ) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    lastUserOrderActionRef.current = Date.now();

    const currentIndex = memories.findIndex((m) => m.id === id);
    if (currentIndex < 0) return;

    let updated = [...memories];
    const [target] = updated.splice(currentIndex, 1);

    if (direction === 'up') {
      const newIdx = Math.max(0, currentIndex - 1);
      updated.splice(newIdx, 0, target);
    } else if (direction === 'down') {
      const newIdx = Math.min(memories.length - 1, currentIndex + 1);
      updated.splice(newIdx, 0, target);
    } else if (direction === 'front') {
      updated.unshift(target);
    } else if (direction === 'back') {
      updated.push(target);
    }

    // Assign coordinated slot positions for both desktop and mobile based on the new canonical order
    const positionsMap: Record<string, any> = {};
    const indexed = updated.map((m, idx) => {
      const { desktopPosition, mobilePosition } = getCanonicalSlotPositions(idx);
      positionsMap[m.id] = {
        position: desktopPosition,
        mobilePosition: mobilePosition,
        orderIndex: idx,
      };
      return {
        ...m,
        orderIndex: idx,
        position: desktopPosition,
        mobilePosition: mobilePosition,
      };
    });
    setMemories(indexed);
    await saveMemories(indexed);

    if (isCloudConnected) {
      await saveCloudCardOrder(indexed.map((m) => m.id), positionsMap, settings);
    }
  };

  // Handlers for Settings & Milestones
  const handleSaveSettings = async (newSettings: CoupleSettings) => {
    const oldP1 = settings.userName1?.trim() || 'Partner 1';
    const oldP2 = settings.userName2?.trim() || 'Partner 2';
    const newP1 = newSettings.userName1?.trim() || 'Partner 1';
    const newP2 = newSettings.userName2?.trim() || 'Partner 2';

    let nextMemories = memories;
    if (oldP1 !== newP1 || oldP2 !== newP2) {
      let changed = false;
      nextMemories = memories.map((m) => {
        if (m.writtenBy === oldP1 || m.writtenBy === 'Partner 1') {
          changed = true;
          return { ...m, writtenBy: newP1 };
        }
        if (m.writtenBy === oldP2 || m.writtenBy === 'Partner 2') {
          changed = true;
          return { ...m, writtenBy: newP2 };
        }
        return m;
      });
      if (changed) {
        setMemories(nextMemories);
        await saveMemories(nextMemories);
      }
    }

    setSettings(newSettings);
    await saveSettings(newSettings);

    // If cloud is configured, sync settings and push memories up to cloud
    if (getSupabaseConfig(newSettings)) {
      await saveCloudSettings(newSettings);
      if (nextMemories.length > 0) {
        await syncAllMemoriesToCloud(nextMemories, newSettings);
      }
    }
  };

  const handleToggleMilestone = async (id: string) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    const updated = milestones.map((m) =>
      m.id === id ? { ...m, completed: !m.completed } : m
    );
    setMilestones(updated);
    await saveMilestones(updated);
  };

  const handleAddMilestone = async (newMilestoneData: Omit<Milestone, 'id'>) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    const newM: Milestone = {
      ...newMilestoneData,
      id: `m-${Date.now()}`,
    };
    const updated = [...milestones, newM];
    setMilestones(updated);
    await saveMilestones(updated);
  };

  // Handlers for Travel Bucket List
  const handleAddBucketItem = async (item: Omit<BucketListItem, 'id' | 'createdAt'>) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    const newItem: BucketListItem = {
      ...item,
      id: `bucket-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      createdAt: Date.now(),
    };
    const updated = [newItem, ...bucketList];
    setBucketList(updated);
    await saveBucketList(updated);

    if (isCloudConnected) {
      await syncAllBucketListToCloud(updated, settings);
    }
  };

  const handleUpdateBucketItem = async (item: BucketListItem) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    const updated = bucketList.map((b) => (b.id === item.id ? item : b));
    setBucketList(updated);
    await saveBucketList(updated);

    if (isCloudConnected) {
      await syncAllBucketListToCloud(updated, settings);
    }
  };

  const handleDeleteBucketItem = async (id: string) => {
    if (!isUnlocked) {
      setIsUnlockModalOpen(true);
      return;
    }
    const updated = bucketList.filter((b) => b.id !== id);
    setBucketList(updated);
    await saveBucketList(updated);

    if (isCloudConnected) {
      await syncAllBucketListToCloud(updated, settings);
    }
  };

  const handleUpdateWallpaper = async (wallpaperId: string) => {
    setCorkboardWallpaper(wallpaperId);
    try {
      localStorage.setItem('pom_corkboard_wallpaper', wallpaperId);
    } catch {}
    if (isCloudConnected) {
      await saveCloudWallpaper(wallpaperId, settings);
    }
  };

  const [partner1, partner2] = getCouplePartners(settings);
  const coupleDisplayName = `${partner1} & ${partner2}`;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = `${partner1} & ${partner2} • Our Memory Scrapbook`;
    }
  }, [partner1, partner2]);

  const daysTogether = useMemo(() => {
    try {
      const start = parseLocalDate(settings.startDate);
      const diffTime = Math.abs(Date.now() - start.getTime());
      return Math.floor(diffTime / (1000 * 60 * 60 * 24));
    } catch {
      return 64;
    }
  }, [settings.startDate]);

  const handleOpenPhotoboothForMemory = (memoryId: string) => {
    setPhotoboothInitialMemoryId(memoryId);
    setActiveTab('photobooth');
  };

  // Reset scroll to top whenever switching tabs (including after mobile drawer scroll-lock cleanup)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const resetScroll = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetScroll();
    const raf = requestAnimationFrame(resetScroll);
    const timer = setTimeout(resetScroll, 60);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [activeTab]);

  const isPrivateLocked = Boolean(settings.requirePasscodeToView) && !isUnlocked && !isOnboardingOpen;

  return (
    <div className="min-h-screen flex flex-col bg-[#faf7f2] text-stone-900 font-sans">
      {!isPrivateLocked && (
      <>
      {/* Sticky Top Header Navigation */}
      <Header
        settings={settings}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenAddModal={handleOpenAddModal}
        onOpenSettings={() => {
          if (!isUnlocked) {
            openUnlockOrSetup();
          } else {
            setIsSettingsOpen(true);
          }
        }}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenWrapped={isMovieAvailable ? () => setIsWrappedOpen(true) : undefined}
        memoriesCount={memories.length}
        isCloudConnected={isCloudConnected}
        isUnlocked={isUnlocked}
        onOpenUnlockModal={openUnlockOrSetup}
        onLock={handleLock}
        activeTheme={activeTheme}
        isHolidayMode={isHolidayMode}
      />

      {/* Public Interactive Live Demo Banner (VITE_DEMO_MODE=true or ?demo=1) */}
      {isPublicDemoSite && (
        <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-500 text-white px-3 py-2 text-xs font-bold flex items-center justify-center gap-3 flex-wrap shadow-sm">
          <span>✨ Live Interactive Demo — Drag Polaroids, scratch love notes, switch themes &amp; test everything!</span>
          <a
            href="https://github.com/keepsake-scrapbook/keepsake-template"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 rounded-full bg-white text-indigo-700 hover:bg-indigo-50 font-extrabold text-[11px] shadow-xs transition-colors"
          >
            Host Your Own Free Copy →
          </a>
        </div>
      )}

      {/* Uneditable Demo Mode Banner (hidden permanently once setup is complete) */}
      {isDemoMode && (
        <div className="bg-gradient-to-r from-rose-500 via-pink-500 to-amber-500 text-white px-3 py-2 text-xs font-bold flex items-center justify-center gap-3 flex-wrap shadow-sm">
          <span>👀 Viewing Read-Only Demo — Editing is locked until you set up your own keepsake.</span>
          <button
            type="button"
            onClick={() => setIsOnboardingOpen(true)}
            className="px-3 py-1 rounded-full bg-white text-rose-600 hover:bg-rose-50 font-extrabold text-[11px] shadow-xs cursor-pointer transition-colors"
          >
            Set Up Your Keepsake →
          </button>
        </div>
      )}

      {/* Gentle Winter Snowfall Overlay */}
      {isHolidayMode && <SnowfallOverlay />}

      {/* Main Tab Content with safe padding for mobile bottom nav */}
      <main className="flex-1 pb-16 sm:pb-0">
        {activeTab === 'scrapbook' && (
          <ScrapbookBoard
            memories={memories}
            onDelete={handleDeleteMemory}
            onEdit={handleEditMemory}
            onToggleFavorite={handleToggleFavorite}
            onOpenScratch={(mem) => setScratchMemory(mem)}
            onOpenAddModal={handleOpenAddModal}
            onUpdatePosition={handleUpdatePosition}
            onResetPositions={handleResetPositions}
            onScatterPositions={handleScatterPositions}
            onTidyPositions={handleTidyPositions}
            onReorder={handleReorderMemory}
            isUnlocked={isUnlocked}
            wallpaperId={corkboardWallpaper}
            onUpdateWallpaper={handleUpdateWallpaper}
            onOpenPhotobooth={handleOpenPhotoboothForMemory}
            coupleName={coupleDisplayName}
            startDate={settings.startDate}
            initialFocusMemoryId={initialFocusMemoryId}
            onClearInitialFocus={() => setInitialFocusMemoryId(null)}
            activeTheme={activeTheme}
            isHolidayMode={isHolidayMode}
          />
        )}

        <Suspense
          fallback={
            <div className="flex flex-col items-center justify-center py-20 text-stone-500">
              <Heart className="w-8 h-8 text-rose-400 animate-pulse mb-2" />
              <span className="text-xs font-bold tracking-wide">Loading keepsake page...</span>
            </div>
          }
        >
        {activeTab === 'map' && (
          <LoveMap
            memories={memories}
            isHolidayMode={isHolidayMode}
            onSelectMemory={(mem) => {
              setInitialFocusMemoryId(mem.id);
              setActiveTab('scrapbook');
            }}
          />
        )}

        {activeTab === 'bucketlist' && (
          <BucketList
            items={bucketList}
            onAddItem={handleAddBucketItem}
            onUpdateItem={handleUpdateBucketItem}
            onDeleteItem={handleDeleteBucketItem}
            settings={settings}
            isUnlocked={isUnlocked}
            onOpenUnlockModal={() => setIsUnlockModalOpen(true)}
          />
        )}

        {activeTab === 'photobooth' && (
          <Photobooth
            memories={memories}
            coupleName={coupleDisplayName}
            initialMemoryId={photoboothInitialMemoryId}
            onClearInitialMemory={() => setPhotoboothInitialMemoryId(null)}
            isHolidayMode={isHolidayMode}
          />
        )}

        {activeTab === 'milestones' && (
          <MilestonesTimeline
            milestones={milestones}
            onToggleMilestone={handleToggleMilestone}
            onAddMilestone={handleAddMilestone}
            settings={settings}
            isUnlocked={isUnlocked}
          />
        )}

        {activeTab === 'roulette' && (
          <DateRoulette
            memories={memories}
            onSelectMemory={(mem) => {
              setInitialFocusMemoryId(mem.id);
              setActiveTab('scrapbook');
            }}
            coupleName={coupleDisplayName}
            onAddBucketItem={handleAddBucketItem}
            isUnlocked={isUnlocked}
            onOpenUnlockModal={() => setIsUnlockModalOpen(true)}
          />
        )}
        </Suspense>
      </main>

      {/* Sweet Footer */}
      <footer className={`py-6 backdrop-blur-xs text-center text-xs mt-12 ${
        activeTheme.footerClass
          ? activeTheme.footerClass
          : isHolidayMode
          ? 'border-t border-emerald-200/80 bg-gradient-to-r from-red-50/60 via-white/80 to-emerald-50/60 text-stone-600'
          : 'border-t border-stone-200/80 bg-white/60 text-stone-500'
      }`}>
        <p className={`flex items-center justify-center gap-1.5 text-sm font-bold ${
          is80sTheme ? 'font-80s text-white' : isDarkTheme ? 'font-serif text-white' : 'font-serif text-stone-800'
        }`}>
          {isHolidayMode && !isDarkTheme && <span>🎄</span>}
          <span>Created with love for</span>
          <span className={is80sTheme ? 'text-cyan-300' : isDarkTheme ? 'text-amber-200' : 'text-stone-900'}>{partner1}</span>
          <Heart className={`w-3.5 h-3.5 animate-pulse ${is80sTheme ? 'text-fuchsia-400 fill-fuchsia-400' : 'text-rose-500 fill-rose-500'}`} />
          <span className={is80sTheme ? 'text-fuchsia-300' : isDarkTheme ? 'text-rose-300' : 'text-stone-900'}>{partner2}</span>
          {isHolidayMode && !isDarkTheme && <span>❄️</span>}
        </p>
        <p className={`font-handwriting text-lg mt-0.5 ${isDarkTheme ? 'text-cyan-200' : isHolidayMode ? 'text-emerald-700' : 'text-rose-600'}`}>
          {isHolidayMode && !isDarkTheme
            ? '"Wishing us a cozy, magical Christmas & winter together! 🎁✨"'
            : '"Every memory is a love letter to our future selves."'}
        </p>
      </footer>
      </>
      )}

      {/* Modals */}
      <AddMemoryModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingMemory(null);
        }}
        onSave={handleSaveMemory}
        editMemory={editingMemory}
        settings={settings}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        memories={memories}
        milestones={milestones}
        onSaveSettings={handleSaveSettings}
        onOpenGuide={() => {
          setIsSettingsOpen(false);
          setIsGuideOpen(true);
        }}
      />

      <UnlockModal
        isOpen={!isDemoMode && (isUnlockModalOpen || isPrivateLocked)}
        isFullLock={isPrivateLocked}
        onClose={() => setIsUnlockModalOpen(false)}
        onUnlock={handleUnlock}
      />

      <GooglePhotosGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      {!isSetupComplete && (
        <OnboardingModal
          isOpen={isOnboardingOpen}
          settings={settings}
          onComplete={(newSettings) => {
            handleSaveSettings(newSettings);
            localStorage.removeItem('keepsake_demo_mode');
            localStorage.setItem('keepsake_onboarding_done', 'true');
            localStorage.setItem('picturesofme_editor_unlocked', 'true');
            setIsUnlocked(true);
            setIsOnboardingOpen(false);
          }}
          onSkip={() => {
            localStorage.setItem('keepsake_demo_mode', 'true');
            setIsOnboardingOpen(false);
          }}
        />
      )}

      {isMovieAvailable && isWrappedOpen && (
        <Suspense fallback={null}>
          <DateWrappedModal
            isOpen={isWrappedOpen}
            onClose={() => setIsWrappedOpen(false)}
            memories={memories}
            settings={settings}
            partner1={partner1}
            partner2={partner2}
            daysTogether={daysTogether}
          />
        </Suspense>
      )}

      {scratchMemory && (
        <ScratchCard
          memory={scratchMemory}
          onClose={() => setScratchMemory(null)}
          onScratchedComplete={handleScratchedComplete}
        />
      )}
    </div>
  );
}

export default App;
