import { ExternalLink, Eye, Image } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

export default function BillRow({ bill, canViewKhareedRate, onOpen }) {
  const { language } = useTranslation();
  const tx = (enText, hiText) => (language === 'hi' ? hiText : enText);

  if (!bill || bill.is_deleted === true) return null;

  const type = bill.bill_type === 'GST' ? 'GST' : 'CASH';
  const hasLocal = Boolean(
    bill.photo_attachment_id ||
      bill.attachment_id ||
      bill.has_photo ||
      bill.photo_blob_id
  );

  return (
    <tr className="border-b border-slate-100 transition hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/70">
      <td className="whitespace-nowrap px-4 py-3 text-slate-600 dark:text-slate-300">
        {formatDateDDMMYYYY(bill.bill_date)}
      </td>
      <td className="px-4 py-3 font-mono font-semibold text-slate-800 dark:text-slate-100">
        {bill.bill_number || tx('Cash Bill', 'कैश बिल')}
      </td>
      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">
        {bill.seller_snapshot?.name || tx('Unknown supplier', 'सप्लायर नहीं मिला')}
      </td>
      <td className="px-4 py-3">
        <span
          className={`rounded-full px-2 py-1 text-[10px] font-bold ${
            type === 'GST'
              ? 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-200'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200'
          }`}
        >
          {type}
        </span>
      </td>
      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
        {bill.photo_link ? (
          <ExternalLink className="h-4 w-4" />
        ) : hasLocal ? (
          <Image className="h-4 w-4" />
        ) : (
          '—'
        )}
      </td>
      <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900 dark:text-slate-100">
        {canViewKhareedRate ? (
          formatINR(bill.total_amount ?? bill.totalAmount)
        ) : (
          <span className="text-slate-400">••••••</span>
        )}
      </td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          onClick={onOpen}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/50"
        >
          <Eye className="h-4 w-4" />
          {tx('View', 'देखें')}
        </button>
      </td>
    </tr>
  );
}
