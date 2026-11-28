import { useCallback, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import { searchSellers } from '../services/searchService';
import {
  createRecord,
  softDeleteRecord,
  StorageQuotaError,
  updateRecord,
} from '../services/storageService';
import { isValidGstin } from '../utils/validators';

export function useSellers() {
  const { sellers, purchaseBills, refreshData } = useAppData();
  const [isSaving, setIsSaving] = useState(false);

  const cashDefaultSeller =
    sellers.find((seller) => seller.is_cash_default === true) || sellers[0] || null;

  const search = useCallback(
    (query) => searchSellers(sellers, query),
    [sellers]
  );

  const createSeller = useCallback(
    async ({ name, address = '', gstin = '', phone = '' }) => {
      const cleanName = String(name ?? '').trim();
      const cleanAddress = String(address ?? '').trim();
      const cleanGstin = String(gstin ?? '').trim().toUpperCase();
      const cleanPhone = String(phone ?? '').trim();

      if (!cleanName) {
        return { ok: false, errorCode: 'nameRequired' };
      }
      if (cleanGstin && !isValidGstin(cleanGstin)) {
        return { ok: false, errorCode: 'invalidGstin' };
      }

      setIsSaving(true);
      try {
        const created = await createRecord('sellers', {
          name: cleanName,
          address: cleanAddress || null,
          gstin: cleanGstin || null,
          phone: cleanPhone || null,
          is_cash_default: false,
        });
        await refreshData();
        return { ok: true, seller: created };
      } catch (error) {
        if (error instanceof StorageQuotaError) {
          return { ok: false, errorCode: 'storageQuota', message: error.message };
        }
        return { ok: false, errorCode: 'unknown', message: error?.message };
      } finally {
        setIsSaving(false);
      }
    },
    [refreshData]
  );

  const updateSeller = useCallback(
    async (id, { name, address = '', gstin = '', phone = '' }) => {
      const cleanName = String(name ?? '').trim();
      const cleanAddress = String(address ?? '').trim();
      const cleanGstin = String(gstin ?? '').trim().toUpperCase();
      const cleanPhone = String(phone ?? '').trim();

      if (!cleanName) {
        return { ok: false, errorCode: 'nameRequired' };
      }
      if (cleanGstin && !isValidGstin(cleanGstin)) {
        return { ok: false, errorCode: 'invalidGstin' };
      }

      setIsSaving(true);
      try {
        const updated = await updateRecord('sellers', id, {
          name: cleanName,
          address: cleanAddress || null,
          gstin: cleanGstin || null,
          phone: cleanPhone || null,
        });
        await refreshData();
        return { ok: true, seller: updated };
      } catch (error) {
        if (error instanceof StorageQuotaError) {
          return { ok: false, errorCode: 'storageQuota', message: error.message };
        }
        return { ok: false, errorCode: 'unknown', message: error?.message };
      } finally {
        setIsSaving(false);
      }
    },
    [refreshData]
  );

  const deleteSeller = useCallback(
    async (id) => {
      const target = sellers.find((seller) => seller.id === id);
      if (!target) {
        return { ok: false, errorCode: 'notFound' };
      }
      if (target.is_cash_default) {
        return { ok: false, errorCode: 'cashDefaultProtected' };
      }

      setIsSaving(true);
      try {
        await softDeleteRecord('sellers', id);
        await refreshData();
        return { ok: true };
      } catch (error) {
        if (error instanceof StorageQuotaError) {
          return { ok: false, errorCode: 'storageQuota', message: error.message };
        }
        return { ok: false, errorCode: 'unknown', message: error?.message };
      } finally {
        setIsSaving(false);
      }
    },
    [refreshData, sellers]
  );

  const getSellerBillCount = useCallback(
    (sellerId) => purchaseBills.filter((bill) => bill.seller_id === sellerId).length,
    [purchaseBills]
  );

  return {
    sellers,
    cashDefaultSeller,
    isSaving,
    search,
    createSeller,
    updateSeller,
    deleteSeller,
    getSellerBillCount,
  };
}

export default useSellers;
