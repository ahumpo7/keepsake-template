import type { Memory, CoupleSettings, Milestone, BucketListItem } from '../types';

const DB_NAME = 'PicturesOfMe_Database_v1';
const DB_VERSION = 2;

const STORES = {
  MEMORIES: 'memories',
  SETTINGS: 'settings',
  MILESTONES: 'milestones',
  BUCKET_LIST: 'bucket_list',
};

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB not supported in this environment'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORES.MEMORIES)) {
        db.createObjectStore(STORES.MEMORIES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
        db.createObjectStore(STORES.SETTINGS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.MILESTONES)) {
        db.createObjectStore(STORES.MILESTONES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.BUCKET_LIST)) {
        db.createObjectStore(STORES.BUCKET_LIST, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      reject(request.error);
    };
  });
}

// ================= MEMORIES =================

export async function getMemoriesFromIndexedDB(): Promise<Memory[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.MEMORIES, 'readonly');
      const store = tx.objectStore(STORES.MEMORIES);
      const req = store.getAll();

      req.onsuccess = () => {
        resolve(req.result || []);
      };
      req.onerror = () => {
        console.error('Error fetching memories from IndexedDB:', req.error);
        resolve([]);
      };
    });
  } catch (err) {
    console.error('Failed to open IndexedDB for reading memories:', err);
    return [];
  }
}

export async function saveMemoriesToIndexedDB(memories: Memory[]): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.MEMORIES, 'readwrite');
      const store = tx.objectStore(STORES.MEMORIES);

      // Clear existing records and re-insert all
      store.clear();
      memories.forEach((mem) => {
        store.put(mem);
      });

      tx.oncomplete = () => {
        resolve(true);
      };
      tx.onerror = () => {
        console.error('IndexedDB transaction error saving memories:', tx.error);
        resolve(false);
      };
    });
  } catch (err) {
    console.error('Failed to open IndexedDB for saving memories:', err);
    return false;
  }
}

// ================= SETTINGS =================

export async function getSettingsFromIndexedDB(): Promise<CoupleSettings | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.SETTINGS, 'readonly');
      const store = tx.objectStore(STORES.SETTINGS);
      const req = store.get('current_settings');

      req.onsuccess = () => {
        if (req.result && req.result.data) {
          resolve(req.result.data);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        resolve(null);
      };
    });
  } catch (err) {
    return null;
  }
}

export async function saveSettingsToIndexedDB(settings: CoupleSettings): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.SETTINGS, 'readwrite');
      const store = tx.objectStore(STORES.SETTINGS);
      store.put({ id: 'current_settings', data: settings });

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (err) {
    return false;
  }
}

// ================= MILESTONES =================

export async function getMilestonesFromIndexedDB(): Promise<Milestone[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.MILESTONES, 'readonly');
      const store = tx.objectStore(STORES.MILESTONES);
      const req = store.getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch (err) {
    return [];
  }
}

export async function saveMilestonesToIndexedDB(milestones: Milestone[]): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.MILESTONES, 'readwrite');
      const store = tx.objectStore(STORES.MILESTONES);

      store.clear();
      milestones.forEach((m) => store.put(m));

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (err) {
    return false;
  }
}

// ================= BUCKET LIST =================

export async function getBucketListFromIndexedDB(): Promise<BucketListItem[]> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.BUCKET_LIST, 'readonly');
      const store = tx.objectStore(STORES.BUCKET_LIST);
      const req = store.getAll();

      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => resolve([]);
    });
  } catch (err) {
    return [];
  }
}

export async function saveBucketListToIndexedDB(items: BucketListItem[]): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.BUCKET_LIST, 'readwrite');
      const store = tx.objectStore(STORES.BUCKET_LIST);

      store.clear();
      items.forEach((item) => store.put(item));

      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (err) {
    return false;
  }
}
