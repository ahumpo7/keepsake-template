import type { Memory, CoupleSettings, Milestone, BucketListItem } from '../types';
import { initialMemories, initialSettings, initialMilestones } from '../data/initialMemories';
import { initialBucketList } from '../data/initialBucketList';
import { sortMemoriesByCanonicalOrder } from './cloudSync';
import { 
  getMemoriesFromIndexedDB, 
  saveMemoriesToIndexedDB, 
  getSettingsFromIndexedDB, 
  saveSettingsToIndexedDB,
  getMilestonesFromIndexedDB,
  saveMilestonesToIndexedDB,
  getBucketListFromIndexedDB,
  saveBucketListToIndexedDB
} from './db';

const STORAGE_KEYS = {
  MEMORIES: 'picturesofme_memories_v2',
  SETTINGS: 'picturesofme_settings_v2',
  MILESTONES: 'picturesofme_milestones_v2',
  BUCKET_LIST: 'picturesofme_bucket_list_v1',
};

// --- Memories Management (Dual Layer: IndexedDB + LocalStorage) ---

export function getStoredMemoriesSync(): Memory[] {
  try {
    let cardOrder: string[] | null = null;
    try {
      const orderRaw = localStorage.getItem('pom_corkboard_card_order');
      if (orderRaw) cardOrder = JSON.parse(orderRaw);
    } catch {}

    const raw = localStorage.getItem(STORAGE_KEYS.MEMORIES);
    if (!raw) {
      return sortMemoriesByCanonicalOrder(initialMemories, cardOrder);
    }
    const parsed = JSON.parse(raw);
    return sortMemoriesByCanonicalOrder(parsed, cardOrder);
  } catch (err) {
    console.warn('Error reading memories synchronously from localStorage, using defaults:', err);
    return initialMemories;
  }
}

export async function loadAllMemories(): Promise<Memory[]> {
  try {
    let cardOrder: string[] | null = null;
    try {
      const orderRaw = localStorage.getItem('pom_corkboard_card_order');
      if (orderRaw) cardOrder = JSON.parse(orderRaw);
    } catch {}

    // 1. Try IndexedDB first (no 5MB quota limit!)
    const idbMemories = await getMemoriesFromIndexedDB();
    if (idbMemories && idbMemories.length > 0) {
      return sortMemoriesByCanonicalOrder(idbMemories, cardOrder);
    }

    // 2. Fallback to localStorage
    const local = getStoredMemoriesSync();
    if (local && local.length > 0) {
      // Migrate to IndexedDB
      await saveMemoriesToIndexedDB(local);
      return sortMemoriesByCanonicalOrder(local, cardOrder);
    }

    // 3. Seed initial
    await saveMemoriesToIndexedDB(initialMemories);
    return sortMemoriesByCanonicalOrder(initialMemories, cardOrder);
  } catch (err) {
    console.error('Failed to load memories from storage:', err);
    return initialMemories;
  }
}

export async function saveMemories(memories: Memory[]): Promise<void> {
  try {
    // 1. Save card order to fast localStorage cache
    try {
      const order = memories.map((m) => m.id);
      const positions: Record<string, any> = {};
      memories.forEach((m, idx) => {
        positions[m.id] = {
          position: m.position,
          mobilePosition: m.mobilePosition,
          orderIndex: idx,
        };
      });
      localStorage.setItem('pom_corkboard_card_order', JSON.stringify(order));
      localStorage.setItem('pom_corkboard_card_order_data', JSON.stringify({ order, positions, updatedAt: Date.now() }));
    } catch {}

    // 2. Save to IndexedDB (virtually unlimited quota for high-res photos)
    await saveMemoriesToIndexedDB(memories);

    // 3. Also try writing to localStorage as a fast sync cache
    try {
      localStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(memories));
    } catch (quotaErr) {
      console.warn('LocalStorage 5MB quota exceeded, but memories were safely persisted in IndexedDB!', quotaErr);
    }
  } catch (err) {
    console.error('Critical error persisting memories:', err);
  }
}

// --- Settings Management ---

export function ensureStephanieFirst(settings: CoupleSettings): CoupleSettings {
  return settings;
}

export function getStoredSettingsSync(): CoupleSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      return initialSettings;
    }
    const parsed = { ...initialSettings, ...JSON.parse(raw) };
    return ensureStephanieFirst(parsed);
  } catch (err) {
    return initialSettings;
  }
}

export async function loadAllSettings(): Promise<CoupleSettings> {
  try {
    const idbSettings = await getSettingsFromIndexedDB();
    if (idbSettings) {
      const merged = { ...initialSettings, ...idbSettings };
      return ensureStephanieFirst(merged);
    }
    return getStoredSettingsSync();
  } catch (err) {
    return initialSettings;
  }
}

