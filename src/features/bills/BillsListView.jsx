import { Calendar, PlusCircle, Receipt, Search } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export default function BillsListView({ onNavigateNewBill }) {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('bills.pageTitle')}</h2>
            <p className="text-xs text-slate-500 sm:text-sm">{t('bills.pageSubtitle')}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNavigateNewBill}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
        >
          <PlusCircle className="h-4 w-4" />
          <span>{t('bills.goToNewBill')}</span>
        </button>
      </div>

      {/* Filter Bar Card */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={t('bills.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>

        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="month"
            defaultValue={new Date().toISOString().slice(0, 7)}
            aria-label={t('bills.monthFilter')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      {/* Table Shell */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">{t('bills.colDate')}</th>
                <th className="px-4 py-3">{t('bills.colInvoice')}</th>
                <th className="px-4 py-3">{t('bills.colSupplier')}</th>
                <th className="px-4 py-3">{t('bills.colType')}</th>
                <th className="px-4 py-3">{t('bills.colPhoto')}</th>
                <th className="px-4 py-3 text-right">{t('bills.colAmount')}</th>
                <th className="px-4 py-3 text-right">{t('bills.colActions')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center">
                  <div className="mx-auto flex max-w-md flex-col items-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <Receipt className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">{t('bills.emptyTitle')}</p>
                    <p className="mt-1 text-xs text-slate-500">{t('bills.emptyDesc')}</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
