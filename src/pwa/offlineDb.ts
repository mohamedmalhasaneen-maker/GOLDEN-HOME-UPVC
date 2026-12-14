import { Profile, Addon, SavedQuote, SavedCustomer, CustomerInfo, QuoteItem, ActiveMainTab, WpcDoorItem, WpcPricingConfig, QuoteSystem, SystemStep } from '../types';
import { PROFILES, ADDONS, GLASS_TYPES, OPENING_TYPES, DEFAULT_WPC_PRICING } from '../constants';

const DB_NAME = 'goldenhome_db';
const DB_VERSION = 1;

export const STORES = {
  CATALOG: 'catalog',
  QUOTES: 'quotes',
  CUSTOMERS: 'customers',
  SETTINGS: 'settings',
  OFFLINE_QUEUE: 'offlineQueue',
  ASSETS_CACHE: 'assetsCache',
} as const;

export interface OfflineQueueItem {
  opId: string;
  dedupeKey: string;
  entity: 'quote' | 'customer';
  action: 'upsert' | 'delete';
  entityId: string;
  payload: any;
  createdAt: number;
  retries: number;
  lastError?: string;
  status: 'pending' | 'syncing' | 'failed';
}

export interface DraftQuoteState {
  customer: CustomerInfo;
  wpcCustomer?: CustomerInfo;
  items: QuoteItem[];
  wpcDoors?: WpcDoorItem[];
  upvcQuoteNumber?: string;
  wpcQuoteNumber?: string;
  upvcQuoteSeq?: number;
  wpcQuoteSeq?: number;
  activeSystem?: QuoteSystem;
  upvcStep?: SystemStep;
  wpcStep?: SystemStep;
  activeMainTab?: ActiveMainTab;
  updatedAt: number;
}

export interface CachedAssetRecord {
  key: string;
  dataUrl: string;
  sizeBytes: number;
  updatedAt: number;
  pinned?: boolean;
}

const MAX_ASSETS_CACHE_BYTES = 8 * 1024 * 1024; // 8 MB soft budget for cached image blobs

let dbPromise: Promise<IDBDatabase | null> | null = null;

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

export function openOfflineDb(): Promise<IDBDatabase | null> {
  if (!isIndexedDbAvailable()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(STORES.CATALOG)) {
          db.createObjectStore(STORES.CATALOG, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORES.QUOTES)) {
          db.createObjectStore(STORES.QUOTES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORES.CUSTOMERS)) {
          const custStore = db.createObjectStore(STORES.CUSTOMERS, { keyPath: 'id' });
          custStore.createIndex('phone', 'phone', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.SETTINGS)) {
          db.createObjectStore(STORES.SETTINGS, { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains(STORES.OFFLINE_QUEUE)) {
          const queueStore = db.createObjectStore(STORES.OFFLINE_QUEUE, { keyPath: 'opId' });
          queueStore.createIndex('dedupeKey', 'dedupeKey', { unique: false });
          queueStore.createIndex('createdAt', 'createdAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORES.ASSETS_CACHE)) {
          db.createObjectStore(STORES.ASSETS_CACHE, { keyPath: 'key' });
        }
      };

      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };

      request.onerror = () => {
        console.warn('[OfflineDB] Failed to open IndexedDB:', request.error);
        dbPromise = null;
        resolve(null);
      };

      request.onblocked = () => {
        console.warn('[OfflineDB] IndexedDB open blocked');
        resolve(null);
      };
    } catch (err) {
      console.warn('[OfflineDB] Exception opening IndexedDB:', err);
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function runTx<T>(
  storeName: string,
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T | null> {
  return openOfflineDb().then((db) => {
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = action(store);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => {
          console.warn(`[OfflineDB] Error in store ${storeName}:`, req.error);
          resolve(null);
        };
      } catch (err) {
        console.warn(`[OfflineDB] Transaction error in store ${storeName}:`, err);
        resolve(null);
      }
    });
  });
}

function getAllFromStore<T>(storeName: string): Promise<T[]> {
  return openOfflineDb().then((db) => {
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  });
}

// ---------------- Security Guard ----------------
// Strictly ensure sensitive secrets/passwords/tokens are NEVER stored in IndexedDB
const FORBIDDEN_SETTING_KEYS = ['password', 'pin', 'secret', 'token', 'api_key', 'apikey', 'dev_authorized'];

function isSafeSettingKey(key: string): boolean {
  const lower = key.toLowerCase();
  return !FORBIDDEN_SETTING_KEYS.some((bad) => lower.includes(bad));
}

// ---------------- Settings & Draft ----------------
export async function getSetting<T>(key: string): Promise<T | null> {
  if (!isSafeSettingKey(key)) return null;
  const record = await runTx<{ key: string; value: T }>(STORES.SETTINGS, 'readonly', (s) => s.get(key));
  return record ? record.value : null;
}

export async function setSetting<T>(key: string, value: T): Promise<void> {
  if (!isSafeSettingKey(key)) return;
  await runTx(STORES.SETTINGS, 'readwrite', (s) => s.put({ key, value, updatedAt: Date.now() }));
}

