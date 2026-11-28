import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { liveQuery } from 'dexie';
import db from '../services/db';
import { initializeSeedData } from '../services/seedService';
import { getActiveRecords } from '../services/storageService';

const EMPTY_DATA = {
  sellers: [],
  units: [],
  products: [],
  companies: [],
  categories: [],
  purchaseBills: [],
  billItems: [],
  priceHistory: [],
};

function sortSellers(rows = []) {
  return [...rows].sort((a, b) => {
    if (a.is_cash_default && !b.is_cash_default) return -1;
    if (!a.is_cash_default && b.is_cash_default) return 1;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}

function sortByName(rows = []) {
  return [...rows].sort((a, b) =>
    String(a.name || '').localeCompare(String(b.name || ''))
  );
}

function sortProducts(rows = []) {
  return [...rows].sort((a, b) =>
    String(a.name || a.product_id || '').localeCompare(
      String(b.name || b.product_id || '')
    )
  );
}

function sortNewestByBillDate(rows = []) {
  return [...rows].sort((a, b) => {
    const dateDiff = String(b.bill_date || '').localeCompare(String(a.bill_date || ''));
    if (dateDiff !== 0) return dateDiff;
    return String(b.updated_at || '').localeCompare(String(a.updated_at || ''));
  });
}

async function fetchAllActiveData() {
  const [
    sellers,
    units,
    products,
    companies,
    categories,
    purchaseBills,
    billItems,
    priceHistory,
  ] = await Promise.all([
    getActiveRecords('sellers'),
    getActiveRecords('units'),
    getActiveRecords('products'),
    getActiveRecords('companies'),
    getActiveRecords('categories'),
    getActiveRecords('purchase_bills'),
    getActiveRecords('bill_items'),
    getActiveRecords('product_price_history'),
  ]);

  return {
    sellers: sortSellers(sellers),
    units,
    products: sortProducts(products),
    companies: sortByName(companies),
    categories: sortByName(categories),
    purchaseBills: sortNewestByBillDate(purchaseBills),
    billItems,
    priceHistory: sortNewestByBillDate(priceHistory),
  };
}

const AppDataContext = createContext({
  ...EMPTY_DATA,
  isReady: false,
  hydrationError: null,
  refreshData: async () => {},
  retryHydration: async () => {},
});

export function AppDataProvider({ children }) {
  const [data, setData] = useState(EMPTY_DATA);
  const [isReady, setIsReady] = useState(false);
  const [hydrationError, setHydrationError] = useState(null);

  const refreshData = useCallback(async () => {
    const next = await fetchAllActiveData();
    setData(next);
    return next;
  }, []);

  const hydrate = useCallback(async () => {
    setHydrationError(null);
    try {
      await initializeSeedData();
      await refreshData();
      setIsReady(true);
    } catch (error) {
      setHydrationError(error);
      setIsReady(true);
    }
  }, [refreshData]);

  useEffect(() => {
    let active = true;
    let subscription = null;

    const start = async () => {
      try {
        await initializeSeedData();
        const initial = await fetchAllActiveData();
        if (!active) return;
        setData(initial);
        setHydrationError(null);
        setIsReady(true);

        subscription = liveQuery(() => fetchAllActiveData()).subscribe({
          next: (snapshot) => {
            if (active) setData(snapshot);
          },
          error: (err) => {
            if (active) setHydrationError(err);
          },
        });
      } catch (error) {
        if (!active) return;
        setHydrationError(error);
        setIsReady(true);
      }
    };

    void start();

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      ...data,
      isReady,
      hydrationError,
      refreshData,
      retryHydration: hydrate,
    }),
    [data, isReady, hydrationError, refreshData, hydrate]
  );

  return (
    <AppDataContext.Provider value={value}>
      {children}
    </AppDataContext.Provider>
  );
}

export function useAppData() {
  return useContext(AppDataContext);
}

export { db };
export default AppDataContext;
