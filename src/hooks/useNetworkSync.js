import { useCallback, useEffect, useState } from 'react';
import { liveQuery } from 'dexie';
import db from '../services/db';

const SYNCABLE_TABLES = [
  'sellers',
  'units',
  'products',
  'companies',
  'categories',
  'purchase_bills',
  'bill_items',
  'product_price_history',
  'bill_attachments',
  'app_settings',
];

async function countUnsyncedRecords() {
  const counts = await Promise.all(
    SYNCABLE_TABLES.map((tableName) =>
      db.table(tableName).filter((record) => record.synced === false).count()
    )
  );
  return counts.reduce((sum, count) => sum + count, 0);
}

export function useNetworkSync() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing] = useState(false);
  const [lastSyncedAt] = useState(null);
  const [syncError] = useState(null);

  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await countUnsyncedRecords();
      setPendingCount(count);
      return count;
    } catch {
      return 0;
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    let active = true;

    const subscription = liveQuery(() => countUnsyncedRecords()).subscribe({
      next: (count) => {
        if (active) setPendingCount(count);
      },
      error: () => {
        if (active) setPendingCount(0);
      },
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return {
    isOnline,
    pendingCount,
    isSyncing,
    lastSyncedAt,
    syncError,
    refreshPendingCount,
  };
}

export default useNetworkSync;
