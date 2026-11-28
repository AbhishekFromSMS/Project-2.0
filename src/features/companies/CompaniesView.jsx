import { Building2, Plus, Search } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export default function CompaniesView() {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('companies.pageTitle')}</h2>
            <p className="text-xs text-slate-500 sm:text-sm">{t('companies.pageSubtitle')}</p>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          <span>{t('companies.addCompanyBtn')}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={t('companies.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-200">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Building2 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{t('companies.sampleCompany')}</h3>
                <p className="text-xs text-slate-500">
                  {t('companies.linkedProducts', { count: 1 })}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              {t('common.previewReady')}
            </span>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              {t('companies.categoriesUsed')}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                {t('companies.sampleCategoryTag')}
              </span>
            </div>
          </div>
        </article>

        <div className="flex flex-col justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-center md:col-span-1 lg:col-span-2">
          <p className="text-sm font-bold text-slate-800">{t('companies.emptyTitle')}</p>
          <p className="mt-1 text-xs text-slate-500">{t('companies.emptyDesc')}</p>
        </div>
      </div>
    </div>
  );
}
