import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Pencil, Phone, Plus, Search, Store, Trash2, Users } from 'lucide-react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { useAppData } from '../../context/AppDataContext';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import db from '../../services/db';
import SellerDetailModal from './SellerDetailModal';
import SellerFormModal from './SellerFormModal';

export default function SellersView({
  focusedSellerRequest = null,
  onFocusedSellerHandled = null,
}) {
  const { t, language } = useTranslation(); const tx = (enText, hiText) => language === 'hi' ? hiText : enText;
  const { sellers, purchaseBills, refreshData } = useAppData(); const { requestOwnerAccess } = useSettings(); const { toast } = useToast();
  const [query, setQuery] = useState(''); const [detail, setDetail] = useState(null); const [editing, setEditing] = useState(null); const [formOpen, setFormOpen] = useState(false); const [deleting, setDeleting] = useState(null); const [busy, setBusy] = useState(false);
  const handledRequestIdRef = useRef(null);

  useEffect(() => {
    if (!focusedSellerRequest?.seller) return;
    if (handledRequestIdRef.current === focusedSellerRequest.requestId) return;
    handledRequestIdRef.current = focusedSellerRequest.requestId;
    const match =
      sellers.find((s) => s.id === focusedSellerRequest.seller.id && s.is_deleted !== true) ||
      focusedSellerRequest.seller;
    setDetail(match);
    onFocusedSellerHandled?.();
  }, [focusedSellerRequest, sellers, onFocusedSellerHandled]);

  const activeDetail = useMemo(
    () =>
      detail
        ? sellers.find((s) => s.id === detail.id && s.is_deleted !== true) || detail
        : null,
    [detail, sellers]
  );
  const visible = useMemo(() => { const needle = query.trim().toLowerCase(); return sellers.filter((seller) => seller.is_deleted !== true && (!needle || [seller.name, seller.address, seller.gstin, seller.phone].some((v) => String(v || '').toLowerCase().includes(needle)))); }, [sellers, query]);
  const countBills = (id) => purchaseBills.filter((bill) => bill.seller_id === id && bill.is_deleted !== true).length;
  const openEdit = (seller) => requestOwnerAccess(tx('Edit supplier', 'सप्लायर बदलें'), () => { setEditing(seller); setFormOpen(true); });
  const askDelete = (seller) => { if (seller.is_cash_default) { toast.warning(tx('Cash Purchase (Default) cannot be deleted.', 'Cash Purchase (Default) को हटाया नहीं जा सकता।')); return; } requestOwnerAccess(tx('Delete supplier', 'सप्लायर हटाएँ'), () => setDeleting(seller)); };
  const handleDelete = async () => { if (!deleting) return; setBusy(true); try { await db.sellers.update(deleting.id, { is_deleted: true, updated_at: new Date().toISOString(), synced: false }); await refreshData(); setDeleting(null); toast.success(tx('Supplier removed.', 'सप्लायर हटा दिया गया।')); } catch (error) { toast.error(error?.message || tx('Supplier could not be removed.', 'सप्लायर नहीं हट पाया।')); } finally { setBusy(false); } };
  return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Users className="h-5 w-5" /></div><div><h2 className="text-lg font-bold text-slate-900">{t('sellers.pageTitle')}</h2><p className="text-xs text-slate-500 sm:text-sm">{t('sellers.pageSubtitle')}</p></div></div><button type="button" onClick={() => { setEditing(null); setFormOpen(true); }} className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-500"><Plus className="h-4 w-4" />{t('sellers.addSellerBtn')}</button></div><div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"><label className="relative block"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('sellers.searchPlaceholder')} className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:bg-white focus:outline-none" /></label></div><div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">{visible.map((seller) => <article key={seller.id} onClick={() => setDetail(seller)} className={`cursor-pointer rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${seller.is_cash_default ? 'border-amber-200' : 'border-slate-200 hover:border-emerald-200'}`}><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 gap-2.5"><div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${seller.is_cash_default ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}><Store className="h-4 w-4" /></div><div className="min-w-0"><h3 className="truncate text-sm font-bold text-slate-900">{seller.name}</h3>{seller.is_cash_default && <span className="mt-1 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{t('sellers.cashDefaultBadge')}</span>}</div></div><span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">{t('sellers.billsCount', { count: countBills(seller.id) })}</span></div>{seller.address && <p className="mt-3 flex gap-1.5 text-xs text-slate-500"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />{seller.address}</p>}<div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500"><span className="font-mono">{seller.gstin || tx('No GSTIN', 'GSTIN नहीं है')}</span>{seller.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{seller.phone}</span>}</div><div className="mt-3 flex justify-end gap-1" onClick={(e) => e.stopPropagation()}><button type="button" onClick={() => openEdit(seller)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-emerald-700" aria-label={tx('Edit supplier', 'सप्लायर बदलें')}><Pencil className="h-4 w-4" /></button>{!seller.is_cash_default && <button type="button" onClick={() => askDelete(seller)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label={tx('Delete supplier', 'सप्लायर हटाएँ')}><Trash2 className="h-4 w-4" /></button>}</div></article>)}</div><SellerFormModal isOpen={formOpen} seller={editing} onClose={() => setFormOpen(false)} onSaved={() => refreshData()} /><SellerDetailModal seller={activeDetail} bills={purchaseBills.filter((bill) => bill.seller_id === activeDetail?.id && bill.is_deleted !== true)} isOpen={Boolean(activeDetail)} onClose={() => setDetail(null)} onEdit={() => { const current = activeDetail; setDetail(null); openEdit(current); }} /><ConfirmDialog isOpen={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={() => void handleDelete()} isLoading={busy} title={tx('Delete supplier?', 'सप्लायर हटाएँ?')} message={tx(`Old bills for ${deleting?.name || ''} will stay safe with their saved supplier details.`, `${deleting?.name || ''} के पुराने बिल सेव जानकारी के साथ सुरक्षित रहेंगे।`)} /></div>;
}
