import { Calendar, FileText, Store, UserPlus } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from '../../i18n/useTranslation';

export default function BillHeaderForm({ billType, onBillTypeChange }) {
  const { t } = useTranslation();

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <FileText className="h-4 w-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {t('newBill.headerCardTitle')}
          </h3>
        </div>

        {/* GST vs Cash / Non-GST Segmented Toggle */}
        <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onBillTypeChange?.('GST')}
            className={clsx(
              'rounded-lg px-3 py-1.5 text-xs transition-all',
              billType === 'GST'
                ? 'bg-white font-bold text-emerald-700 shadow-xs'
                : 'font-medium text-slate-500 hover:text-slate-800'
            )}
          >
            {t('newBill.gstBill')}
          </button>
          <button
            type="button"
            onClick={() => onBillTypeChange?.('NON_GST')}
            className={clsx(
              'rounded-lg px-3 py-1.5 text-xs transition-all',
              billType === 'NON_GST'
                ? 'bg-white font-bold text-amber-700 shadow-xs'
                : 'font-medium text-slate-500 hover:text-slate-800'
            )}
          >
            {t('newBill.nonGstCash')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Supplier Selector */}
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">
            {t('newBill.supplierLabel')} <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Store className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <select
                defaultValue="cash"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:text-sm"
              >
                <option value="cash">{t('newBill.supplierPlaceholder')}</option>
                <option value="gupta">{t('newBill.sampleSellerHint')}</option>
              </select>
            </div>
            <button
              type="button"
              title={t('newBill.addQuickSeller')}
              aria-label={t('newBill.addQuickSeller')}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 transition hover:bg-emerald-100"
            >
              <UserPlus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Invoice No */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">
            {t('newBill.invoiceNoLabel')} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            placeholder={t('newBill.invoiceNoPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:text-sm"
          />
        </div>

        {/* Bill Date */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-600">
            {t('newBill.billDateLabel')} <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="date"
              defaultValue={new Date().toISOString().slice(0, 10)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:text-sm"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
