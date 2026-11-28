import { Calculator, CheckCircle2, RotateCcw } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { formatINR } from '../../utils/formatters';

export default function BillSummaryCard({
  billType = 'GST',
  totals = {
    totalTaxable: 0,
    totalTax: 0,
    discount: 0,
    totalAmount: 0,
    taxBreakdown: [],
  },
  discount = '',
  onDiscountChange,
  onSave,
  onReset,
  isSaving = false,
  isEditing = false,
}) {
  const { t } = useTranslation();

  return (
    <aside className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-md shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/30 lg:sticky lg:top-20">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600" />
      <div className="p-5">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
            <Calculator className="h-4 w-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
            {t('newBill.summaryCardTitle')}
          </h3>
        </div>

        <div className="space-y-3 text-xs sm:text-sm">
          <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
            <span>{t('newBill.taxableSubtotal')}</span>
            <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {formatINR(totals.totalTaxable)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 text-slate-600 dark:text-slate-300">
            <span>{t('newBill.billDiscount')}</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={discount}
              onChange={(e) => onDiscountChange?.(e.target.value)}
              placeholder="0.00"
              className="w-24 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-right text-xs font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          {billType === 'GST' ? (
            <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
              {totals.taxBreakdown.length === 0 ? (
                <>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>{t('newBill.cgstLabel')} (0%)</span>
                    <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {formatINR(0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                    <span>{t('newBill.sgstLabel')} (0%)</span>
                    <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                      {formatINR(0)}
                    </span>
                  </div>
                </>
              ) : (
                totals.taxBreakdown.map((slab) => (
                  <div key={slab.taxRate} className="space-y-1">
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span>
                        {t('newBill.cgstLabel')} ({slab.perPercent}%)
                      </span>
                      <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {formatINR(slab.cgst)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                      <span>
                        {t('newBill.sgstLabel')} ({slab.perPercent}%)
                      </span>
                      <span className="font-semibold tabular-nums text-slate-800 dark:text-slate-200">
                        {formatINR(slab.sgst)}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              {t('newBill.nonGstZeroTax')}
            </div>
          )}

          <div className="flex items-center justify-between rounded-xl border border-emerald-200/70 bg-emerald-50/60 px-3.5 py-3 dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('newBill.grandTotal')}
            </span>
            <span className="text-xl font-black tabular-nums text-emerald-700 dark:text-teal-300">
              {formatINR(totals.totalAmount)}
            </span>
          </div>
        </div>

        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition hover:from-emerald-500 hover:to-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {isSaving
                ? t('ui.processing')
                : isEditing
                ? t('newBill.updateBillBtn')
                : t('newBill.saveBillBtn')}
            </span>
          </button>

          <button
            type="button"
            disabled={isSaving}
            onClick={onReset}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>
              {isEditing ? t('newBill.cancelEditBtn') : t('newBill.resetDraftBtn')}
            </span>
          </button>
        </div>
      </div>
    </aside>
  );
}
