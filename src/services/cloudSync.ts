import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Memory, CoupleSettings, BucketListItem } from '../types';
import { getCanonicalSlotPositions } from '../utils/positionUtils';

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export function normalizeSupabaseUrl(rawUrl: string): string {
  let clean = rawUrl.trim();
  // Strip /rest/v1 or trailing slashes
  clean = clean.replace(/\/rest\/v1\/?$/, '');
  clean = clean.replace(/\/+$/, '');
  return clean;
}

export function getSupabaseConfig(settings?: CoupleSettings): { url: string; key: string } | null {
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const rawUrl = (settings?.supabaseUrl || envUrl || '').trim();
  const key = (settings?.supabaseAnonKey || envKey || '').trim();

  if (rawUrl && key && rawUrl.startsWith('http')) {
    return { url: normalizeSupabaseUrl(rawUrl), key };
  }
  return null;
}

export function getSupabaseClient(settings?: CoupleSettings): SupabaseClient | null {
  const config = getSupabaseConfig(settings);
  if (!config) return null;

  const configKey = `${config.url}::${config.key}`;
  if (cachedClient && cachedConfigKey === configKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(config.url, config.key, {
      auth: {
        persistSession: false,
      },
    });
    cachedConfigKey = configKey;
    return cachedClient;
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
    return null;
  }
}

export async function testCloudConnection(url: string, key: string): Promise<{ success: boolean; message: string }> {
  try {
    const cleanUrl = normalizeSupabaseUrl(url);
    const trimmedKey = key.trim();
    if (!cleanUrl.startsWith('http')) {
      return { success: false, message: 'URL must start with https://' };
    }

    const client = createClient(cleanUrl, trimmedKey, { auth: { persistSession: false } });
    
    // Try querying the couple_memories table
    const { data, error } = await client.from('couple_memories').select('id').limit(1);

    if (error) {
      if (error.code === '42P01') {
        // Table doesn't exist yet
        return {
          success: false,
          message: 'Connected to Supabase, but the "couple_memories" table has not been created yet. Run the SQL script in your Supabase SQL Editor.',
        };
      }
      return { success: false, message: `Supabase error: ${error.message}` };
    }

    return { success: true, message: 'Successfully connected to your shared cloud database!' };
  } catch (err: any) {
    return { success: false, message: `Connection failed: ${err.message || 'Check URL and Key'}` };
  }
}

export interface CloudCardOrderData {
  order: string[];
  positions?: Record<string, {
    position?: { x: number; y: number; rotation: number };
    mobilePosition?: { x: number; y: number; rotation: number };
    orderIndex?: number;
  }>;
  updatedAt: number;
}

