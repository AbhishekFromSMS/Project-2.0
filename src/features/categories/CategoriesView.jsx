import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  Package,
  Pencil,
  Plus,
  Search,
  Tags,
  Trash2,
} from 'lucide-react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useSettings } from '../../context/SettingsContext';
import { useCatalogs } from '../../hooks/useCatalogs';
import { formatPackSummary } from '../../hooks/useProducts';
import { useTranslation } from '../../i18n/useTranslation';
import { formatINR } from '../../utils/formatters';
import ProductDetailModal from '../products/ProductDetailModal';
import ProductFormModal from '../products/ProductFormModal';

export default function CategoriesView() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { canViewKhareedRate, requestOwnerAccess } = useSettings();
  const {
    companies,
    categories,
    categoryDetailsMap,
    companyById,
    createCategory,
    updateCategory,
    deleteCategory,
    isSaving,
  } = useCatalogs();

  const [query, setQuery] = useState('');
  const [directoryCompanyFilter, setDirectoryCompanyFilter] = useState('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [detailCompanyFilter, setDetailCompanyFilter] = useState('all');

  const [formModal, setFormModal] = useState({ isOpen: false, category: null });
  const [nameInput, setNameInput] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [detailProduct, setDetailProduct] = useState(null);
  const [editProduct, setEditProduct] = useState(null);

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return categories.filter((category) => {
      if (q && !String(category.name || '').toLocaleLowerCase().includes(q)) {
        return false;
      }
      if (directoryCompanyFilter !== 'all') {
        const stats = categoryDetailsMap.get(category.id);
        return Boolean(stats?.companyIds.has(directoryCompanyFilter));
      }
      return true;
    });
  }, [categories, query, directoryCompanyFilter, categoryDetailsMap]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c.id === selectedCategoryId) || null,
    [categories, selectedCategoryId]
  );

  const selectedDetails = selectedCategory
    ? categoryDetailsMap.get(selectedCategory.id) || {
        products: [],
        companies: [],
      }
    : null;

  const detailProducts = useMemo(() => {
    if (!selectedDetails) return [];
    if (detailCompanyFilter === 'all') return selectedDetails.products;
    if (detailCompanyFilter === 'none') {
      return selectedDetails.products.filter((p) => !p.company_id);
    }
    return selectedDetails.products.filter(
      (p) => p.company_id === detailCompanyFilter
    );
  }, [selectedDetails, detailCompanyFilter]);

  const openCreateModal = () => {
    setFormModal({ isOpen: true, category: null });
    setNameInput('');
    setFormError('');
  };

  const openEditModal = (category) => {
    setFormModal({ isOpen: true, category });
    setNameInput(category.name || '');
    setFormError('');
  };

  const handleSaveCategory = async (event) => {
    event.preventDefault();
    const clean = nameInput.trim();
    if (!clean) {
      setFormError(t('categories.nameRequired'));
      return;
    }

    const result = formModal.category
      ? await updateCategory(formModal.category.id, { name: clean })
      : await createCategory({ name: clean });

    if (!result.ok) {
      if (result.errorCode === 'duplicateName') {
        setFormError(t('categories.duplicateError', { name: clean }));
      } else if (result.errorCode === 'nameRequired') {
        setFormError(t('categories.nameRequired'));
      } else {
        toast.error(result.message || t('newBill.errors.saveFailed'));
      }
      return;
    }

    toast.success(
      formModal.category
        ? t('categories.updatedSuccess', { name: result.record.name })
        : t('categories.createdSuccess', { name: result.record.name })
    );
    setFormModal({ isOpen: false, category: null });
  };

  const handleRequestDelete = (category) => {
    requestOwnerAccess(
      t('categories.deleteActionLabel', { name: category.name }),
      () => setDeleteTarget(category)
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const result = await deleteCategory(deleteTarget.id);
    if (result.ok) {
      toast.success(t('categories.deletedSuccess', { name: deleteTarget.name }));
      if (selectedCategoryId === deleteTarget.id) {
        setSelectedCategoryId(null);
      }
      setDeleteTarget(null);
    } else {
      toast.error(result.message || t('newBill.errors.saveFailed'));
    }
  };

  return (
    <div className="space-y-5">
      {selectedCategory && selectedDetails ? (
        <>
          {/* Category Detail Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-white to-emerald-50/40 px-5 py-4 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/25">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId(null);
                  setDetailCompanyFilter('all');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t('categories.backToList')}</span>
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Tags className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {selectedCategory.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('categories.linkedProducts', {
                    count: selectedDetails.products.length,
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEditModal(selectedCategory)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{t('categories.editCategory')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleRequestDelete(selectedCategory)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('categories.deleteCategory')}</span>
              </button>
            </div>
          </div>

          {/* Filter by Company inside Category Detail */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('categories.filterByCompany')}
            </span>
            <select
              value={detailCompanyFilter}
              onChange={(e) => setDetailCompanyFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-200 dark:focus:bg-slate-900 sm:w-64 sm:text-sm"
            >
              <option value="all">{t('products.allCompanies')}</option>
              {selectedDetails.companies.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name}
                </option>
              ))}
              {selectedDetails.products.some((p) => !p.company_id) && (
                <option value="none">{t('categories.unassignedCompany')}</option>
              )}
            </select>
          </div>

          {/* Linked Products Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {detailProducts.length === 0 ? (
              <div className="p-8 text-center">
                <Package className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('categories.noProductsInCategory')}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">{t('products.colCode')}</th>
                      <th className="px-4 py-3">{t('products.colName')}</th>
                      <th className="px-3 py-3">{t('categories.companiesUsing')}</th>
                      <th className="px-3 py-3">{t('products.colPack')}</th>
                      {canViewKhareedRate && (
                        <th className="px-3 py-3 text-right">
                          {t('products.colLastRate')}
                        </th>
                      )}
                      <th className="px-4 py-3 text-right">{t('products.colMrp')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {detailProducts.map((product) => {
                      const comp = product.company_id
                        ? companyById.get(product.company_id)
                        : null;
                      return (
                        <tr
                          key={product.id}
                          onClick={() => setDetailProduct(product)}
                          className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-4 py-3">
                            <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                              {product.product_id}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                            {product.name}
                          </td>
                          <td className="px-3 py-3">
                            {comp ? (
                              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                                {comp.name}
                              </span>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-600">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                            {formatPackSummary(product)}
                          </td>
                          {canViewKhareedRate && (
                            <td className="px-3 py-3 text-right font-bold tabular-nums text-emerald-700 dark:text-teal-300">
                              {formatINR(product.last_purchase_price || 0)}
                            </td>
                          )}
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                            {formatINR(product.mrp || 0)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Directory Summary Header Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-white to-emerald-50/40 px-5 py-4 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/25">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20">
                <Tags className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                    {t('categories.pageTitle')}
                  </h2>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300">
                    {categories.length}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                  {t('categories.pageSubtitle')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition hover:from-emerald-500 hover:to-teal-500"
            >
              <Plus className="h-4 w-4" />
              <span>{t('categories.addCategoryBtn')}</span>
            </button>
          </div>

          {/* Search & Company Filter */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('categories.searchPlaceholder')}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm"
              />
            </div>

            <select
              value={directoryCompanyFilter}
              onChange={(e) => setDirectoryCompanyFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-200 dark:focus:bg-slate-900 sm:text-sm"
            >
              <option value="all">
                {t('categories.filterByCompany')}: {t('common.all')}
              </option>
              {companies.map((comp) => (
                <option key={comp.id} value={comp.id}>
                  {comp.name}
                </option>
              ))}
            </select>
          </div>

          {categories.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <Tags className="mx-auto mb-3 h-10 w-10 text-emerald-600 dark:text-teal-400" />
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('categories.emptyTitle')}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                {t('categories.emptyDesc')}
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" />
                <span>{t('categories.addCategoryBtn')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredCategories.map((category) => {
                const stats = categoryDetailsMap.get(category.id) || {
                  products: [],
                  companies: [],
                };

                return (
                  <article
                    key={category.id}
                    onClick={() => {
                      setSelectedCategoryId(category.id);
                      setDetailCompanyFilter(
                        directoryCompanyFilter !== 'all'
                          ? directoryCompanyFilter
                          : 'all'
                      );
                    }}
                    className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
                          <Tags className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-900 group-hover:text-emerald-700 dark:text-slate-100 dark:group-hover:text-teal-300">
                            {category.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('categories.linkedProducts', {
                              count: stats.products.length,
                            })}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600 dark:group-hover:text-teal-300" />
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        {t('categories.companiesUsing')}
                      </p>
                      {stats.companies.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {stats.companies.map((comp) => (
                            <span
                              key={comp.id}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <Building2 className="h-3 w-3 text-slate-500 dark:text-slate-400" />
                              <span>{comp.name}</span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                          {t('categories.noCompaniesYet')}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Create / Edit Category Modal */}
      <Modal
        isOpen={formModal.isOpen}
        onClose={() => setFormModal({ isOpen: false, category: null })}
        size="sm"
        title={
          formModal.category
            ? t('categories.editCategory')
            : t('categories.addCategoryBtn')
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormModal({ isOpen: false, category: null })}
              disabled={isSaving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              form="category-form"
              disabled={isSaving}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50"
            >
              {t('common.save')}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={handleSaveCategory} className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('categories.nameLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder={t('categories.namePlaceholder')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900 sm:text-sm"
            />
            {formError && (
              <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                {formError}
              </p>
            )}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        isLoading={isSaving}
        variant="danger"
        title={t('categories.deleteConfirmTitle', { name: deleteTarget?.name || '' })}
        message={t('categories.deleteConfirmMessage')}
        confirmLabel={t('common.delete')}
      />

      <ProductDetailModal
        isOpen={Boolean(detailProduct)}
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onEdit={(prod) => setEditProduct(prod)}
      />

      <ProductFormModal
        isOpen={Boolean(editProduct)}
        initialProduct={editProduct}
        onClose={() => setEditProduct(null)}
      />
    </div>
  );
}
