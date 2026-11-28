import { useMemo, useState } from 'react';
import { Calendar, PlusCircle, Receipt, RotateCcw, Search } from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import BillDetailModal from './BillDetailModal';
import BillRow from './BillRow';

export default function BillsListView({ onNavigateNewBill, onEditBill }) {
  const { t, language } = useTranslation();
  const tx = (enText, hiText) => (language === 'hi' ? hiText : enText);
  const { purchaseBills, billItems } = useAppData();
  const { canViewKhareedRate } = useSettings();
  const [query, setQuery] = useState('');
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [type, setType] = useState('ALL');
  const [selectedBill, setSelectedBill] = useState(null);

  const activeBills = useMemo(
    () => purchaseBills.filter((bill) => bill.is_deleted !== true),
    [purchaseBills]
  );

  const bills = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return activeBills
      .filter((bill) => !month || String(bill.bill_date || '').startsWith(month))
      .filter((bill) => {
        if (type === 'ALL') return true;
        if (type === 'GST') return bill.bill_type === 'GST';
        return bill.bill_type !== 'GST';
      })
      .filter(
        (bill) =>
          !needle ||
          [bill.bill_number, bill.seller_snapshot?.name].some((value) =>
            String(value || '').toLocaleLowerCase().includes(needle)
          )
      )
      .sort(
        (a, b) =>
          String(b.bill_date || '').localeCompare(String(a.bill_date || '')) ||
          String(b.updated_at || '').localeCompare(String(a.updated_at || ''))
      );
  }, [activeBills, month, query, type]);

  const activeSelectedBill = useMemo(
    () =>
      selectedBill
        ? activeBills.find((bill) => bill.id === selectedBill.id) || null
        : null,
    [activeBills, selectedBill]
  );

  const hasActiveFilters = Boolean(query.trim() || month || type !== 'ALL');

  const handleClearFilters = () => {
    setQuery('');
    setMonth('');
    setType('ALL');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{t('bills.pageTitle')}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">{t('bills.pageSubtitle')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onNavigateNewBill}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500"
        >
          <PlusCircle className="h-4 w-4" />
          {t('bills.goToNewBill')}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('bills.searchPlaceholder')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                aria-label={t('bills.monthFilter')}
                className="w-44 rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                setMonth((prev) =>
                  prev ? '' : new Date().toISOString().slice(0, 7)
                )
              }
              className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                month === ''
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:border-emerald-500/50 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {t('bills.allMonths')}
            </button>
          </div>

          <div className="flex w-fit rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
            {[
              { id: 'ALL', label: tx('All', 'सभी') },
              { id: 'GST', label: 'GST' },
              { id: 'CASH', label: t('bills.typeFilterCash') },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setType(chip.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  type === chip.id
                    ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-800 dark:text-emerald-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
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
              {bills.length ? (
                bills.map((bill) => (
                  <BillRow
                    key={bill.id}
                    bill={bill}
                    canViewKhareedRate={canViewKhareedRate}
                    onOpen={() => setSelectedBill(bill)}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <Receipt className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                    {activeBills.length > 0 && hasActiveFilters ? (
                      <>
                          <p className="font-bold text-slate-800 dark:text-slate-100">
                          {month
                            ? t('bills.emptyMonthTitle', { month })
                            : tx('No matching bills found', 'कोई मिलता बिल नहीं मिला')}
                        </p>
                           <p className="mx-auto mt-1 max-w-md text-slate-500 dark:text-slate-400">
                          {t('bills.emptyMonthDesc')}
                        </p>
                        <div className="mt-4 flex flex-wrap justify-center gap-2">
                          {month && (
                            <button
                              type="button"
                              onClick={() => setMonth('')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                            >
                              <Calendar className="h-3.5 w-3.5" />
                              <span>{t('bills.showAllMonths')}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleClearFilters}
                             className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>{t('bills.clearFilters')}</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="font-bold text-slate-800 dark:text-slate-100">{t('bills.emptyTitle')}</p>
                        <p className="mt-1 text-slate-500 dark:text-slate-400">{t('bills.emptyDesc')}</p>
                      </>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <BillDetailModal
        bill={activeSelectedBill}
        items={billItems.filter(
          (item) => item.bill_id === activeSelectedBill?.id && item.is_deleted !== true
        )}
        isOpen={Boolean(activeSelectedBill)}
        onClose={() => setSelectedBill(null)}
        onEditBill={(bill) => {
          setSelectedBill(null);
          onEditBill?.(bill);
        }}
      />
    </div>
  );
}
