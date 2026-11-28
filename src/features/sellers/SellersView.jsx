import { MapPin, Phone, Plus, Search, Store, Users } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export default function SellersView() {
  const { t } = useTranslation();

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('sellers.pageTitle')}</h2>
            <p className="text-xs text-slate-500 sm:text-sm">{t('sellers.pageSubtitle')}</p>
          </div>
        </div>

        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500"
        >
          <Plus className="h-4 w-4" />
          <span>{t('sellers.addSellerBtn')}</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder={t('sellers.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Built-in Cash Default Preview Card */}
        <article className="rounded-2xl border border-amber-200/90 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{t('sellers.cashDefaultName')}</h3>
                <span className="mt-0.5 inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                  {t('sellers.cashDefaultBadge')}
                </span>
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
              {t('sellers.billsCount', { count: 0 })}
            </span>
          </div>
        </article>

        {/* Sample Varanasi Supplier Preview Card */}
        <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-emerald-200">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t('sellers.sampleSellerName')}</h3>
              <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                <span>{t('sellers.sampleSellerAddr')}</span>
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              {t('common.active')}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <span className="font-mono text-[11px]">
              {t('sellers.gstinLabel')}: 09AABCG1234A1Z5
            </span>
            <span className="inline-flex items-center gap-1 text-[11px]">
              <Phone className="h-3 w-3 text-slate-400" />
              98390xxxxx
            </span>
          </div>
        </article>

        <div className="flex flex-col justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-center">
          <p className="text-xs text-slate-500">{t('sellers.emptyDesc')}</p>
        </div>
      </div>
    </div>
  );
}
