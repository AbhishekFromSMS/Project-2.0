import { Calendar, FileText, Store, UserPlus } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from '../../i18n/useTranslation';

export default function BillHeaderForm({
  header,
  onChange,
  sellers = [],
  errors = {},
  onOpenQuickSeller,
}) {
  const { t } = useTranslation();

  const selectedSeller = sellers.find((seller) => seller.id === header.sellerId);
  const isGstBill = header.billType === 'GST';

  const handleField = (field, value) => {
    onChange?.({ ...header, [field]: value });
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
            <FileText className="h-4 w-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            {t('newBill.headerCardTitle')}
          </h3>
        </div>

        {/* GST vs Cash / Non-GST Segmented Toggle */}
        <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700/80 dark:bg-slate-950/70">
          <button
            type="button"
            onClick={() => handleField('billType', 'GST')}
            className={clsx(
              'rounded-lg px-3.5 py-1.5 text-xs transition-all',
              isGstBill
                ? 'bg-white font-bold text-emerald-700 shadow-xs dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-500/40'
                : 'font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            )}
          >
            {t('newBill.gstBill')}
          </button>
          <button
            type="button"
            onClick={() => handleField('billType', 'NON_GST')}
            className={clsx(
              'rounded-lg px-3.5 py-1.5 text-xs transition-all',
              !isGstBill
                ? 'bg-white font-bold text-amber-700 shadow-xs dark:bg-amber-500/20 dark:text-amber-300 dark:ring-1 dark:ring-amber-500/40'
                : 'font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            )}
          >
            {t('newBill.nonGstCash')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Supplier Selector */}
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t('newBill.supplierLabel')} <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Store className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
              <select
                value={header.sellerId}
                onChange={(e) => handleField('sellerId', e.target.value)}
                className={clsx(
                  'w-full rounded-xl border bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 transition focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900 sm:text-sm',
                  errors.sellerId
                    ? 'border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
                )}
              >
                {sellers.length === 0 && (
                  <option value="">{t('newBill.supplierPlaceholder')}</option>
                )}
                {sellers.map((seller) => (
                  <option key={seller.id} value={seller.id}>
                    {seller.is_cash_default
                      ? t('sellers.cashDefaultName')
                      : seller.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={onOpenQuickSeller}
              title={t('newBill.addQuickSeller')}
              aria-label={t('newBill.addQuickSeller')}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300 dark:hover:bg-emerald-500/25"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          </div>
          {errors.sellerId && (
            <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
              {errors.sellerId}
            </p>
          )}
          {selectedSeller && !selectedSeller.is_cash_default && (
            <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {[
                selectedSeller.gstin ? `GSTIN: ${selectedSeller.gstin}` : '',
                selectedSeller.address || '',
              ]
                .filter(Boolean)
                .join(' • ')}
            </p>
          )}
        </div>

        {/* Invoice No (Required in GST mode, Optional in Cash / Non-GST mode) */}
        <div>
          <label className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <span>
              {t('newBill.invoiceNoLabel')}{' '}
              {isGstBill && <span className="text-red-500">*</span>}
            </span>
            {!isGstBill && (
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                {t('newBill.invoiceNoOptionalHint')}
              </span>
            )}
          </label>
          <input
            type="text"
            value={header.billNumber}
            onChange={(e) => handleField('billNumber', e.target.value)}
            placeholder={
              isGstBill
                ? t('newBill.invoiceNoPlaceholder')
                : t('newBill.invoiceNoOptionalPlaceholder')
            }
            className={clsx(
              'w-full rounded-xl border bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 placeholder-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm',
              errors.billNumber
                ? 'border-red-500 focus:ring-red-500/20'
                : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
            )}
          />
          {errors.billNumber && (
            <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
              {errors.billNumber}
            </p>
          )}
        </div>

        {/* Bill Date */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            {t('newBill.billDateLabel')} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
            <input
              type="date"
              value={header.billDate}
              onChange={(e) => handleField('billDate', e.target.value)}
              className={clsx(
                'w-full rounded-xl border bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 transition focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900 sm:text-sm',
                errors.billDate
                  ? 'border-red-500 focus:ring-red-500/20'
                  : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
              )}
            />
          </div>
          {errors.billDate && (
            <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
              {errors.billDate}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
