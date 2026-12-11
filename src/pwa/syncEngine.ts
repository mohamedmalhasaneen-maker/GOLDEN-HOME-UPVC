import { useEffect, useState } from 'react';
import {
  saveQuoteToCloud,
  deleteQuoteFromCloud,
  saveCustomerToCloud,
  deleteCustomerFromCloud,
  normalizePhoneNumber,
} from '../firebase';
import { SavedCustomer, SavedQuote } from '../types';
import {
  enqueueOfflineOperation,
  getOfflineQueue,
  OfflineQueueItem,
  removeOfflineQueueItem,
  setSetting,
  updateOfflineQueueItem,
} from './offlineDb';

export type SyncProgressState = 'idle' | 'syncing' | 'success' | 'error';

export interface SyncStatusSnapshot {
  isOnline: boolean;
  pendingCount: number;
  syncState: SyncProgressState;
  lastSyncedAt: number | null;
  statusMessage: string | null;
  queuedEntityIds: string[];
}

const listeners = new Set<(snapshot: SyncStatusSnapshot) => void>();

let currentSnapshot: SyncStatusSnapshot = {
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  pendingCount: 0,
  syncState: 'idle',
  lastSyncedAt: null,
  statusMessage: null,
  queuedEntityIds: [],
};

let activeSyncPromise: Promise<void> | null = null;
let initialized = false;
let noticeTimeout: ReturnType<typeof setTimeout> | null = null;

function notifyListeners() {
  listeners.forEach((cb) => cb({ ...currentSnapshot }));
}

function updateSnapshot(partial: Partial<SyncStatusSnapshot>) {
  currentSnapshot = { ...currentSnapshot, ...partial };
  notifyListeners();
}

function showTemporaryNotice(message: string, durationMs = 4500) {
  if (noticeTimeout) clearTimeout(noticeTimeout);
  updateSnapshot({ statusMessage: message });
  noticeTimeout = setTimeout(() => {
    updateSnapshot({
      statusMessage: null,
      syncState: currentSnapshot.syncState === 'success' ? 'idle' : currentSnapshot.syncState,
    });
  }, durationMs);
}

export async function refreshQueueMetrics(): Promise<OfflineQueueItem[]> {
  const queue = await getOfflineQueue();
  updateSnapshot({
    pendingCount: queue.length,
    queuedEntityIds: queue.map((q) => q.entityId),
  });
  return queue;
}

async function executeQueueItem(item: OfflineQueueItem): Promise<void> {
  if (item.entity === 'quote') {
    if (item.action === 'upsert') {
      const quote = item.payload as SavedQuote;
      await saveQuoteToCloud(quote);
      // Mirror to backend API if available (non-fatal if standalone static host)
      try {
        await fetch('/api/quotes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': item.opId,
          },
          body: JSON.stringify(quote),
        });
      } catch {
        // Firestore already persisted cloud record
      }
      return;
    }

    if (item.action === 'delete') {
      await deleteQuoteFromCloud(item.entityId);
      try {
        await fetch(`/api/quotes/${item.entityId}`, { method: 'DELETE' });
      } catch {
        // Firestore already persisted delete
      }
      return;
    }
  }

  if (item.entity === 'customer') {
    if (item.action === 'upsert') {
      const customerPayload = item.payload as SavedCustomer;
      const saved = await saveCustomerToCloud(customerPayload);
      try {
        await fetch('/api/customers', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Idempotency-Key': item.opId,
          },
          body: JSON.stringify(saved),
        });
      } catch {
        // Firestore already persisted customer
      }
      return;
    }

    if (item.action === 'delete') {
      await deleteCustomerFromCloud(item.entityId);
      try {
        await fetch(`/api/customers/${item.entityId}`, { method: 'DELETE' });
      } catch {
        // Firestore already deleted
      }
      return;
    }
  }
}

