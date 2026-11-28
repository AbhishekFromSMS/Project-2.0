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
import { clsx } from 'clsx';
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

export default function CompaniesView() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { canViewKhareedRate, requestOwnerAccess } = useSettings();
  const {
    companies,
    companyDetailsMap,
    categoryById,
    createCompany,
    updateCompany,
    deleteCompany,
    isSaving,
  } = useCatalogs();

  const [query, setQuery] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [selectedCategoryTab, setSelectedCategoryTab] = useState('all');

  const [formModal, setFormModal] = useState({ isOpen: false, company: null });
  const [nameInput, setNameInput] = useState('');
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [detailProduct, setDetailProduct] = useState(null);
  const [editProduct, setEditProduct] = useState(null);

  const filteredCompanies = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) return companies;
    return companies.filter((company) =>
      String(company.name || '').toLocaleLowerCase().includes(q)
    );
  }, [companies, query]);

  const selectedCompany = useMemo(
    () => companies.find((c) => c.id === selectedCompanyId) || null,
    [companies, selectedCompanyId]
  );

  const selectedDetails = selectedCompany
    ? companyDetailsMap.get(selectedCompany.id) || {
        products: [],
        categories: [],
      }
    : null;

  const hasUncategorizedProducts = Boolean(
    selectedDetails?.products.some((p) => !p.category_id)
  );

  const detailProducts = useMemo(() => {
    if (!selectedDetails) return [];
    if (selectedCategoryTab === 'all') return selectedDetails.products;
    if (selectedCategoryTab === 'uncategorized') {
      return selectedDetails.products.filter((p) => !p.category_id);
    }
    return selectedDetails.products.filter(
      (p) => p.category_id === selectedCategoryTab
    );
  }, [selectedDetails, selectedCategoryTab]);

  const openCreateModal = () => {
    setFormModal({ isOpen: true, company: null });
    setNameInput('');
    setFormError('');
  };

  const openEditModal = (company) => {
    setFormModal({ isOpen: true, company });
    setNameInput(company.name || '');
    setFormError('');
  };

  const handleSaveCompany = async (event) => {
    event.preventDefault();
    const clean = nameInput.trim();
    if (!clean) {
      setFormError(t('companies.nameRequired'));
      return;
    }

    const result = formModal.company
      ? await updateCompany(formModal.company.id, { name: clean })
      : await createCompany({ name: clean });

    if (!result.ok) {
      if (result.errorCode === 'duplicateName') {
        setFormError(t('companies.duplicateError', { name: clean }));
      } else if (result.errorCode === 'nameRequired') {
        setFormError(t('companies.nameRequired'));
      } else {
        toast.error(result.message || t('newBill.errors.saveFailed'));
      }
      return;
    }

    toast.success(
      formModal.company
        ? t('companies.updatedSuccess', { name: result.record.name })
        : t('companies.createdSuccess', { name: result.record.name })
    );
    setFormModal({ isOpen: false, company: null });
  };

  const handleRequestDelete = (company) => {
    requestOwnerAccess(
      t('companies.deleteActionLabel', { name: company.name }),
      () => setDeleteTarget(company)
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const result = await deleteCompany(deleteTarget.id);
    if (result.ok) {
      toast.success(t('companies.deletedSuccess', { name: deleteTarget.name }));
      if (selectedCompanyId === deleteTarget.id) {
        setSelectedCompanyId(null);
      }
      setDeleteTarget(null);
    } else {
      toast.error(result.message || t('newBill.errors.saveFailed'));
    }
  };

  return (
    <div className="space-y-5">
      {selectedCompany && selectedDetails ? (
        <>
          {/* Company Detail Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-white to-emerald-50/40 px-5 py-4 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/25">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCompanyId(null);
                  setSelectedCategoryTab('all');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>{t('companies.backToList')}</span>
              </button>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">
                  {selectedCompany.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t('companies.linkedProducts', {
                    count: selectedDetails.products.length,
                  })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEditModal(selectedCompany)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{t('companies.editCompany')}</span>
              </button>
              <button
                type="button"
                onClick={() => handleRequestDelete(selectedCompany)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300 dark:hover:bg-red-500/25"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('companies.deleteCompany')}</span>
              </button>
            </div>
          </div>

          {/* Derived Categories Filter Chips */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('companies.categoriesUsed')}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategoryTab('all')}
                className={clsx(
                  'rounded-xl px-3 py-1.5 text-xs font-semibold transition',
                  selectedCategoryTab === 'all'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                )}
              >
                {t('companies.allCategoriesTab')} ({selectedDetails.products.length})
              </button>

              {selectedDetails.categories.map((cat) => {
                const count = selectedDetails.products.filter(
                  (p) => p.category_id === cat.id
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryTab(cat.id)}
                    className={clsx(
                      'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition',
                      selectedCategoryTab === cat.id
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    )}
                  >
                    <Tags className="h-3.5 w-3.5" />
                    <span>
                      {cat.name} ({count})
                    </span>
                  </button>
                );
              })}

              {hasUncategorizedProducts && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryTab('uncategorized')}
                  className={clsx(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition',
                    selectedCategoryTab === 'uncategorized'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  )}
                >
                  {t('companies.uncategorizedTab')}
                </button>
              )}
            </div>
          </div>

          {/* Linked Products List */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {detailProducts.length === 0 ? (
              <div className="p-8 text-center">
                <Package className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t('companies.noProductsInCompany')}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">{t('products.colCode')}</th>
                      <th className="px-4 py-3">{t('products.colName')}</th>
                      <th className="px-3 py-3">{t('companies.categoriesUsed')}</th>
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
                      const cat = product.category_id
                        ? categoryById.get(product.category_id)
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
                            {cat ? (
                              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                                {cat.name}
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
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
                    {t('companies.pageTitle')}
                  </h2>
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold tabular-nums text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300">
                    {companies.length}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                  {t('companies.pageSubtitle')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition hover:from-emerald-500 hover:to-teal-500"
            >
              <Plus className="h-4 w-4" />
              <span>{t('companies.addCompanyBtn')}</span>
            </button>
          </div>

          {/* Search */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('companies.searchPlaceholder')}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm"
              />
            </div>
          </div>

          {companies.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <Building2 className="mx-auto mb-3 h-10 w-10 text-emerald-600 dark:text-teal-400" />
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('companies.emptyTitle')}
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                {t('companies.emptyDesc')}
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
              >
                <Plus className="h-4 w-4" />
                <span>{t('companies.addCompanyBtn')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredCompanies.map((company) => {
                const stats = companyDetailsMap.get(company.id) || {
                  products: [],
                  categories: [],
                };

                return (
                  <article
                    key={company.id}
                    onClick={() => {
                      setSelectedCompanyId(company.id);
                      setSelectedCategoryTab('all');
                    }}
                    className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
                          <Building2 className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-900 group-hover:text-emerald-700 dark:text-slate-100 dark:group-hover:text-teal-300">
                            {company.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {t('companies.linkedProducts', {
                              count: stats.products.length,
                            })}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600 dark:group-hover:text-teal-300" />
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        {t('companies.categoriesUsed')}
                      </p>
                      {stats.categories.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {stats.categories.map((cat) => (
                            <span
                              key={cat.id}
                              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              {cat.name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                          {t('companies.noCategoriesYet')}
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

      {/* Create / Edit Company Modal */}
      <Modal
        isOpen={formModal.isOpen}
        onClose={() => setFormModal({ isOpen: false, company: null })}
        size="sm"
        title={
          formModal.company
            ? t('companies.editCompany')
            : t('companies.addCompanyBtn')
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setFormModal({ isOpen: false, company: null })}
              disabled={isSaving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              form="company-form"
              disabled={isSaving}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 disabled:opacity-50"
            >
              {t('common.save')}
            </button>
          </>
        }
      >
        <form id="company-form" onSubmit={handleSaveCompany} className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('companies.nameLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder={t('companies.namePlaceholder')}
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
        title={t('companies.deleteConfirmTitle', { name: deleteTarget?.name || '' })}
        message={t('companies.deleteConfirmMessage')}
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