export async function saveDraftQuoteState(draft: DraftQuoteState): Promise<void> {
  await setSetting('draft_quote_state', draft);
}

export async function loadDraftQuoteState(): Promise<DraftQuoteState | null> {
  return getSetting<DraftQuoteState>('draft_quote_state');
}

export async function saveWpcPricingToDb(pricing: WpcPricingConfig): Promise<void> {
  await setSetting('wpc_pricing_config', pricing);
}

export async function loadWpcPricingFromDb(): Promise<WpcPricingConfig> {
  const saved = await getSetting<Partial<WpcPricingConfig>>('wpc_pricing_config');
  return saved ? { ...DEFAULT_WPC_PRICING, ...saved } : DEFAULT_WPC_PRICING;
}

// ---------------- Catalog (Products / Profiles / Addons) ----------------
export async function seedCatalogToDb(
  profiles: Record<string, Profile>,
  addons: Record<string, Addon>
): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORES.CATALOG, 'readwrite');
      const store = tx.objectStore(STORES.CATALOG);
      store.put({ key: 'profiles', value: profiles, updatedAt: Date.now() });
      store.put({ key: 'addons', value: addons, updatedAt: Date.now() });
      store.put({ key: 'glassTypes', value: GLASS_TYPES, updatedAt: Date.now() });
      store.put({ key: 'openingTypes', value: OPENING_TYPES, updatedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function loadCatalogFromDb(): Promise<{
  profiles: Record<string, Profile>;
  addons: Record<string, Addon>;
}> {
  const [pRec, aRec] = await Promise.all([
    runTx<{ key: string; value: Record<string, Profile> }>(STORES.CATALOG, 'readonly', (s) => s.get('profiles')),
    runTx<{ key: string; value: Record<string, Addon> }>(STORES.CATALOG, 'readonly', (s) => s.get('addons')),
  ]);
  return {
    profiles: pRec?.value || PROFILES,
    addons: aRec?.value ? { ...ADDONS, ...aRec.value } : ADDONS,
  };
}

// ---------------- Quotes ----------------
export async function getAllQuotesFromDb(): Promise<SavedQuote[]> {
  const list = await getAllFromStore<SavedQuote & { _savedAt?: number }>(STORES.QUOTES);
  return list.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
}

export async function upsertQuoteInDb(quote: SavedQuote): Promise<void> {
  await runTx(STORES.QUOTES, 'readwrite', (s) => s.put({ ...quote, _savedAt: Date.now() }));
}

export async function replaceAllQuotesInDb(quotes: SavedQuote[]): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORES.QUOTES, 'readwrite');
      const store = tx.objectStore(STORES.QUOTES);
      store.clear();
      quotes.forEach((q) => {
        store.put({ ...q, _savedAt: Date.now() });
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteQuoteInDb(id: string): Promise<void> {
  await runTx(STORES.QUOTES, 'readwrite', (s) => s.delete(id));
}

// ---------------- Customers ----------------
export async function getAllCustomersFromDb(): Promise<SavedCustomer[]> {
  const list = await getAllFromStore<SavedCustomer>(STORES.CUSTOMERS);
  return list.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
}

export async function upsertCustomerInDb(customer: SavedCustomer): Promise<void> {
  await runTx(STORES.CUSTOMERS, 'readwrite', (s) => s.put(customer));
}

export async function replaceAllCustomersInDb(customers: SavedCustomer[]): Promise<void> {
  const db = await openOfflineDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORES.CUSTOMERS, 'readwrite');
      const store = tx.objectStore(STORES.CUSTOMERS);
      store.clear();
      customers.forEach((c) => {
        store.put(c);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function deleteCustomerInDb(id: string): Promise<void> {
  await runTx(STORES.CUSTOMERS, 'readwrite', (s) => s.delete(id));
}

// ---------------- Offline Sync Queue ----------------
export async function getOfflineQueue(): Promise<OfflineQueueItem[]> {
  const items = await getAllFromStore<OfflineQueueItem>(STORES.OFFLINE_QUEUE);
  return items.sort((a, b) => a.createdAt - b.createdAt);
}

export async function enqueueOfflineOperation(
  op: Omit<OfflineQueueItem, 'opId' | 'createdAt' | 'retries' | 'status'>
): Promise<OfflineQueueItem> {
  const existingQueue = await getOfflineQueue();
  // Deduplicate/collapse pending edits targeting the exact same entity+action
  const existing = existingQueue.find(
    (item) => item.dedupeKey === op.dedupeKey && item.status !== 'syncing'
  );

  const item: OfflineQueueItem = {
    ...op,
    opId: existing?.opId || `op_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    createdAt: existing?.createdAt || Date.now(),
    retries: existing?.retries || 0,
    status: 'pending',
  };

  await runTx(STORES.OFFLINE_QUEUE, 'readwrite', (s) => s.put(item));
  return item;
}

export async function updateOfflineQueueItem(item: OfflineQueueItem): Promise<void> {
  await runTx(STORES.OFFLINE_QUEUE, 'readwrite', (s) => s.put(item));
}

export async function removeOfflineQueueItem(opId: string): Promise<void> {
  await runTx(STORES.OFFLINE_QUEUE, 'readwrite', (s) => s.delete(opId));
}

// ---------------- Cached Image Assets (with Quota Protection) ----------------
export async function saveCachedImageAsset(key: string, dataUrl: string, pinned = false): Promise<void> {
  const sizeBytes = dataUrl.length;
  const allAssets = await getAllFromStore<CachedAssetRecord>(STORES.ASSETS_CACHE);
  let totalBytes = allAssets.reduce((sum, a) => sum + (a.sizeBytes || 0), 0);

  // Evict oldest non-pinned cached images if size exceeds budget
  if (totalBytes + sizeBytes > MAX_ASSETS_CACHE_BYTES) {
    const evictable = allAssets
      .filter((a) => !a.pinned && a.key !== key)
      .sort((a, b) => a.updatedAt - b.updatedAt);

    for (const candidate of evictable) {
      if (totalBytes + sizeBytes <= MAX_ASSETS_CACHE_BYTES) break;
      await runTx(STORES.ASSETS_CACHE, 'readwrite', (s) => s.delete(candidate.key));
      totalBytes -= candidate.sizeBytes || 0;
    }
  }

  await runTx(STORES.ASSETS_CACHE, 'readwrite', (s) =>
    s.put({
      key,
      dataUrl,
      sizeBytes,
      updatedAt: Date.now(),
      pinned,
    } satisfies CachedAssetRecord)
  );
}

export async function getCachedImageAsset(key: string): Promise<string | null> {
  const record = await runTx<CachedAssetRecord>(STORES.ASSETS_CACHE, 'readonly', (s) => s.get(key));
  return record?.dataUrl || null;
}

export async function warmCoreBrandAssets(logoSrc: string): Promise<void> {
  try {
    const existing = await getCachedImageAsset('brand_logo');
    if (existing) return;
    if (logoSrc.startsWith('data:')) {
      await saveCachedImageAsset('brand_logo', logoSrc, true);
      return;
    }
    const resp = await fetch(logoSrc);
    if (!resp.ok) return;
    const blob = await resp.blob();
    const reader = new FileReader();
    const dataUrl = await new Promise<string | null>((resolve) => {
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
    if (dataUrl) {
      await saveCachedImageAsset('brand_logo', dataUrl, true);
    }
  } catch {
    // Non-critical offline warm skip
  }
}

// ---------------- Initial Migration from localStorage ----------------
export async function initializeAndMigrateStorage(): Promise<{
  quotes: SavedQuote[];
  customers: SavedCustomer[];
  profiles: Record<string, Profile>;
  addons: Record<string, Addon>;
  theme: 'light' | 'dark';
  draft: DraftQuoteState | null;
  queueCount: number;
}> {
  await openOfflineDb();

  let [quotes, customers, catalog, savedTheme, draft, queue] = await Promise.all([
    getAllQuotesFromDb(),
    getAllCustomersFromDb(),
    loadCatalogFromDb(),
    getSetting<'light' | 'dark'>('theme'),
    loadDraftQuoteState(),
    getOfflineQueue(),
  ]);

  // Migrate legacy localStorage data if IndexedDB is freshly created
  try {
    if (quotes.length === 0) {
      const lsQuotes = localStorage.getItem('goldenhome_saved_quotes');
      if (lsQuotes) {
        const parsed = JSON.parse(lsQuotes);
        if (Array.isArray(parsed) && parsed.length > 0) {
          quotes = parsed;
          await replaceAllQuotesInDb(parsed);
        }
      }
    }

    if (customers.length === 0) {
      const lsCust = localStorage.getItem('goldenhome_saved_customers');
      if (lsCust) {
        const parsed = JSON.parse(lsCust);
        if (Array.isArray(parsed) && parsed.length > 0) {
          customers = parsed;
          await replaceAllCustomersInDb(parsed);
        }
      }
    }

    const lsProfiles = localStorage.getItem('goldenhome_custom_profiles');
    const lsAddons = localStorage.getItem('goldenhome_custom_addons');
    const customProfiles = lsProfiles ? JSON.parse(lsProfiles) : catalog.profiles;
    const customAddons = lsAddons ? { ...ADDONS, ...JSON.parse(lsAddons) } : catalog.addons;
    await seedCatalogToDb(customProfiles, customAddons);
    catalog = { profiles: customProfiles, addons: customAddons };

    if (!savedTheme) {
      const lsTheme = localStorage.getItem('goldenhome_theme');
      savedTheme = lsTheme === 'dark' ? 'dark' : 'light';
      await setSetting('theme', savedTheme);
    }

    // Security cleanup: ensure any stale auth marker is scrubbed
    localStorage.removeItem('goldenhome_dev_authorized');
  } catch (err) {
    console.warn('[OfflineDB] Migration fallback:', err);
  }

  return {
    quotes,
    customers,
    profiles: catalog.profiles,
    addons: catalog.addons,
    theme: savedTheme || 'light',
    draft,
    queueCount: queue.length,
  };
}
