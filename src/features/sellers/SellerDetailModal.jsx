import { Edit3, MapPin, Phone } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import { formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

export default function SellerDetailModal({ seller, bills = [], isOpen, onClose, onEdit }) {
  const { language } = useTranslation();
  const tx = (enText, hiText) => (language === 'hi' ? hiText : enText);
  const { canViewKhareedRate } = useSettings();
  if (!seller) return null;
  const total = bills.reduce(
    (sum, bill) => sum + Number(bill.total_amount ?? bill.totalAmount ?? 0),
    0
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      title={seller.name}
      subtitle={
        seller.is_cash_default
          ? tx('Built-in cash supplier', 'पहले से बना Cash सप्लायर')
          : tx('Supplier details and linked bills', 'सप्लायर की जानकारी और जुड़े बिल')
      }
      footer={
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
        >
          <Edit3 className="h-4 w-4" />
          {tx('Edit Supplier', 'सप्लायर बदलें')}
        </button>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-950/70 sm:grid-cols-2">
          <div>
            <p className="flex gap-1 text-xs text-slate-500 dark:text-slate-400">
              <MapPin className="h-4 w-4 shrink-0 text-emerald-600 dark:text-teal-400" />
              {seller.address || '—'}
            </p>
            <p className="mt-2 flex gap-1 text-xs text-slate-500 dark:text-slate-400">
              <Phone className="h-4 w-4 shrink-0 text-emerald-600 dark:text-teal-400" />
              {seller.phone || '—'}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">GSTIN</p>
            <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
              {seller.gstin || '—'}
            </p>
            <p className="mt-2 text-[10px] font-bold uppercase text-slate-400">
              {tx('Total spend', 'कुल खरीद')}
            </p>
            <p className="text-lg font-black text-emerald-700 dark:text-teal-300">
              {canViewKhareedRate ? formatINR(total) : '••••••'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 text-left text-slate-600 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2">{tx('Date', 'तारीख')}</th>
                <th className="px-3 py-2">{tx('Invoice', 'बिल नंबर')}</th>
                <th className="px-3 py-2">{tx('Type', 'प्रकार')}</th>
                <th className="px-3 py-2 text-right">{tx('Amount', 'रकम')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bills.length ? (
                bills.map((bill) => (
                  <tr key={bill.id} className="text-slate-700 dark:text-slate-200">
                    <td className="px-3 py-2">{formatDateDDMMYYYY(bill.bill_date)}</td>
                    <td className="px-3 py-2 font-mono">
                      {bill.bill_number || tx('Cash Bill', 'कैश बिल')}
                    </td>
                    <td className="px-3 py-2">
                      {bill.bill_type === 'GST' ? 'GST' : 'CASH'}
                    </td>
                    <td className="px-3 py-2 text-right font-bold tabular-nums">
                      {canViewKhareedRate
                        ? formatINR(bill.total_amount ?? bill.totalAmount)
                        : '••••'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    {tx('No linked bills yet.', 'अभी कोई बिल जुड़ा नहीं है।')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Modal>
  );
}
