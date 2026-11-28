import { Calendar, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export default function ReportsView() {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-900/10 text-cyan-900">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('reports.pageTitle')}</h2>
            <p className="text-xs text-slate-500 sm:text-sm">{t('reports.pageSubtitle')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="month"
              defaultValue={new Date().toISOString().slice(0, 7)}
              aria-label={t('reports.periodLabel')}
              className="rounded-xl border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs font-semibold text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t('reports.exportExcel')}</span>
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>{t('reports.exportPdf')}</span>
          </button>
        </div>
      </div>

      {/* CA GST Register Table Preview */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-cyan-900 text-[11px] font-semibold text-white">
              <tr>
                <th className="px-3 py-3">{t('reports.colSr')}</th>
                <th className="px-3 py-3">{t('reports.colSellerName')}</th>
                <th className="px-3 py-3">{t('reports.colGstNumber')}</th>
                <th className="px-3 py-3">{t('reports.colDate')}</th>
                <th className="px-3 py-3">{t('reports.colInvoiceNo')}</th>
                <th className="px-3 py-3 text-right">{t('reports.colCgst')}</th>
                <th className="px-3 py-3 text-right">{t('reports.colSgst')}</th>
                <th className="px-3 py-3 text-right">{t('reports.colTaxable')}</th>
                <th className="px-3 py-3 text-right">{t('reports.colDisc')}</th>
                <th className="px-3 py-3 text-right">{t('reports.colAmount')}</th>
                <th className="px-3 py-3 text-right">{t('reports.colPer')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={11} className="px-6 py-12 text-center">
                  <p className="text-sm font-bold text-slate-800">{t('reports.emptyTitle')}</p>
                  <p className="mt-1 text-xs text-slate-500">{t('reports.emptyDesc')}</p>
                </td>
              </tr>
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50 text-xs font-bold text-slate-900">
              <tr>
                <td colSpan={9} className="px-3 py-3 text-right uppercase tracking-wide">
                  {t('reports.totalLabel')}
                </td>
                <td className="px-3 py-3 text-right tabular-nums text-emerald-700">₹0.00</td>
                <td className="px-3 py-3" />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