export async function processOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    updateSnapshot({ isOnline: false });
    const queue = await refreshQueueMetrics();
    return { synced: 0, remaining: queue.length };
  }

  if (activeSyncPromise) {
    await activeSyncPromise;
    return { synced: 0, remaining: currentSnapshot.pendingCount };
  }

  let syncedCount = 0;

  activeSyncPromise = (async () => {
    const queue = await refreshQueueMetrics();
    if (queue.length === 0) return;

    updateSnapshot({
      syncState: 'syncing',
      statusMessage: `جاري مزامنة ${queue.length} عملية محفوظة...`,
    });

    for (const item of queue) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        updateSnapshot({ isOnline: false, syncState: 'idle' });
        break;
      }

      try {
        await updateOfflineQueueItem({ ...item, status: 'syncing' });
        await executeQueueItem(item);
        await removeOfflineQueueItem(item.opId);
        syncedCount++;
      } catch (err: any) {
        const message = err?.message || 'فشل مؤقت أثناء الاتصال بالسحابة';
        await updateOfflineQueueItem({
          ...item,
          status: 'failed',
          retries: (item.retries || 0) + 1,
          lastError: message,
        });
        updateSnapshot({
          syncState: 'error',
        });
      }
    }

    const remaining = await refreshQueueMetrics();
    if (remaining.length === 0 && syncedCount > 0) {
      const now = Date.now();
      await setSetting('last_synced_at', now);
      updateSnapshot({
        syncState: 'success',
        lastSyncedAt: now,
      });
      showTemporaryNotice(`تمت مزامنة ${syncedCount} عملية بنجاح ✅`);
    } else if (remaining.length > 0 && currentSnapshot.isOnline) {
      updateSnapshot({ syncState: 'error' });
      showTemporaryNotice(`لا تزال ${remaining.length} عملية بانتظار إتمام المزامنة`, 5000);
    } else {
      updateSnapshot({ syncState: 'idle', statusMessage: null });
    }
  })();

  try {
    await activeSyncPromise;
  } finally {
    activeSyncPromise = null;
  }

  return { synced: syncedCount, remaining: currentSnapshot.pendingCount };
}

export async function queueQuoteUpsert(quote: SavedQuote): Promise<void> {
  await enqueueOfflineOperation({
    dedupeKey: `quote:upsert:${quote.id}`,
    entity: 'quote',
    action: 'upsert',
    entityId: quote.id,
    payload: quote,
  });
  await refreshQueueMetrics();

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    // Attempt immediate background sync without blocking UI responsiveness
    void processOfflineQueue();
  }
}

export async function queueQuoteDelete(quoteId: string): Promise<void> {
  await enqueueOfflineOperation({
    dedupeKey: `quote:delete:${quoteId}`,
    entity: 'quote',
    action: 'delete',
    entityId: quoteId,
    payload: { id: quoteId },
  });
  await refreshQueueMetrics();

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    void processOfflineQueue();
  }
}

export function buildDeterministicCustomerRecord(data: {
  id?: string;
  name: string;
  phone: string;
  address?: string;
  notes?: string;
}): SavedCustomer {
  const trimmedName = data.name.trim();
  const rawPhone = (data.phone || '').trim();
  const cleanDigits = normalizePhoneNumber(rawPhone);
  const customerId =
    cleanDigits.length >= 7
      ? `cust_${cleanDigits}`
      : data.id && !data.id.startsWith('cust_name_')
      ? data.id
      : `cust_name_${encodeURIComponent(trimmedName.toLowerCase().replace(/\s+/g, '_')).slice(0, 30)}`;
  const nowIso = new Date().toISOString();
  return {
    id: customerId,
    name: trimmedName,
    phone: cleanDigits || rawPhone,
    address: (data.address || '').trim(),
    notes: (data.notes || '').trim(),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function queueCustomerUpsert(customer: SavedCustomer): Promise<void> {
  await enqueueOfflineOperation({
    dedupeKey: `customer:upsert:${customer.id}`,
    entity: 'customer',
    action: 'upsert',
    entityId: customer.id,
    payload: customer,
  });
  await refreshQueueMetrics();

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    void processOfflineQueue();
  }
}

export async function queueCustomerDelete(customerId: string): Promise<void> {
  await enqueueOfflineOperation({
    dedupeKey: `customer:delete:${customerId}`,
    entity: 'customer',
    action: 'delete',
    entityId: customerId,
    payload: { id: customerId },
  });
  await refreshQueueMetrics();

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    void processOfflineQueue();
  }
}

export function initSyncListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const handleOnline = () => {
    updateSnapshot({ isOnline: true });
    void processOfflineQueue();
  };

  const handleOffline = () => {
    updateSnapshot({
      isOnline: false,
      syncState: 'idle',
      statusMessage: null,
    });
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  // Sync queued items when returning to app tab if online
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && navigator.onLine) {
      void processOfflineQueue();
    }
  });

  // Initial queue hydrate & automatic flush if online
  void refreshQueueMetrics().then((queue) => {
    if (navigator.onLine && queue.length > 0) {
      void processOfflineQueue();
    }
  });
}

export function useOfflineSyncState(): SyncStatusSnapshot & { triggerManualSync: () => Promise<void> } {
  const [state, setState] = useState<SyncStatusSnapshot>(currentSnapshot);

  useEffect(() => {
    initSyncListeners();
    listeners.add(setState);
    setState({ ...currentSnapshot });
    return () => {
      listeners.delete(setState);
    };
  }, []);

  const triggerManualSync = async () => {
    await processOfflineQueue();
  };

  return { ...state, triggerManualSync };
}
