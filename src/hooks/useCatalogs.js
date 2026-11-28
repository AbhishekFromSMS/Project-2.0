import { useCallback, useMemo, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import db from '../services/db';
import {
  createRecord,
  StorageQuotaError,
  updateRecord,
} from '../services/storageService';

function normalizeName(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

function sameName(a, b) {
  return normalizeName(a).toLocaleLowerCase() === normalizeName(b).toLocaleLowerCase();
}

export function useCatalogs() {
  const { companies, categories, products, refreshData } = useAppData();
  const [isSaving, setIsSaving] = useState(false);

  const companyById = useMemo(
    () => new Map(companies.map((company) => [company.id, company])),
    [companies]
  );

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories]
  );

  // Derive company -> { products, categories } and category -> { products, companies } from active products
  const { companyDetailsMap, categoryDetailsMap } = useMemo(() => {
    const compMap = new Map();
    const catMap = new Map();

    for (const company of companies) {
      compMap.set(company.id, { products: [], categoryIds: new Set(), categories: [] });
    }
    for (const category of categories) {
      catMap.set(category.id, { products: [], companyIds: new Set(), companies: [] });
    }

    for (const product of products) {
      if (product.company_id && compMap.has(product.company_id)) {
        const entry = compMap.get(product.company_id);
        entry.products.push(product);
        if (product.category_id && categoryById.has(product.category_id)) {
          entry.categoryIds.add(product.category_id);
        }
      }

      if (product.category_id && catMap.has(product.category_id)) {
        const entry = catMap.get(product.category_id);
        entry.products.push(product);
        if (product.company_id && companyById.has(product.company_id)) {
          entry.companyIds.add(product.company_id);
        }
      }
    }

    for (const entry of compMap.values()) {
      entry.categories = [...entry.categoryIds]
        .map((id) => categoryById.get(id))
        .filter(Boolean)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    }

    for (const entry of catMap.values()) {
      entry.companies = [...entry.companyIds]
        .map((id) => companyById.get(id))
        .filter(Boolean)
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
    }

    return { companyDetailsMap: compMap, categoryDetailsMap: catMap };
  }, [companies, categories, products, companyById, categoryById]);

  const createEntity = useCallback(
    async (tableName, list, rawName) => {
      const cleanName = normalizeName(rawName);
      if (!cleanName) {
        return { ok: false, errorCode: 'nameRequired' };
      }

      const existing = list.find((item) => sameName(item.name, cleanName));
      if (existing) {
        return { ok: false, errorCode: 'duplicateName', existing };
      }

      setIsSaving(true);
      try {
        const record = await createRecord(tableName, { name: cleanName });
        await refreshData();
        return { ok: true, record };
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

  const updateEntity = useCallback(
    async (tableName, list, id, rawName) => {
      const cleanName = normalizeName(rawName);
      if (!cleanName) {
        return { ok: false, errorCode: 'nameRequired' };
      }

      const duplicate = list.find((item) => item.id !== id && sameName(item.name, cleanName));
      if (duplicate) {
        return { ok: false, errorCode: 'duplicateName', existing: duplicate };
      }

      setIsSaving(true);
      try {
        const record = await updateRecord(tableName, id, { name: cleanName });
        await refreshData();
        return { ok: true, record };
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

  const deleteEntity = useCallback(
    async (tableName, foreignKey, id) => {
      setIsSaving(true);
      try {
        await db.transaction('rw', db.table(tableName), db.products, async () => {
          const now = new Date().toISOString();
          const linkedProducts = await db.products
            .filter((product) => product.is_deleted !== true && product[foreignKey] === id)
            .toArray();

          for (const product of linkedProducts) {
            await db.products.update(product.id, {
              [foreignKey]: null,
              updated_at: now,
              synced: false,
            });
          }

          await db.table(tableName).update(id, {
            is_deleted: true,
            updated_at: now,
            synced: false,
          });
        });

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

  const createCompany = useCallback(
    ({ name }) => createEntity('companies', companies, name),
    [createEntity, companies]
  );

  const updateCompany = useCallback(
    (id, { name }) => updateEntity('companies', companies, id, name),
    [updateEntity, companies]
  );

  const deleteCompany = useCallback(
    (id) => deleteEntity('companies', 'company_id', id),
    [deleteEntity]
  );

  const createCategory = useCallback(
    ({ name }) => createEntity('categories', categories, name),
    [createEntity, categories]
  );

  const updateCategory = useCallback(
    (id, { name }) => updateEntity('categories', categories, id, name),
    [updateEntity, categories]
  );

  const deleteCategory = useCallback(
    (id) => deleteEntity('categories', 'category_id', id),
    [deleteEntity]
  );

  return {
    companies,
    categories,
    companyById,
    categoryById,
    companyDetailsMap,
    categoryDetailsMap,
    isSaving,
    createCompany,
    updateCompany,
    deleteCompany,
    createCategory,
    updateCategory,
    deleteCategory,
  };
}

export default useCatalogs;
