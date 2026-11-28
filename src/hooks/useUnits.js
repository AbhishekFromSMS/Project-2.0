import { useCallback, useMemo, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import db from '../services/db';
import { createRecord, StorageQuotaError } from '../services/storageService';

const SYMBOL_REGEX = /^[a-z0-9_-]{1,12}$/;

function productUsesUnit(product, targetSymbol) {
  if (!product || product.is_deleted === true || !targetSymbol) return false;
  if (product.unit === targetSymbol || product.base_unit === targetSymbol) return true;
  if (Array.isArray(product.pack_chain)) {
    return product.pack_chain.some(
      (level) => (level?.unit ?? level?.symbol) === targetSymbol
    );
  }
  return false;
}

function buildReassignedProductPatch(product, oldSymbol, newSymbol, now) {
  const patch = {
    updated_at: now,
    synced: false,
  };

  if (product.unit === oldSymbol) {
    patch.unit = newSymbol;
  }
  if (product.base_unit === oldSymbol) {
    patch.base_unit = newSymbol;
  }
  if (Array.isArray(product.pack_chain)) {
    patch.pack_chain = product.pack_chain.map((level) => {
      if ((level?.unit ?? level?.symbol) !== oldSymbol) return level;
      const updatedLevel = { ...level };
      if ('unit' in updatedLevel) updatedLevel.unit = newSymbol;
      if ('symbol' in updatedLevel) updatedLevel.symbol = newSymbol;
      return updatedLevel;
    });
  }

  return patch;
}

export function useUnits() {
  const { units, products, refreshData } = useAppData();
  const [isSaving, setIsSaving] = useState(false);

  const sortedUnits = useMemo(
    () =>
      [...units].sort((a, b) =>
        String(a.name || '').localeCompare(String(b.name || ''))
      ),
    [units]
  );

  const usageMap = useMemo(() => {
    const map = new Map();
    for (const unit of units) {
      const affected = products.filter((product) =>
        productUsesUnit(product, unit.symbol)
      );
      map.set(unit.symbol, {
        count: affected.length,
        products: affected,
      });
    }
    return map;
  }, [units, products]);

  const getUnitUsage = useCallback(
    (symbol) => usageMap.get(symbol) || { count: 0, products: [] },
    [usageMap]
  );

  const addUnit = useCallback(
    async ({ name, symbol }) => {
      const cleanName = String(name ?? '').trim();
      const cleanSymbol = String(symbol ?? '').trim().toLowerCase();

      if (!cleanName) {
        return { ok: false, errorCode: 'nameRequired' };
      }
      if (!cleanSymbol) {
        return { ok: false, errorCode: 'symbolRequired' };
      }
      if (!SYMBOL_REGEX.test(cleanSymbol)) {
        return { ok: false, errorCode: 'symbolInvalid' };
      }

      setIsSaving(true);
      try {
        const existing = await db.units.where('symbol').equals(cleanSymbol).first();

        if (existing) {
          if (existing.is_deleted !== true) {
            return { ok: false, errorCode: 'duplicateSymbol', symbol: cleanSymbol };
          }

          const now = new Date().toISOString();
          await db.units.update(existing.id, {
            name: cleanName,
            symbol: cleanSymbol,
            is_deleted: false,
            synced: false,
            updated_at: now,
          });
          const restored = await db.units.get(existing.id);
          await refreshData();
          return { ok: true, unit: restored, reactivated: true };
        }

        const created = await createRecord('units', {
          name: cleanName,
          symbol: cleanSymbol,
          is_system: false,
        });
        await refreshData();
        return { ok: true, unit: created, reactivated: false };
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

  const deleteUnit = useCallback(
    async ({ unitId, replacementSymbol }) => {
      if (units.length <= 1) {
        return { ok: false, errorCode: 'lastUnitBlocked' };
      }

      setIsSaving(true);
      try {
        const targetUnit = await db.units.get(unitId);
        if (!targetUnit || targetUnit.is_deleted === true) {
          return { ok: false, errorCode: 'notFound' };
        }

        let reassignedCount = 0;

        await db.transaction('rw', db.products, db.units, async () => {
          const now = new Date().toISOString();
          const activeProducts = await db.products
            .filter((product) => product.is_deleted !== true)
            .toArray();
          const affectedProducts = activeProducts.filter((product) =>
            productUsesUnit(product, targetUnit.symbol)
          );

          if (affectedProducts.length > 0) {
            const cleanReplacement = String(replacementSymbol ?? '').trim().toLowerCase();
            if (!cleanReplacement || cleanReplacement === targetUnit.symbol) {
              throw new Error('REPLACEMENT_REQUIRED');
            }

            const replacementUnit = await db.units
              .where('symbol')
              .equals(cleanReplacement)
              .first();
            if (!replacementUnit || replacementUnit.is_deleted === true) {
              throw new Error('REPLACEMENT_REQUIRED');
            }

            for (const product of affectedProducts) {
              await db.products.update(
                product.id,
                buildReassignedProductPatch(
                  product,
                  targetUnit.symbol,
                  cleanReplacement,
                  now
                )
              );
            }
            reassignedCount = affectedProducts.length;
          }

          // Never touch saved bill_items snapshots; only soft-delete the unit master row.
          await db.units.update(targetUnit.id, {
            is_deleted: true,
            synced: false,
            updated_at: now,
          });
        });

        await refreshData();
        return {
          ok: true,
          reassignedCount,
          deletedSymbol: targetUnit.symbol,
        };
      } catch (error) {
        if (error?.message === 'REPLACEMENT_REQUIRED') {
          return { ok: false, errorCode: 'replacementRequired' };
        }
        if (error instanceof StorageQuotaError) {
          return { ok: false, errorCode: 'storageQuota', message: error.message };
        }
        return { ok: false, errorCode: 'unknown', message: error?.message };
      } finally {
        setIsSaving(false);
      }
    },
    [refreshData, units.length]
  );

  return {
    units: sortedUnits,
    isSaving,
    getUnitUsage,
    addUnit,
    deleteUnit,
  };
}

export default useUnits;
