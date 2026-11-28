import Dexie from 'dexie';

export const db = new Dexie('ShopTrackerDB');

db.version(1).stores({
  sellers: '&id, name, gstin, updated_at, synced, is_deleted',
  units: '&id, &symbol, name, updated_at, synced, is_deleted',
  products: '&id, &product_id, name, company_id, category_id, updated_at, synced, is_deleted',
  companies: '&id, name, updated_at, synced, is_deleted',
  categories: '&id, name, updated_at, synced, is_deleted',
  purchase_bills: '&id, bill_date, bill_number, seller_id, updated_at, synced, is_deleted',
  bill_items: '&id, bill_id, product_id, updated_at, synced, is_deleted',
  product_price_history: '&id, product_id, bill_id, bill_date, seller_id, updated_at, synced, is_deleted',
  bill_attachments: '&id, bill_id, updated_at, synced, is_deleted',
  app_settings: '&id, updated_at, synced, is_deleted',
  sync_meta: '&id, updated_at',
});

export async function requestPersistentStorage() {
  const persist = globalThis.navigator?.storage?.persist;
  if (typeof persist !== 'function') return false;

  try {
    return await persist.call(globalThis.navigator.storage);
  } catch {
    return false;
  }
}

if (typeof globalThis.navigator !== 'undefined') {
  void requestPersistentStorage();
}

export default db;
