import { useCallback, useMemo, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import { generateNextProductId } from '../services/idService';
import { searchProducts } from '../services/searchService';
import {
  createRecord,
  softDeleteRecord,
  StorageQuotaError,
  updateRecord,
} from '../services/storageService';

export function normalizeAliases(input) {
  const rawList = Array.isArray(input)
    ? input
    : String(input ?? '').split(/[,\n]/);
  const seen = new Set();
  const normalized = [];

  for (const item of rawList) {
    const clean = String(item ?? '').trim().replace(/\s+/g, ' ');
    if (!clean) continue;
    const key = clean.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(clean);
  }

  return normalized;
}

export function normalizePackChain(packChain, fallbackUnit = 'pcs', fallbackRatio = 1, fallbackBaseUnit = 'pcs') {
  if (Array.isArray(packChain) && packChain.length > 0) {
    const cleanLevels = [];
    for (let index = 0; index < packChain.length; index += 1) {
      const level = packChain[index];
      const unit = String(level?.unit ?? level?.symbol ?? '').trim().toLowerCase();
      if (!unit) continue;
      if (cleanLevels.length === 0) {
        cleanLevels.push({ unit });
      } else {
        const ratio = Number(level?.conversionRatio ?? level?.countPerParent ?? level?.unitsPerParent);
        if (!Number.isFinite(ratio) || ratio <= 0) continue;
        cleanLevels.push({ unit, conversionRatio: Number(ratio.toFixed(3)) });
      }
    }

    if (cleanLevels.length > 0) {
      const topUnit = cleanLevels[0].unit;
      const bottomUnit = cleanLevels[cleanLevels.length - 1].unit;
      const totalRatio = cleanLevels.slice(1).reduce(
        (acc, level) => acc * Number(level.conversionRatio || 1),
        1
      );
      return {
        pack_chain: cleanLevels,
        unit: topUnit,
        base_unit: bottomUnit,
        conversion_ratio: Number(totalRatio.toFixed(3)),
      };
    }
  }

  const topUnit = String(fallbackUnit || 'pcs').trim().toLowerCase() || 'pcs';
  const bottomUnit = String(fallbackBaseUnit || topUnit).trim().toLowerCase() || topUnit;
  const ratio = Number(fallbackRatio);
  const safeRatio = Number.isFinite(ratio) && ratio > 0 ? Number(ratio.toFixed(3)) : 1;

  if (topUnit !== bottomUnit || safeRatio !== 1) {
    return {
      pack_chain: [
        { unit: topUnit },
        { unit: bottomUnit, conversionRatio: safeRatio },
      ],
      unit: topUnit,
      base_unit: bottomUnit,
      conversion_ratio: safeRatio,
    };
  }

  return {
    pack_chain: [{ unit: topUnit }],
    unit: topUnit,
    base_unit: topUnit,
    conversion_ratio: 1,
  };
}

function normalizeNullableTaxRate(value) {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function formatPackSummary(product) {
  if (!product) return '1 pcs';
  const chain = normalizePackChain(
    product.pack_chain,
    product.unit,
    product.conversion_ratio,
    product.base_unit
  ).pack_chain;

  if (chain.length <= 1) {
    return chain[0]?.unit || product.unit || 'pcs';
  }

  let cumulative = 1;
  const parts = [`1 ${chain[0].unit}`];
  for (let index = 1; index < chain.length; index += 1) {
    cumulative *= Number(chain[index].conversionRatio || 1);
    const formattedQty = Number.isInteger(cumulative) ? cumulative : Number(cumulative.toFixed(2));
    parts.push(`${formattedQty} ${chain[index].unit}`);
  }
  return parts.join(' = ');
}

export function useProducts() {
  const { products, units, priceHistory, refreshData } = useAppData();
  const [isSaving, setIsSaving] = useState(false);

  const nextProductCode = useMemo(
    () => generateNextProductId(products),
    [products]
  );

  const historyCountMap = useMemo(() => {
    const counts = new Map();
    for (const entry of priceHistory) {
      counts.set(entry.product_id, (counts.get(entry.product_id) || 0) + 1);
    }
    return counts;
  }, [priceHistory]);

  const search = useCallback(
    (query) => searchProducts(products, query),
    [products]
  );

  const getProductHistory = useCallback(
    (productId) => priceHistory.filter((entry) => entry.product_id === productId),
    [priceHistory]
  );

  const createProduct = useCallback(
    async (input = {}) => {
      const cleanName = String(input.name ?? '').trim().replace(/\s+/g, ' ');
      if (!cleanName) {
        return { ok: false, errorCode: 'nameRequired' };
      }

      const mrp = input.mrp === '' || input.mrp === undefined ? 0 : Number(input.mrp);
      if (!Number.isFinite(mrp) || mrp < 0) {
        return { ok: false, errorCode: 'invalidMrp' };
      }

      const lastPrice =
        input.last_purchase_price === '' || input.last_purchase_price === undefined
          ? 0
          : Number(input.last_purchase_price);
      if (!Number.isFinite(lastPrice) || lastPrice < 0) {
        return { ok: false, errorCode: 'invalidPrice' };
      }

      const requestedCode = String(input.product_id ?? '').trim();
      const productIdCode = requestedCode || generateNextProductId(products);
      const duplicateCode = products.some(
        (item) => String(item.product_id || '').toLowerCase() === productIdCode.toLowerCase()
      );
      if (duplicateCode) {
        return { ok: false, errorCode: 'duplicateCode' };
      }

      const defaultUnit = units[0]?.symbol || 'pcs';
      const packData = normalizePackChain(
        input.pack_chain,
        input.unit || defaultUnit,
        input.conversion_ratio ?? 1,
        input.base_unit || input.unit || defaultUnit
      );

      setIsSaving(true);
      try {
        const created = await createRecord('products', {
          product_id: productIdCode,
          sku_barcode: String(input.sku_barcode ?? '').trim() || null,
          name: cleanName,
          aliases: normalizeAliases(input.aliases),
          company_id: input.company_id || null,
          category_id: input.category_id || null,
          mrp: Number(mrp.toFixed(2)),
          last_purchase_price: Number(lastPrice.toFixed(2)),
          default_tax_rate: normalizeNullableTaxRate(input.default_tax_rate),
          unit: packData.unit,
          conversion_ratio: packData.conversion_ratio,
          base_unit: packData.base_unit,
          pack_chain: packData.pack_chain,
          last_purchase_date: null,
          last_seller_name: null,
          last_bill_id: null,
        });
        await refreshData();
        return { ok: true, product: created };
      } catch (error) {
        if (error instanceof StorageQuotaError) {
          return { ok: false, errorCode: 'storageQuota', message: error.message };
        }
        return { ok: false, errorCode: 'unknown', message: error?.message };
      } finally {
        setIsSaving(false);
      }
    },
    [products, units, refreshData]
  );

  const updateProduct = useCallback(
    async (id, input = {}) => {
      const existing = products.find((item) => item.id === id);
      if (!existing) {
        return { ok: false, errorCode: 'notFound' };
      }

      const cleanName = String(input.name ?? existing.name ?? '').trim().replace(/\s+/g, ' ');
      if (!cleanName) {
        return { ok: false, errorCode: 'nameRequired' };
      }

      const mrp = input.mrp === '' || input.mrp === undefined ? existing.mrp ?? 0 : Number(input.mrp);
      if (!Number.isFinite(mrp) || mrp < 0) {
        return { ok: false, errorCode: 'invalidMrp' };
      }

      const lastPrice =
        input.last_purchase_price === '' || input.last_purchase_price === undefined
          ? existing.last_purchase_price ?? 0
          : Number(input.last_purchase_price);
      if (!Number.isFinite(lastPrice) || lastPrice < 0) {
        return { ok: false, errorCode: 'invalidPrice' };
      }

      const nextCode = String(input.product_id ?? existing.product_id ?? '').trim();
      if (!nextCode) {
        return { ok: false, errorCode: 'codeRequired' };
      }
      const duplicateCode = products.some(
        (item) =>
          item.id !== id &&
          String(item.product_id || '').toLowerCase() === nextCode.toLowerCase()
      );
      if (duplicateCode) {
        return { ok: false, errorCode: 'duplicateCode' };
      }

      const packData = normalizePackChain(
        input.pack_chain ?? existing.pack_chain,
        input.unit ?? existing.unit,
        input.conversion_ratio ?? existing.conversion_ratio,
        input.base_unit ?? existing.base_unit
      );

      setIsSaving(true);
      try {
        const updated = await updateRecord('products', id, {
          product_id: nextCode,
          sku_barcode:
            input.sku_barcode !== undefined
              ? String(input.sku_barcode ?? '').trim() || null
              : existing.sku_barcode ?? null,
          name: cleanName,
          aliases:
            input.aliases !== undefined
              ? normalizeAliases(input.aliases)
              : normalizeAliases(existing.aliases),
          company_id:
            input.company_id !== undefined ? input.company_id || null : existing.company_id ?? null,
          category_id:
            input.category_id !== undefined
              ? input.category_id || null
              : existing.category_id ?? null,
          mrp: Number(mrp.toFixed(2)),
          last_purchase_price: Number(lastPrice.toFixed(2)),
          default_tax_rate:
            input.default_tax_rate !== undefined
              ? normalizeNullableTaxRate(input.default_tax_rate)
              : normalizeNullableTaxRate(existing.default_tax_rate),
          unit: packData.unit,
          conversion_ratio: packData.conversion_ratio,
          base_unit: packData.base_unit,
          pack_chain: packData.pack_chain,
        });
        await refreshData();
        return { ok: true, product: updated };
      } catch (error) {
        if (error instanceof StorageQuotaError) {
          return { ok: false, errorCode: 'storageQuota', message: error.message };
        }
        return { ok: false, errorCode: 'unknown', message: error?.message };
      } finally {
        setIsSaving(false);
      }
    },
    [products, refreshData]
  );

  const assignDefaultTaxRate = useCallback(
    async (productId, taxRate) => {
      const normalized = normalizeNullableTaxRate(taxRate);
      setIsSaving(true);
      try {
        const updated = await updateRecord('products', productId, {
          default_tax_rate: normalized,
        });
        await refreshData();
        return { ok: true, product: updated };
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

  const deleteProduct = useCallback(
    async (id) => {
      setIsSaving(true);
      try {
        await softDeleteRecord('products', id);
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
    [refreshData]
  );

  return {
    products,
    isSaving,
    nextProductCode,
    historyCountMap,
    search,
    getProductHistory,
    createProduct,
    updateProduct,
    assignDefaultTaxRate,
    deleteProduct,
  };
}

export default useProducts;
