import { useMemo, useState } from 'react';
import { Calendar, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useToast } from '../../components/ui/Toast';
import { useAppData } from '../../context/AppDataContext';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import { downloadExcelRegister } from '../../services/exportExcelService';
import { downloadPdfRegister } from '../../services/exportPdfService';
import { buildGstPurchaseRegister } from '../../services/registerService';
import RegisterTable from './RegisterTable';

export default function ReportsView() {
  const { t, language } = useTranslation();
  const tx = (enText, hiText) => (language === 'hi' ? hiText : enText);
  const { purchaseBills } = useAppData();
  const { requestOwnerAccess } = useSettings();
  const { toast } = useToast();
  const [mode, setMode] = useState('month');
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [busy, setBusy] = useState(false);

  const register = useMemo(() => {
    try {
      return buildGstPurchaseRegister({
        bills: purchaseBills,
        month: mode === 'month' ? month : undefined,
        startDate: mode === 'range' ? startDate : undefined,
        endDate: mode === 'range' ? endDate : undefined,
      });
    } catch {
      return { rows: [], totals: {} };
    }
  }, [purchaseBills, mode, month, startDate, endDate]);

  const exportFile = (kind) =>
    requestOwnerAccess(
      tx(`Export ${kind.toUpperCase()} report`, `${kind.toUpperCase()} रिपोर्ट निकालें`),
      async () => {
        if (!register.rows.length) {
          toast.warning(
            tx('No GST bills found for selected period.', 'चुने समय में कोई GST बिल नहीं मिला।')
          );
          return;
        }
        setBusy(true);
        try {
          const label = mode === 'month' ? month : `${startDate || 'start'}-${endDate || 'end'}`;
          if (kind === 'excel') {
            await downloadExcelRegister(register, `gst-purchase-register-${label}.xlsx`);
          } else {
            downloadPdfRegister(register, `gst-purchase-register-${label}.pdf`);
          }
          toast.success(
            tx(`${kind.toUpperCase()} report downloaded.`, `${kind.toUpperCase()} रिपोर्ट डाउनलोड हो गई।`)
          );
        } catch (error) {
          toast.error(error?.message || tx('Unable to save report.', 'रिपोर्ट सेव नहीं हो पाई।'));
        } finally {
          setBusy(false);
        }
      }
    );

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-900/10 text-cyan-900 dark:bg-cyan-500/15 dark:text-cyan-300">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                {t('reports.pageTitle')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                {t('reports.pageSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              disabled={busy}
              type="button"
              onClick={() => exportFile('excel')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
            >
              <Download className="h-3.5 w-3.5" />
              {t('reports.exportExcel')}
            </button>
            <button
              disabled={busy}
              type="button"
              onClick={() => exportFile('pdf')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
            >
              <FileText className="h-3.5 w-3.5" />
              {t('reports.exportPdf')}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-950">
            <button
              type="button"
              onClick={() => setMode('month')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                mode === 'month'
                  ? 'bg-white text-cyan-900 shadow-sm dark:bg-slate-800 dark:text-cyan-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tx('Month', 'महीना')}
            </button>
            <button
              type="button"
              onClick={() => setMode('range')}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                mode === 'range'
                  ? 'bg-white text-cyan-900 shadow-sm dark:bg-slate-800 dark:text-cyan-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {tx('Custom dates', 'अपनी तारीखें')}
            </button>
          </div>

          {mode === 'month' ? (
            <label className="relative">
              <Calendar className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
              />
            </label>
          ) : (
            <>
              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {tx('From', 'से')}
                <input
                  type="date"
                  value={startDate}
                  max={endDate || undefined}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 block rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </label>
              <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {tx('To', 'तक')}
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 block rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:bg-slate-900"
                />
              </label>
            </>
          )}
        </div>
      </div>

      <RegisterTable register={register} />
    </div>
  );
}