export async function saveSettings(settings: CoupleSettings): Promise<void> {
  try {
    await saveSettingsToIndexedDB(settings);
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Error saving settings:', err);
  }
}

// --- Milestones Management ---

export function getStoredMilestonesSync(): Milestone[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MILESTONES);
    if (!raw) {
      return initialMilestones;
    }
    return JSON.parse(raw);
  } catch (err) {
    return initialMilestones;
  }
}

export async function loadAllMilestones(): Promise<Milestone[]> {
  try {
    const idbMilestones = await getMilestonesFromIndexedDB();
    if (idbMilestones && idbMilestones.length > 0) {
      return idbMilestones;
    }
    return getStoredMilestonesSync();
  } catch (err) {
    return initialMilestones;
  }
}

export async function saveMilestones(milestones: Milestone[]): Promise<void> {
  try {
    await saveMilestonesToIndexedDB(milestones);
    localStorage.setItem(STORAGE_KEYS.MILESTONES, JSON.stringify(milestones));
  } catch (err) {
    console.error('Error saving milestones:', err);
  }
}

// --- Bucket List Management ---

export function getStoredBucketListSync(): BucketListItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BUCKET_LIST);
    if (!raw) {
      return initialBucketList;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.warn('Error reading bucket list from localStorage, using defaults:', err);
    return initialBucketList;
  }
}

export async function loadAllBucketList(): Promise<BucketListItem[]> {
  try {
    const idbItems = await getBucketListFromIndexedDB();
    if (idbItems && idbItems.length > 0) {
      return idbItems;
    }
    return getStoredBucketListSync();
  } catch (err) {
    return initialBucketList;
  }
}

export async function saveBucketList(items: BucketListItem[]): Promise<void> {
  try {
    await saveBucketListToIndexedDB(items);
    localStorage.setItem(STORAGE_KEYS.BUCKET_LIST, JSON.stringify(items));
  } catch (err) {
    console.error('Error saving bucket list:', err);
  }
}

// --- Photo Upload Service (Offsite & Local Compression) ---

export interface UploadResult {
  url: string;
  isOffsite: boolean;
  mediaType?: 'image' | 'video';
}

export async function uploadMedia(
  file: File,
  settings: CoupleSettings
): Promise<UploadResult> {
  const isVideo = file.type.startsWith('video/');

  // 1. If Cloudinary is configured, upload directly offsite
  if (settings.cloudinaryCloudName && settings.cloudinaryUploadPreset) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', settings.cloudinaryUploadPreset);

    const resourceType = isVideo ? 'video' : 'image';
    try {
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${settings.cloudinaryCloudName}/${resourceType}/upload`,
        {
          method: 'POST',
          body: formData,
        }
      );

      if (response.ok) {
        const data = await response.json();
        return {
          url: data.secure_url,
          isOffsite: true,
          mediaType: isVideo ? 'video' : 'image',
        };
      }
    } catch (error) {
      console.warn('Cloudinary upload network error, falling back to local storage:', error);
    }
  }

  // 2. If it's a video, store in IndexedDB as a playable data URL
  if (isVideo) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve({
          url: e.target?.result as string,
          isOffsite: false,
          mediaType: 'video',
        });
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  }

  // 3. High-quality local compression for IndexedDB storage (Images)
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_DIM = 1000;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.78);
          resolve({
            url: compressed,
            isOffsite: false,
            mediaType: 'image',
          });
        } else {
          resolve({
            url: e.target?.result as string,
            isOffsite: false,
            mediaType: 'image',
          });
        }
      };
      img.onerror = () => reject(new Error('Failed to load image for compression'));
      img.src = e.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export const uploadImage = uploadMedia;

// --- Data Export & Import ---

export function exportAllData(
  memories: Memory[], 
  settings: CoupleSettings, 
  milestones: Milestone[],
  bucketList?: BucketListItem[]
): string {
  const data = {
    version: '2.0',
    exportDate: new Date().toISOString(),
    memories,
    settings,
    milestones,
    bucketList: bucketList || getStoredBucketListSync(),
  };
  return JSON.stringify(data, null, 2);
}

export async function importAllData(jsonString: string): Promise<boolean> {
  try {
    const data = JSON.parse(jsonString);
    if (data.memories && Array.isArray(data.memories)) {
      await saveMemories(data.memories);
    }
    if (data.settings) {
      await saveSettings(data.settings);
    }
    if (data.milestones && Array.isArray(data.milestones)) {
      await saveMilestones(data.milestones);
    }
    if (data.bucketList && Array.isArray(data.bucketList)) {
      await saveBucketList(data.bucketList);
    }
    return true;
  } catch (err) {
    console.error('Failed to import data:', err);
    return false;
  }
}
