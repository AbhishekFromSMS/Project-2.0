import { useEffect, useMemo, useState } from 'react';
import { Package, Plus, Trash2, X } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useAppData } from '../../context/AppDataContext';
import { useSettings } from '../../context/SettingsContext';
import { useCatalogs } from '../../hooks/useCatalogs';
import {
  normalizeAliases,
  normalizePackChain,
  useProducts,
} from '../../hooks/useProducts';
import { useTranslation } from '../../i18n/useTranslation';

export default function ProductFormModal({
  isOpen,
  onClose,
  onSaved,
  initialProduct = null,
  initialName = '',
  isQuickCreate = false,
}) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { units } = useAppData();
  const { activeTaxSlabs, allTaxSlabs, canViewKhareedRate } = useSettings();
  const { companies, categories, createCompany, createCategory } = useCatalogs();
  const { nextProductCode, createProduct, updateProduct, isSaving } = useProducts();

  const isEdit = Boolean(initialProduct?.id);
  const defaultUnit = units[0]?.symbol || 'pcs';

  const [productCode, setProductCode] = useState('');
  const [skuBarcode, setSkuBarcode] = useState('');
  const [name, setName] = useState('');
  const [aliases, setAliases] = useState([]);
  const [aliasInput, setAliasInput] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [defaultTaxRate, setDefaultTaxRate] = useState('');
  const [mrp, setMrp] = useState('');
  const [lastRate, setLastRate] = useState('');
  const [packChain, setPackChain] = useState([{ unit: defaultUnit }]);
  const [errors, setErrors] = useState({});

  // Inline Company / Category creation state without losing form draft
  const [showNewCompany, setShowNewCompany] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (initialProduct) {
      setProductCode(initialProduct.product_id || '');
      setSkuBarcode(initialProduct.sku_barcode || '');
      setName(initialProduct.name || '');
      setAliases(normalizeAliases(initialProduct.aliases));
      setAliasInput('');
      setCompanyId(initialProduct.company_id || '');
      setCategoryId(initialProduct.category_id || '');
      setDefaultTaxRate(
        initialProduct.default_tax_rate === null ||
          initialProduct.default_tax_rate === undefined
          ? ''
          : String(initialProduct.default_tax_rate)
      );
      setMrp(
        initialProduct.mrp !== undefined && initialProduct.mrp !== null
          ? String(initialProduct.mrp)
          : ''
      );
      setLastRate(
        initialProduct.last_purchase_price !== undefined &&
          initialProduct.last_purchase_price !== null
          ? String(initialProduct.last_purchase_price)
          : ''
      );
      setPackChain(
        normalizePackChain(
          initialProduct.pack_chain,
          initialProduct.unit || defaultUnit,
          initialProduct.conversion_ratio ?? 1,
          initialProduct.base_unit || initialProduct.unit || defaultUnit
        ).pack_chain
      );
    } else {
      setProductCode(nextProductCode);
      setSkuBarcode('');
      setName(initialName || '');
      setAliases([]);
      setAliasInput('');
      setCompanyId('');
      setCategoryId('');
      setDefaultTaxRate('');
      setMrp('');
      setLastRate('');
      setPackChain([{ unit: defaultUnit }]);
    }

    setErrors({});
    setShowNewCompany(false);
    setNewCompanyName('');
    setShowNewCategory(false);
    setNewCategoryName('');
  }, [isOpen, initialProduct, initialName, nextProductCode, defaultUnit]);

  const availableSlabs = useMemo(() => {
    const set = new Set(activeTaxSlabs);
    if (defaultTaxRate !== '') {
      const numeric = Number(defaultTaxRate);
      if (allTaxSlabs.includes(numeric)) set.add(numeric);
    }
    return [...set].sort((a, b) => a - b);
  }, [activeTaxSlabs, allTaxSlabs, defaultTaxRate]);

  const packPreview = useMemo(() => {
    if (!packChain.length) return defaultUnit;
    if (packChain.length === 1) return `1 ${packChain[0].unit}`;
    let cumulative = 1;
    const parts = [`1 ${packChain[0].unit}`];
    for (let i = 1; i < packChain.length; i += 1) {
      const ratio = Number(packChain[i].conversionRatio) || 1;
      cumulative *= ratio;
      parts.push(`${Number(cumulative.toFixed(3))} ${packChain[i].unit}`);
    }
    return parts.join(' = ');
  }, [packChain, defaultUnit]);

  const handleAddAlias = () => {
    if (!aliasInput.trim()) return;
    setAliases((prev) => normalizeAliases([...prev, aliasInput]));
    setAliasInput('');
  };

  const handleAliasKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      handleAddAlias();
    }
  };

  const handleRemoveAlias = (target) => {
    setAliases((prev) => prev.filter((item) => item !== target));
  };

  const handleCreateInlineCompany = async () => {
    const result = await createCompany({ name: newCompanyName });
    if (!result.ok) {
      if (result.errorCode === 'duplicateName' && result.existing) {
        setCompanyId(result.existing.id);
        setShowNewCompany(false);
        setNewCompanyName('');
        return;
      }
      toast.error(
        result.errorCode === 'nameRequired'
          ? t('companies.nameRequired')
          : result.message || t('newBill.errors.saveFailed')
      );
      return;
    }
    setCompanyId(result.record.id);
    setShowNewCompany(false);
    setNewCompanyName('');
    toast.success(t('companies.createdSuccess', { name: result.record.name }));
  };

  const handleCreateInlineCategory = async () => {
    const result = await createCategory({ name: newCategoryName });
    if (!result.ok) {
      if (result.errorCode === 'duplicateName' && result.existing) {
        setCategoryId(result.existing.id);
        setShowNewCategory(false);
        setNewCategoryName('');
        return;
      }
      toast.error(
        result.errorCode === 'nameRequired'
          ? t('categories.nameRequired')
          : result.message || t('newBill.errors.saveFailed')
      );
      return;
    }
    setCategoryId(result.record.id);
    setShowNewCategory(false);
    setNewCategoryName('');
    toast.success(t('categories.createdSuccess', { name: result.record.name }));
  };

  const handleAddPackLevel = () => {
    const lastUnit = packChain[packChain.length - 1]?.unit || defaultUnit;
    const nextUnit =
      units.find((u) => u.symbol !== lastUnit)?.symbol || defaultUnit;
    setPackChain((prev) => [...prev, { unit: nextUnit, conversionRatio: 1 }]);
  };

  const handleUpdatePackLevel = (index, patch) => {
    setPackChain((prev) =>
      prev.map((level, idx) => (idx === index ? { ...level, ...patch } : level))
    );
  };

  const handleRemovePackLevel = (index) => {
    if (index === 0) return;
    setPackChain((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const cleanName = name.trim();
    const cleanCode = productCode.trim();
    const numericMrp = mrp === '' ? 0 : Number(mrp);
    const numericLastRate = lastRate === '' ? 0 : Number(lastRate);

    if (!cleanName) {
      nextErrors.name = t('products.form.errors.nameRequired');
    }
    if (!cleanCode) {
      nextErrors.productCode = t('products.form.errors.codeRequired');
    }
    if (!Number.isFinite(numericMrp) || numericMrp < 0) {
      nextErrors.mrp = t('products.form.errors.invalidMrp');
    }
    if (!Number.isFinite(numericLastRate) || numericLastRate < 0) {
      nextErrors.lastRate = t('products.form.errors.invalidPrice');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const finalAliases = normalizeAliases(
      aliasInput.trim() ? [...aliases, aliasInput] : aliases
    );
    const normalizedPack = normalizePackChain(packChain, defaultUnit);

    const payload = {
      product_id: cleanCode,
      sku_barcode: skuBarcode.trim() || null,
      name: cleanName,
      aliases: finalAliases,
      company_id: companyId || null,
      category_id: categoryId || null,
      default_tax_rate: defaultTaxRate === '' ? null : Number(defaultTaxRate),
      mrp: numericMrp,
      pack_chain: normalizedPack.pack_chain,
      unit: normalizedPack.unit,
      conversion_ratio: normalizedPack.conversion_ratio,
      base_unit: normalizedPack.base_unit,
    };

    if (!isEdit || canViewKhareedRate) {
      payload.last_purchase_price = numericLastRate;
    }

    const result = isEdit
      ? await updateProduct(initialProduct.id, payload)
      : await createProduct(payload);

    if (!result.ok) {
      if (result.errorCode === 'duplicateCode') {
        setErrors({ productCode: t('products.form.errors.duplicateCode') });
      } else if (result.errorCode === 'nameRequired') {
        setErrors({ name: t('products.form.errors.nameRequired') });
      } else {
        toast.error(result.message || t('newBill.errors.saveFailed'));
      }
      return;
    }

    toast.success(
      isEdit
        ? t('products.form.updatedSuccess', { name: result.product.name })
        : t('products.form.createdSuccess', {
            name: result.product.name,
            code: result.product.product_id,
          })
    );
    onSaved?.(result.product);
    onClose?.();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={isEdit ? t('products.form.editTitle') : t('products.form.createTitle')}
      subtitle={isQuickCreate ? t('products.form.quickSubtitle') : undefined}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            form="product-master-form"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Package className="h-3.5 w-3.5" />
            <span>
              {isEdit ? t('products.form.saveEditBtn') : t('products.form.saveCreateBtn')}
            </span>
          </button>
        </>
      }
    >
      <form id="product-master-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Code + Barcode */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('products.form.codeLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={productCode}
              onChange={(e) => {
                setProductCode(e.target.value);
                if (errors.productCode) {
                  setErrors((prev) => ({ ...prev, productCode: undefined }));
                }
              }}
              placeholder={t('products.form.codePlaceholder')}
              className={`w-full rounded-xl border bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm ${
                errors.productCode
                  ? 'border-red-500 focus:ring-red-500/20'
                  : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
              }`}
            />
            {errors.productCode && (
              <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                {errors.productCode}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('products.form.barcodeLabel')}
            </label>
            <input
              type="text"
              value={skuBarcode}
              onChange={(e) => setSkuBarcode(e.target.value)}
              placeholder={t('products.form.barcodePlaceholder')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm"
            />
          </div>
        </div>

        {/* Canonical Name */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('products.form.nameLabel')} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder={t('products.form.namePlaceholder')}
            className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm ${
              errors.name
                ? 'border-red-500 focus:ring-red-500/20'
                : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
            }`}
          />
          {errors.name && (
            <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
              {errors.name}
            </p>
          )}
        </div>

        {/* Aliases */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('products.form.aliasesLabel')}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={aliasInput}
              onChange={(e) => setAliasInput(e.target.value)}
              onKeyDown={handleAliasKeyDown}
              placeholder={t('products.form.aliasesPlaceholder')}
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm"
            />
            <button
              type="button"
              onClick={handleAddAlias}
              className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300 dark:hover:bg-emerald-500/25"
            >
              {t('products.form.addAliasBtn')}
            </button>
          </div>
          {aliases.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {aliases.map((alias) => (
                <span
                  key={alias}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <span>{alias}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveAlias(alias)}
                    aria-label={t('common.delete')}
                    className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-red-600 dark:hover:bg-slate-700 dark:hover:text-red-400"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Optional Company + Category with Inline Create */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('products.form.companyLabel')}
              </label>
              <button
                type="button"
                onClick={() => setShowNewCompany((prev) => !prev)}
                className="text-[11px] font-bold text-emerald-700 hover:underline dark:text-teal-300"
              >
                {t('products.form.inlineNewBtn')}
              </button>
            </div>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900 sm:text-sm"
            >
              <option value="">{t('products.form.blankOption')}</option>
              {companies.map((company) => (
                <option key={company.id} value={company.id}>
                  {company.name}
                </option>
              ))}
            </select>
            {showNewCompany && (
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="text"
                  value={newCompanyName}
                  onChange={(e) => setNewCompanyName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleCreateInlineCompany();
                    }
                  }}
                  placeholder={t('products.form.inlineCompanyPlaceholder')}
                  className="flex-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-emerald-500/40 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateInlineCompany()}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  {t('products.form.inlineAddSave')}
                </button>
              </div>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('products.form.categoryLabel')}
              </label>
              <button
                type="button"
                onClick={() => setShowNewCategory((prev) => !prev)}
                className="text-[11px] font-bold text-emerald-700 hover:underline dark:text-teal-300"
              >
                {t('products.form.inlineNewBtn')}
              </button>
            </div>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900 sm:text-sm"
            >
              <option value="">{t('products.form.blankOption')}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            {showNewCategory && (
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleCreateInlineCategory();
                    }
                  }}
                  placeholder={t('products.form.inlineCategoryPlaceholder')}
                  className="flex-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-emerald-500/40 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateInlineCategory()}
                  className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  {t('products.form.inlineAddSave')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* GST Slab, MRP, Last Khareed Rate */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('products.form.gstLabel')}
            </label>
            <select
              value={defaultTaxRate}
              onChange={(e) => setDefaultTaxRate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900 sm:text-sm"
            >
              <option value="">{t('products.form.gstBlankOption')}</option>
              {availableSlabs.map((slab) => (
                <option key={slab} value={String(slab)}>
                  {slab}%
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('products.form.mrpLabel')}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={mrp}
              onChange={(e) => {
                setMrp(e.target.value);
                if (errors.mrp) setErrors((prev) => ({ ...prev, mrp: undefined }));
              }}
              placeholder="0.00"
              className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-right text-xs font-semibold tabular-nums text-slate-900 focus:bg-white focus:outline-none dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900 sm:text-sm ${
                errors.mrp
                  ? 'border-red-500'
                  : 'border-slate-300 focus:border-emerald-500 dark:border-slate-700'
              }`}
            />
            {errors.mrp && (
              <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                {errors.mrp}
              </p>
            )}
          </div>

          {(!isEdit || canViewKhareedRate) && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('products.form.lastRateLabel')}
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={lastRate}
                onChange={(e) => {
                  setLastRate(e.target.value);
                  if (errors.lastRate) {
                    setErrors((prev) => ({ ...prev, lastRate: undefined }));
                  }
                }}
                placeholder="0.00"
                className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-right text-xs font-semibold tabular-nums text-slate-900 focus:bg-white focus:outline-none dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900 sm:text-sm ${
                  errors.lastRate
                    ? 'border-red-500'
                    : 'border-slate-300 focus:border-emerald-500 dark:border-slate-700'
                }`}
              />
              {errors.lastRate && (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  {errors.lastRate}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Multi-Level Pack Chain Defaults */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {t('products.form.packChainLabel')}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-teal-300">
                {t('products.form.packPreviewLabel')}: <strong>{packPreview}</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={handleAddPackLevel}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300 dark:hover:bg-emerald-500/25"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{t('products.form.addLevelBtn')}</span>
            </button>
          </div>

          <div className="space-y-2">
            {packChain.map((level, index) => {
              const parentUnit = index > 0 ? packChain[index - 1]?.unit : null;
              return (
                <div
                  key={`${index}-${level.unit}`}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
                >
                  {index === 0 ? (
                    <>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        {t('products.form.purchaseUnitLabel')}:
                      </span>
                      <select
                        value={level.unit}
                        onChange={(e) =>
                          handleUpdatePackLevel(0, { unit: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {units.map((u) => (
                          <option key={u.id} value={u.symbol}>
                            {u.symbol} ({u.name})
                          </option>
                        ))}
                      </select>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        1 {parentUnit} =
                      </span>
                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        value={level.conversionRatio ?? 1}
                        onChange={(e) =>
                          handleUpdatePackLevel(index, {
                            conversionRatio: e.target.value,
                          })
                        }
                        aria-label={t('products.form.countPerParent', { unit: parentUnit })}
                        className="w-20 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-right text-xs font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                      <select
                        value={level.unit}
                        onChange={(e) =>
                          handleUpdatePackLevel(index, { unit: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        {units.map((u) => (
                          <option key={u.id} value={u.symbol}>
                            {u.symbol} ({u.name})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemovePackLevel(index)}
                        aria-label={t('newBill.removePackLevel')}
                        className="ml-auto rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
