import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import BillAttachmentWidget from './BillAttachmentWidget';
import BillHeaderForm from './BillHeaderForm';
import BillItemsTable from './BillItemsTable';
import BillSummaryCard from './BillSummaryCard';

export default function NewBillView() {
  const { t } = useTranslation();
  const [billType, setBillType] = useState('GST');

  return (
    <div className="space-y-5">
      {/* Page Title Banner Card */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('newBill.pageTitle')}</h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{t('newBill.pageSubtitle')}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Sparkles className="h-3.5 w-3.5" />
          <span>{t('newBill.quickTip')}</span>
        </span>
      </div>

      <BillHeaderForm billType={billType} onBillTypeChange={setBillType} />

      <BillAttachmentWidget />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BillItemsTable billType={billType} />
        </div>
        <div className="lg:col-span-1">
          <BillSummaryCard billType={billType} />
        </div>
      </div>
    </div>
  );
}
