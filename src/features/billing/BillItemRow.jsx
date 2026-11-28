import { useState } from 'react';
import { Package, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from '../../i18n/useTranslation';

export default function BillItemRow({ billType = 'GST' }) {
  const { t } = useTranslation();
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [rateMode, setRateMode] = useState('NET');

  return (
    <tr className="align-top transition-colors hover:bg-slate-50/70">
      {/* Product Search & Metadata */}
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-2">
          <input
            type="text"
            defaultValue={t('newBill.sampleProductName')}
            placeholder={t('newBill.productSearchPlaceholder')}
            className="w-full min-w-[180px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <button
            type="button"
            className="shrink-0 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100"
          >
            {t('newBill.addQuickProduct')}
          </button>
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 font-mono font-bold text-emerald-800">
            PRD-0001
          </span>
          <span className="text-slate-500">
            {t('newBill.lastKhareedLabel')}:{' '}
            <strong className="tabular-nums text-emerald-700">₹1,416.00</strong>
          </span>
          <span className="text-slate-400">•</span>
          <span className="text-slate-500">
            {t('newBill.mrpLabel')}: <strong className="tabular-nums text-slate-700">₹1,680.00</strong>
          </span>
        </div>
      </td>

      {/* Quantity + Unit + [📦] Breakdown Popover */}
      <td className="px-3 py-3.5">
        <div className="relative flex items-center gap-1.5">
          <input
            type="number"
            defaultValue="2"
            min="0"
            className="w-16 rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-right text-xs font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
          <select
            defaultValue="cs"
            className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
          >
            <option value="cs">cs</option>
            <option value="pcs">pcs</option>
            <option value="box">box</option>
            <option value="kg">kg</option>
          </select>
          <button
            type="button"
            onClick={() => setShowBreakdown((prev) => !prev)}
            title={t('newBill.qtyBreakdown')}
            aria-label={t('newBill.qtyBreakdown')}
            className={clsx(
              'rounded-lg border px-2 py-1.5 text-xs transition',
              showBreakdown
                ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            )}
          >
            <Package className="h-3.5 w-3.5" />
          </button>

          {showBreakdown && (
            <div className="absolute left-0 top-full z-20 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white p-3 text-[11px] shadow-xl">
              <p className="font-bold text-slate-800">{t('newBill.qtyBreakdown')}</p>
              <p className="mt-1 tabular-nums text-emerald-700">{t('newBill.qtyBreakdownSample')}</p>
            </div>
          )}
        </div>
      </td>

      {/* Net Rate / Final Amount Mode */}
      <td className="px-3 py-3.5">
        <div className="flex flex-col gap-1.5">
          <div className="inline-flex w-fit rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setRateMode('NET')}
              className={clsx(
                'rounded-md px-2 py-0.5 transition',
                rateMode === 'NET'
                  ? 'bg-white font-bold text-emerald-700 shadow-xs'
                  : 'font-medium text-slate-500'
              )}
            >
              {t('newBill.entryModeNet')}
            </button>
            <button
              type="button"
              onClick={() => setRateMode('FINAL')}
              className={clsx(
                'rounded-md px-2 py-0.5 transition',
                rateMode === 'FINAL'
                  ? 'bg-white font-bold text-emerald-700 shadow-xs'
                  : 'font-medium text-slate-500'
              )}
            >
              {t('newBill.entryModeFinal')}
            </button>
          </div>

          <input
            type="number"
            defaultValue={rateMode === 'NET' ? '1416.00' : '2973.60'}
            className="w-28 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-right text-xs font-semibold tabular-nums text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>
      </td>

      {/* GST % */}
      <td className="px-3 py-3.5">
        <select
          defaultValue="5"
          disabled={billType === 'NON_GST'}
          className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs font-semibold tabular-nums text-slate-800 disabled:opacity-50"
        >
          <option value="0">0%</option>
          <option value="5">5%</option>
          <option value="18">18%</option>
        </select>
      </td>

      {/* Line Total & Remove */}
      <td className="px-4 py-3.5 text-right">
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs font-bold tabular-nums text-slate-900 sm:text-sm">
            {billType === 'NON_GST' ? '₹2,832.00' : '₹2,973.60'}
          </span>
          <button
            type="button"
            aria-label={t('common.delete')}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}
