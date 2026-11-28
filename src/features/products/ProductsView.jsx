import { Package, Plus, Search } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export default function ProductsView() {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Package className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('products.pageTitle')}</h2>
            <p className="text-xs text-slate-500 sm:text-sm">{t('products.pageSubtitle')}</p>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          <span>{t('products.addProductBtn')}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={t('products.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">{t('products.colCode')}</th>
                <th className="px-4 py-3">{t('products.colName')}</th>
                <th className="px-4 py-3">{t('products.colPack')}</th>
                <th className="px-4 py-3 text-right">{t('products.colLastRate')}</th>
                <th className="px-4 py-3 text-right">{t('products.colMrp')}</th>
                <th className="px-4 py-3">{t('products.colSupplier')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-slate-50/40">
                <td className="px-4 py-3.5">
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800">
                    PRD-0001
                  </span>
                </td>
                <td className="px-4 py-3.5 font-semibold text-slate-900">
                  {t('newBill.sampleProductName')}
                </td>
                <td className="px-4 py-3.5 text-slate-600">{t('products.samplePack')}</td>
                <td className="px-4 py-3.5 text-right font-bold tabular-nums text-emerald-700">
                  ₹1,416.00
                </td>
                <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-700">
                  ₹1,680.00
                </td>
                <td className="px-4 py-3.5 text-slate-600">{t('newBill.sampleSellerHint')}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
          <strong className="text-slate-700">{t('products.emptyTitle')}:</strong>{' '}
          {t('products.emptyDesc')}
        </div>
      </div>
    </div>
  );
}