export function sortMemoriesByCanonicalOrder(
  memories: Memory[],
  orderIds?: string[] | null,
  positionsMap?: Record<string, {
    position?: { x: number; y: number; rotation: number };
    mobilePosition?: { x: number; y: number; rotation: number };
    orderIndex?: number;
  }> | null
): Memory[] {
  if (!memories || memories.length === 0) return [];

  // 1. Resolve effective order and positions map (from arguments or local storage cache)
  let effectiveOrder = orderIds;
  let effectivePositions = positionsMap;

  if (!effectiveOrder || effectiveOrder.length === 0) {
    try {
      if (typeof window !== 'undefined') {
        const rawData = localStorage.getItem('pom_corkboard_card_order_data');
        if (rawData) {
          const parsed: CloudCardOrderData = JSON.parse(rawData);
          if (parsed && Array.isArray(parsed.order)) {
            effectiveOrder = parsed.order;
            effectivePositions = parsed.positions;
          }
        }
        if (!effectiveOrder) {
          const raw = localStorage.getItem('pom_corkboard_card_order');
          if (raw) effectiveOrder = JSON.parse(raw);
        }
      }
    } catch {}
  }

  let sorted: Memory[];

  if (effectiveOrder && effectiveOrder.length > 0) {
    const orderMap = new Map<string, number>();
    effectiveOrder.forEach((id, idx) => {
      orderMap.set(id, idx);
    });

    sorted = [...memories].sort((a, b) => {
      const hasA = orderMap.has(a.id);
      const hasB = orderMap.has(b.id);
      if (hasA && hasB) {
        return orderMap.get(a.id)! - orderMap.get(b.id)!;
      }
      if (hasA) return -1;
      if (hasB) return 1;

      const idxA = typeof a.orderIndex === 'number' ? a.orderIndex : 999999;
      const idxB = typeof b.orderIndex === 'number' ? b.orderIndex : 999999;
      if (idxA !== idxB) return idxA - idxB;

      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  } else {
    const hasOrderIndex = memories.some((m) => typeof m.orderIndex === 'number');
    if (hasOrderIndex) {
      sorted = [...memories].sort((a, b) => {
        const idxA = typeof a.orderIndex === 'number' ? a.orderIndex : 999999;
        const idxB = typeof b.orderIndex === 'number' ? b.orderIndex : 999999;
        if (idxA !== idxB) return idxA - idxB;
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
    } else {
      sorted = [...memories].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
  }

  // Ensure every card has synchronized slot positions for both desktop and mobile
  return sorted.map((m, idx) => {
    const { desktopPosition, mobilePosition } = getCanonicalSlotPositions(idx);
    const custom = effectivePositions?.[m.id];
    return {
      ...m,
      orderIndex: idx,
      position: custom?.position || desktopPosition,
      mobilePosition: custom?.mobilePosition || mobilePosition,
    };
  });
}

// ================= CORKBOARD CARD ORDER SYNC =================

export async function fetchCloudCardOrder(settings?: CoupleSettings): Promise<string[] | null> {
  const data = await fetchCloudCardOrderData(settings);
  return data?.order || null;
}

export async function fetchCloudCardOrderData(settings?: CoupleSettings): Promise<CloudCardOrderData | null> {
  const client = getSupabaseClient(settings);
  if (!client) {
    try {
      const localData = localStorage.getItem('pom_corkboard_card_order_data');
      if (localData) return JSON.parse(localData);
      const local = localStorage.getItem('pom_corkboard_card_order');
      return local ? { order: JSON.parse(local), updatedAt: 0 } : null;
    } catch {
      return null;
    }
  }

  try {
    const { data, error } = await client
      .from('couple_memories')
      .select('data')
      .eq('id', 'corkboard_card_order')
      .maybeSingle();

    if (!error && data?.data?.order && Array.isArray(data.data.order)) {
      try {
        localStorage.setItem('pom_corkboard_card_order', JSON.stringify(data.data.order));
        localStorage.setItem('pom_corkboard_card_order_data', JSON.stringify(data.data));
      } catch {}
      return data.data as CloudCardOrderData;
    }

    const localData = localStorage.getItem('pom_corkboard_card_order_data');
    if (localData) return JSON.parse(localData);
    const local = localStorage.getItem('pom_corkboard_card_order');
    return local ? { order: JSON.parse(local), updatedAt: 0 } : null;
  } catch (err) {
    console.warn('Error fetching cloud card order data:', err);
    try {
      const localData = localStorage.getItem('pom_corkboard_card_order_data');
      if (localData) return JSON.parse(localData);
      const local = localStorage.getItem('pom_corkboard_card_order');
      return local ? { order: JSON.parse(local), updatedAt: 0 } : null;
    } catch {
      return null;
    }
  }
}

export async function saveCloudCardOrder(
  order: string[], 
  positionsOrSettings?: Record<string, {
    position?: { x: number; y: number; rotation: number };
    mobilePosition?: { x: number; y: number; rotation: number };
    orderIndex?: number;
  }> | CoupleSettings,
  settings?: CoupleSettings
): Promise<boolean> {
  if (!order || order.length === 0) return false;

  let positions: Record<string, any> | undefined = undefined;
  let effectiveSettings = settings;

  if (positionsOrSettings) {
    if ('supabaseUrl' in positionsOrSettings || 'userName1' in positionsOrSettings) {
      effectiveSettings = positionsOrSettings as CoupleSettings;
    } else {
      positions = positionsOrSettings as Record<string, any>;
    }
  }

  const orderData: CloudCardOrderData = {
    order,
    positions,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem('pom_corkboard_card_order', JSON.stringify(order));
    localStorage.setItem('pom_corkboard_card_order_data', JSON.stringify(orderData));
  } catch {}

  const client = getSupabaseClient(effectiveSettings);
  if (!client) return true;

  try {
    const { error } = await client.from('couple_memories').upsert({
      id: 'corkboard_card_order',
      data: orderData,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch (err) {
    console.warn('Error saving cloud card order:', err);
    return false;
  }
}

export async function fetchCloudMemories(settings?: CoupleSettings): Promise<Memory[] | null> {
  const client = getSupabaseClient(settings);
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('couple_memories')
      .select('data')
      .not('id', 'in', '("bucket_list_global_data","scavenger_hunt_scoreboard","scavenger_hunt_active_game","corkboard_wallpaper","corkboard_card_order","recipes_global_data","couple_settings_global_data")');

    if (error) {
      console.warn('Error fetching memories from Supabase:', error);
      return null;
    }

    if (!data) return [];
    const rawMemories = data.map((row: any) => row.data as Memory);
    const cloudCardOrderData = await fetchCloudCardOrderData(settings);
    return sortMemoriesByCanonicalOrder(rawMemories, cloudCardOrderData?.order, cloudCardOrderData?.positions);
  } catch (err) {
    console.warn('Network exception reading from Supabase:', err);
    return null;
  }
}

export async function saveMemoryToCloud(memory: Memory, settings?: CoupleSettings): Promise<boolean> {
  const client = getSupabaseClient(settings);
  if (!client) return false;

  try {
    const { error } = await client.from('couple_memories').upsert({
      id: memory.id,
      data: memory,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      console.warn('Initial save to Supabase returned error, attempting lightweight retry:', error);
      // If error (such as statement timeout 57014 from massive raw base64 video), retry with lightweight photos
      const hasLargePhotos = memory.photos?.some((p) => p.url && p.url.length > 300000);
      if (hasLargePhotos) {
        const lightweight = {
          ...memory,
          photos: memory.photos.map((p) => {
            if (p.url && p.url.startsWith('data:video/') && p.url.length > 300000) {
              return { ...p, url: '' }; // Omit giant raw base64 video string from Postgres payload
            }
            return p;
          }),
        };
        const { error: retryError } = await client.from('couple_memories').upsert({
          id: memory.id,
          data: lightweight,
          updated_at: new Date().toISOString(),
        });
        if (!retryError) return true;
      }
      return false;
    }
    return true;
  } catch (err) {
    console.error('Network exception saving to Supabase:', err);
    return false;
  }
}

export async function deleteMemoryFromCloud(id: string, settings?: CoupleSettings): Promise<boolean> {
  const client = getSupabaseClient(settings);
  if (!client) return false;

  try {
    const { error } = await client.from('couple_memories').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete memory from Supabase:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Exception deleting from Supabase:', err);
    return false;
  }
}

export async function syncAllMemoriesToCloud(memories: Memory[], settings?: CoupleSettings): Promise<boolean> {
  const client = getSupabaseClient(settings);
  if (!client || memories.length === 0) return false;

  try {
    const indexed = memories.map((m, idx) => ({ ...m, orderIndex: idx }));
    const positionsMap: Record<string, any> = {};
    indexed.forEach((m) => {
      positionsMap[m.id] = {
        position: m.position,
        mobilePosition: m.mobilePosition,
        orderIndex: m.orderIndex,
      };
    });

    // 1. Immediately persist canonical card order & positions (fast, ~1KB, never times out)
    await saveCloudCardOrder(indexed.map((m) => m.id), positionsMap, settings);

    // 2. Persist individual memories sequentially without huge batch statement timeout
    for (const m of indexed) {
      try {
        await client.from('couple_memories').upsert({
          id: m.id,
          data: m,
          updated_at: new Date().toISOString(),
        });
      } catch (rowErr) {
        console.warn(`Non-blocking note on syncing memory ${m.id}:`, rowErr);
      }
    }
    return true;
  } catch (err) {
    console.error('Exception syncing all memories to cloud:', err);
    return false;
  }
}

/**
 * Realtime websocket listener:
 * When either partner adds/edits on their phone, the other phone automatically updates!
 */
export function subscribeToCloudUpdates(
  settings: CoupleSettings,
  onRemoteChange: () => void
): (() => void) | null {
  const client = getSupabaseClient(settings);
  if (!client) return null;

  try {
    const channel = client
      .channel('couple-memories-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'couple_memories' },
        () => {
          onRemoteChange();
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  } catch (err) {
    console.warn('Realtime subscription not available:', err);
    return null;
  }
}

// ================= BUCKET LIST CLOUD SYNC =================

export async function fetchCloudBucketList(settings?: CoupleSettings): Promise<BucketListItem[] | null> {
  const client = getSupabaseClient(settings);
  if (!client) return null;

  try {
    // 1. Try dedicated table first if created
    const { data, error } = await client
      .from('couple_bucket_list')
      .select('data')
      .order('updated_at', { ascending: false });

    if (!error && data && data.length > 0) {
      return data.map((row: any) => row.data as BucketListItem);
    }

    // 2. High-reliability fallback: shared couple_memories table under bucket_list_global_data
    const { data: fallbackRow, error: fallbackError } = await client
      .from('couple_memories')
      .select('data')
      .eq('id', 'bucket_list_global_data')
      .maybeSingle();

    if (!fallbackError && fallbackRow?.data?.items && Array.isArray(fallbackRow.data.items)) {
      return fallbackRow.data.items as BucketListItem[];
    }

    return null;
  } catch (err) {
    console.warn('Error fetching bucket list from cloud:', err);
    return null;
  }
}

export async function saveBucketListItemToCloud(item: BucketListItem, settings?: CoupleSettings): Promise<boolean> {
  const client = getSupabaseClient(settings);
  if (!client) return false;

  try {
    // 1. Try dedicated table first
    const { error } = await client.from('couple_bucket_list').upsert({
      id: item.id,
      data: item,
      updated_at: new Date().toISOString(),
    });

    if (!error) return true;

    // 2. Fallback to shared couple_memories table
    const currentList = (await fetchCloudBucketList(settings)) || [];
    const exists = currentList.some((b) => b.id === item.id);
    const updatedList = exists
      ? currentList.map((b) => (b.id === item.id ? item : b))
      : [item, ...currentList];

    const { error: fallbackError } = await client.from('couple_memories').upsert({
      id: 'bucket_list_global_data',
      data: { items: updatedList },
      updated_at: new Date().toISOString(),
    });

    return !fallbackError;
  } catch (err) {
    console.warn('Error saving bucket list item to cloud:', err);
    return false;
  }
}

export async function deleteBucketListItemFromCloud(id: string, settings?: CoupleSettings): Promise<boolean> {
  const client = getSupabaseClient(settings);
  if (!client) return false;

  try {
    // 1. Try dedicated table
    await client.from('couple_bucket_list').delete().eq('id', id);

    // 2. Also remove from fallback couple_memories table
    const currentList = (await fetchCloudBucketList(settings)) || [];
    const filtered = currentList.filter((b) => b.id !== id);

    const { error: fallbackError } = await client.from('couple_memories').upsert({
      id: 'bucket_list_global_data',
      data: { items: filtered },
      updated_at: new Date().toISOString(),
    });

    return !fallbackError;
  } catch (err) {
    console.warn('Error deleting bucket list item from cloud:', err);
    return false;
  }
}

export async function syncAllBucketListToCloud(items: BucketListItem[], settings?: CoupleSettings): Promise<boolean> {
  const client = getSupabaseClient(settings);
  if (!client || items.length === 0) return false;

  try {
    // 1. Try dedicated table
    const rows = items.map((item) => ({
      id: item.id,
      data: item,
      updated_at: new Date().toISOString(),
    }));

    const { error } = await client.from('couple_bucket_list').upsert(rows);
    if (!error) return true;

    // 2. Fallback to shared couple_memories table
    const { error: fallbackError } = await client.from('couple_memories').upsert({
      id: 'bucket_list_global_data',
      data: { items },
      updated_at: new Date().toISOString(),
    });

    return !fallbackError;
  } catch (err) {
    console.warn('Exception syncing bucket list to cloud:', err);
    return false;
  }
}

// ================= CORKBOARD WALLPAPER CLOUD SYNC =================

export async function fetchCloudWallpaper(settings?: CoupleSettings): Promise<string | null> {
  const client = getSupabaseClient(settings);
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('couple_memories')
      .select('data')
      .eq('id', 'corkboard_wallpaper')
      .maybeSingle();

    if (!error && data?.data?.wallpaperId) {
      return data.data.wallpaperId as string;
    }
    return null;
  } catch (err) {
    console.warn('Error fetching cloud wallpaper:', err);
    return null;
  }
}

export async function saveCloudWallpaper(wallpaperId: string, settings?: CoupleSettings): Promise<boolean> {
  try {
    localStorage.setItem('pom_corkboard_wallpaper', wallpaperId);
  } catch (err) {
    // ignore
  }

  const client = getSupabaseClient(settings);
  if (!client) return true;

  try {
    const { error } = await client.from('couple_memories').upsert({
      id: 'corkboard_wallpaper',
      data: { wallpaperId, updatedAt: Date.now() },
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch (err) {
    console.warn('Error saving cloud wallpaper:', err);
    return false;
  }
}

// ================= COUPLE SETTINGS CLOUD SYNC =================

export async function fetchCloudSettings(settings?: CoupleSettings): Promise<Partial<CoupleSettings> | null> {
  const client = getSupabaseClient(settings);
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('couple_memories')
      .select('data')
      .eq('id', 'couple_settings_global_data')
      .maybeSingle();

    if (!error && data?.data && typeof data.data === 'object') {
      return data.data as Partial<CoupleSettings>;
    }
    return null;
  } catch (err) {
    console.warn('Error fetching cloud settings:', err);
    return null;
  }
}

export async function saveCloudSettings(settings: CoupleSettings): Promise<boolean> {
  const client = getSupabaseClient(settings);
  if (!client) return false;

  // Never upload plaintext legacy passcode; only persist hashed passphrase + config
  const { passcode: _omitPlaintext, ...safeSettings } = settings;
  try {
    const { error } = await client.from('couple_memories').upsert({
      id: 'couple_settings_global_data',
      data: { ...safeSettings, updatedAt: Date.now() },
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch (err) {
    console.warn('Error saving cloud settings:', err);
    return false;
  }
}

