import { ListOrdered, Plus } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import BillItemRow from './BillItemRow';

export default function BillItemsTable({ billType = 'GST' }) {
  const { t } = useTranslation();

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ListOrdered className="h-4 w-4" />
          </div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {t('newBill.itemsCardTitle')}
          </h3>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
          {t('newBill.itemsCountBadge', { count: 1 })}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">{t('newBill.productCol')}</th>
              <th className="px-3 py-3">{t('newBill.qtyCol')}</th>
              <th className="px-3 py-3">{t('newBill.rateCol')}</th>
              <th className="px-3 py-3">{t('newBill.gstCol')}</th>
              <th className="px-4 py-3 text-right">{t('newBill.totalCol')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <BillItemRow billType={billType} />
          </tbody>
        </table>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/50 p-4">
        <button
          type="button"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/60 py-2.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
        >
          <Plus className="h-4 w-4" />
          <span>{t('newBill.addLineItem')}</span>
        </button>
      </div>
    </section>
  );
}
