import { useEffect, useMemo, useRef, useState } from 'react';
import { Eye, History, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { useSettings } from '../../context/SettingsContext';
import { useCatalogs } from '../../hooks/useCatalogs';
import {
  formatPackSummary,
  normalizeAliases,
  useProducts,
} from '../../hooks/useProducts';
import { useTranslation } from '../../i18n/useTranslation';
import { formatINR } from '../../utils/formatters';
import ProductDetailModal from './ProductDetailModal';
import ProductFormModal from './ProductFormModal';

export default function ProductsView({
  focusedProductRequest = null,
  onFocusedProductHandled = null,
}) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { canViewKhareedRate, requestOwnerAccess } = useSettings();
  const { companies, categories, companyById, categoryById } = useCatalogs();
  const { products, historyCountMap, search, deleteProduct, isSaving } = useProducts();

  const [query, setQuery] = useState('');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [formState, setFormState] = useState({ isOpen: false, product: null });
  const [detailProduct, setDetailProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const handledRequestIdRef = useRef(null);

  useEffect(() => {
    if (!focusedProductRequest?.product) return;
    if (handledRequestIdRef.current === focusedProductRequest.requestId) return;
    handledRequestIdRef.current = focusedProductRequest.requestId;
    const match =
      products.find((p) => p.id === focusedProductRequest.product.id) ||
      focusedProductRequest.product;
    setDetailProduct(match);
    onFocusedProductHandled?.();
  }, [focusedProductRequest, products, onFocusedProductHandled]);

  const filteredProducts = useMemo(() => {
    const searched = query.trim() ? search(query) : products;
    return searched.filter((product) => {
      if (companyFilter !== 'all' && (product.company_id || '') !== companyFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && (product.category_id || '') !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [query, search, products, companyFilter, categoryFilter]);

  const handleRequestDelete = (product) => {
    requestOwnerAccess(
      t('products.deleteActionLabel', { name: product.name }),
      () => setDeleteTarget(product)
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const result = await deleteProduct(deleteTarget.id);
    if (result.ok) {
      toast.success(t('products.deletedSuccess', { name: deleteTarget.name }));
      if (detailProduct?.id === deleteTarget.id) {
        setDetailProduct(null);
      }
      setDeleteTarget(null);
    } else {
      toast.error(result.message || t('newBill.errors.saveFailed'));
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-white to-emerald-50/40 px-5 py-4 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/25">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                {t('products.pageTitle')}
              </h2>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300">
                {products.length}
              </span>
              {filteredProducts.length !== products.length && (
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {filteredProducts.length} / {products.length}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              {t('products.pageSubtitle')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFormState({ isOpen: true, product: null })}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition hover:from-emerald-500 hover:to-teal-500"
        >
          <Plus className="h-4 w-4" />
          <span>{t('products.addProductBtn')}</span>
        </button>
      </div>

      {/* Search + Company & Category Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('products.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm"
          />
        </div>

        <select
          value={companyFilter}
          onChange={(e) => setCompanyFilter(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-200 dark:focus:bg-slate-900 sm:text-sm"
        >
          <option value="all">{t('products.allCompanies')}</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-200 dark:focus:bg-slate-900 sm:text-sm"
        >
          <option value="all">{t('products.allCategories')}</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {/* Products Table Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {products.length === 0 ? (
          <div className="p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-teal-300">
              <Package className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('products.emptyTitle')}
            </p>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              {t('products.emptyDesc')}
            </p>
            <button
              type="button"
              onClick={() => setFormState({ isOpen: true, product: null })}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
            >
              <Plus className="h-4 w-4" />
              <span>{t('products.addProductBtn')}</span>
            </button>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {t('products.noSearchMatchTitle')}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {t('products.noSearchMatchDesc')}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">{t('products.colCode')}</th>
                  <th className="px-4 py-3">{t('products.colName')}</th>
                  <th className="px-3 py-3">{t('products.colCompanyCategory')}</th>
                  <th className="px-3 py-3">{t('products.colPack')}</th>
                  <th className="px-3 py-3 text-center">{t('products.colGst')}</th>
                  {canViewKhareedRate && (
                    <th className="px-3 py-3 text-right">{t('products.colLastRate')}</th>
                  )}
                  <th className="px-3 py-3 text-right">{t('products.colMrp')}</th>
                  <th className="px-3 py-3">{t('products.colSupplier')}</th>
                  <th className="px-3 py-3 text-center">{t('products.colHistory')}</th>
                  <th className="px-4 py-3 text-right">{t('products.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredProducts.map((product) => {
                  const company = product.company_id
                    ? companyById.get(product.company_id)
                    : null;
                  const category = product.category_id
                    ? categoryById.get(product.category_id)
                    : null;
                  const aliases = normalizeAliases(product.aliases);
                  const historyCount = historyCountMap.get(product.id) || 0;

                  return (
                    <tr
                      key={product.id}
                      onClick={() => setDetailProduct(product)}
                      className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          {product.product_id}
                        </span>
                        {product.sku_barcode && (
                          <div className="mt-1 font-mono text-[10px] text-slate-400 dark:text-slate-500">
                            {product.sku_barcode}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {product.name}
                        </div>
                        {aliases.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {aliases.slice(0, 3).map((alias) => (
                              <span
                                key={alias}
                                className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                              >
                                {alias}
                              </span>
                            ))}
                            {aliases.length > 3 && (
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                +{aliases.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-3 py-3.5 align-top">
                        <div className="flex flex-wrap gap-1">
                          {company && (
                            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                              {company.name}
                            </span>
                          )}
                          {category && (
                            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                              {category.name}
                            </span>
                          )}
                          {!company && !category && (
                            <span className="text-[11px] text-slate-400 dark:text-slate-600">
                              —
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 align-top text-slate-600 dark:text-slate-300">
                        {formatPackSummary(product)}
                      </td>

                      <td className="px-3 py-3.5 text-center align-top">
                        {product.default_tax_rate !== null &&
                        product.default_tax_rate !== undefined ? (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            {product.default_tax_rate}%
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            {t('newBill.gstUnassigned')}
                          </span>
                        )}
                      </td>

                      {canViewKhareedRate && (
                        <td className="px-3 py-3.5 text-right align-top font-bold tabular-nums text-emerald-700 dark:text-teal-300">
                          {formatINR(product.last_purchase_price || 0)}
                        </td>
                      )}

                      <td className="px-3 py-3.5 text-right align-top font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                        {formatINR(product.mrp || 0)}
                      </td>

                      <td className="px-3 py-3.5 align-top text-slate-600 dark:text-slate-300">
                        {product.last_seller_name || '—'}
                      </td>

                      <td
                        className="px-3 py-3.5 text-center align-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/15 dark:hover:text-teal-300"
                        >
                          <History className="h-3 w-3" />
                          <span>{t('products.historyCount', { count: historyCount })}</span>
                        </button>
                      </td>

                      <td
                        className="px-4 py-3.5 text-right align-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailProduct(product)}
                            aria-label={t('products.detail.title')}
                            title={t('products.detail.title')}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-emerald-700 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormState({ isOpen: true, product })}
                            aria-label={t('common.edit')}
                            title={t('common.edit')}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-emerald-700 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRequestDelete(product)}
                            aria-label={t('common.delete')}
                            title={t('common.delete')}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ProductFormModal
        isOpen={formState.isOpen}
        initialProduct={formState.product}
        onClose={() => setFormState({ isOpen: false, product: null })}
      />

      <ProductDetailModal
        isOpen={Boolean(detailProduct)}
        product={
          detailProduct
            ? products.find((p) => p.id === detailProduct.id) || detailProduct
            : null
        }
        onClose={() => setDetailProduct(null)}
        onEdit={(prod) => setFormState({ isOpen: true, product: prod })}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        isLoading={isSaving}
        variant="danger"
        title={t('products.deleteConfirmTitle', { name: deleteTarget?.name || '' })}
        message={t('products.deleteConfirmMessage', { name: deleteTarget?.name || '' })}
        confirmLabel={t('common.delete')}
      />
    </div>
  );
}
