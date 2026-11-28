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
    <aside className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:sticky lg:top-24">
      <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Calculator className="h-4 w-4" />
        </div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          {t('newBill.summaryCardTitle')}
        </h3>
      </div>

      <div className="space-y-3 text-xs sm:text-sm">
        <div className="flex items-center justify-between text-slate-600">
          <span>{t('newBill.taxableSubtotal')}</span>
          <span className="font-semibold tabular-nums text-slate-900">
            {formatINR(totals.totalTaxable)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-slate-600">
          <span>{t('newBill.billDiscount')}</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={discount}
            onChange={(e) => onDiscountChange?.(e.target.value)}
            placeholder="0.00"
            className="w-24 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-right text-xs font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>

        {billType === 'GST' ? (
          <div className="space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs">
            {totals.taxBreakdown.length === 0 ? (
              <>
                <div className="flex items-center justify-between text-slate-600">
                  <span>{t('newBill.cgstLabel')} (0%)</span>
                  <span className="font-semibold tabular-nums text-slate-800">
                    {formatINR(0)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>{t('newBill.sgstLabel')} (0%)</span>
                  <span className="font-semibold tabular-nums text-slate-800">
                    {formatINR(0)}
                  </span>
                </div>
              </>
            ) : (
              totals.taxBreakdown.map((slab) => (
                <div key={slab.taxRate} className="space-y-1">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      {t('newBill.cgstLabel')} ({slab.perPercent}%)
                    </span>
                    <span className="font-semibold tabular-nums text-slate-800">
                      {formatINR(slab.cgst)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      {t('newBill.sgstLabel')} ({slab.perPercent}%)
                    </span>
                    <span className="font-semibold tabular-nums text-slate-800">
                      {formatINR(slab.sgst)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs font-medium text-amber-800">
            {t('newBill.nonGstZeroTax')}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 pt-3">
          <span className="text-sm font-bold text-slate-900">
            {t('newBill.grandTotal')}
          </span>
          <span className="text-lg font-extrabold tabular-nums text-emerald-700">
            {formatINR(totals.totalAmount)}
          </span>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        <button
          type="button"
          disabled={isSaving}
          onClick={onSave}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>
            {isEditing ? t('newBill.cancelEditBtn') : t('newBill.resetDraftBtn')}
          </span>
        </button>
      </div>
    </aside>
  );
}
