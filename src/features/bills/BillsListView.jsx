import { useMemo, useState } from 'react';
import { Calendar, PlusCircle, Receipt, Search } from 'lucide-react';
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
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [type, setType] = useState('ALL');
  const [selectedBill, setSelectedBill] = useState(null);
  const bills = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return purchaseBills.filter((bill) => bill.is_deleted !== true)
      .filter((bill) => !month || String(bill.bill_date || '').startsWith(month))
      .filter((bill) => type === 'ALL' || bill.bill_type === type)
      .filter((bill) => !needle || [bill.bill_number, bill.seller_snapshot?.name].some((value) => String(value || '').toLocaleLowerCase().includes(needle)))
      .sort((a, b) => String(b.bill_date || '').localeCompare(String(a.bill_date || '')) || String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
  }, [purchaseBills, month, query, type]);
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Receipt className="h-5 w-5" /></div><div><h2 className="text-lg font-bold text-slate-900">{t('bills.pageTitle')}</h2><p className="text-xs text-slate-500 sm:text-sm">{t('bills.pageSubtitle')}</p></div></div><button type="button" onClick={onNavigateNewBill} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500"><PlusCircle className="h-4 w-4" />{t('bills.goToNewBill')}</button></div>
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"><div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto]"><label className="relative"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('bills.searchPlaceholder')} className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none" /></label><label className="relative"><Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label={t('bills.monthFilter')} className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none" /></label><div className="flex rounded-xl bg-slate-100 p-1">{['ALL', 'GST', 'CASH'].map((value) => <button key={value} type="button" onClick={() => setType(value)} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${type === value ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500'}`}>{value === 'ALL' ? tx('All', 'सभी') : value}</button>)}</div></div></div>
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">{t('bills.colDate')}</th><th className="px-4 py-3">{t('bills.colInvoice')}</th><th className="px-4 py-3">{t('bills.colSupplier')}</th><th className="px-4 py-3">{t('bills.colType')}</th><th className="px-4 py-3">{t('bills.colPhoto')}</th><th className="px-4 py-3 text-right">{t('bills.colAmount')}</th><th className="px-4 py-3 text-right">{t('bills.colActions')}</th></tr></thead><tbody>{bills.length ? bills.map((bill) => <BillRow key={bill.id} bill={bill} canViewKhareedRate={canViewKhareedRate} onOpen={() => setSelectedBill(bill)} />) : <tr><td colSpan={7} className="px-6 py-12 text-center"><Receipt className="mx-auto mb-3 h-8 w-8 text-slate-300" /><p className="font-bold text-slate-800">{t('bills.emptyTitle')}</p><p className="mt-1 text-slate-500">{t('bills.emptyDesc')}</p></td></tr>}</tbody></table></div></div>
    <BillDetailModal bill={selectedBill} items={billItems.filter((item) => item.bill_id === selectedBill?.id && item.is_deleted !== true)} isOpen={Boolean(selectedBill)} onClose={() => setSelectedBill(null)} onEditBill={onEditBill} />
  </div>;
}
