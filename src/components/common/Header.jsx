import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Languages, MapPin, Store, Wifi, WifiOff } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTranslation } from '../../i18n/useTranslation';
import OmniSearch from './OmniSearch';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export default function Header({
  shopName,
  shopLocation,
  isOnline: isOnlineProp,
  pendingCount = 0,
}) {
  const { language, toggleLanguage, t } = useTranslation();
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const isOnline = isOnlineProp !== undefined ? isOnlineProp : browserOnline;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3">
          {/* Shop Identity */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/25">
              <Store className="h-5 w-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-sm font-bold leading-tight text-slate-900 sm:text-base">
                  {shopName || t('common.shopNameDefault')}
                </h1>
                <span className="shrink-0 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-800">
                  {t('common.posBadge')}
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-slate-500 sm:text-xs">
                <MapPin className="h-3 w-3 shrink-0 text-emerald-600" />
                <span className="truncate">{shopLocation || t('common.shopLocationDefault')}</span>
              </p>
            </div>
          </div>

          {/* Desktop/Tablet OmniSearch */}
          <div className="hidden max-w-md flex-1 sm:block">
            <OmniSearch />
          </div>

          {/* Status Pills + 1-Click Eng / हिं Toggle */}
          <div className="flex shrink-0 items-center gap-2">
            {/* Online / Offline Status Pill */}
            <div
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                isOnline
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              )}
            >
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-amber-600" />
              )}
              <span className="hidden sm:inline">
                {isOnline ? t('common.online') : t('common.offline')}
              </span>
            </div>

            {/* Pending Sync Pill */}
            <div
              className={cn(
                'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold lg:inline-flex',
                pendingCount > 0
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              )}
            >
              {pendingCount > 0 ? (
                <>
                  <Clock className="h-3.5 w-3.5 text-amber-600" />
                  <span>{t('header.pendingLabel', { count: pendingCount })}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{t('common.synced')}</span>
                </>
              )}
            </div>

            {/* 1-Click Eng / हिं Language Toggle */}
            <button
              type="button"
              onClick={toggleLanguage}
              title={t('header.langToggleTitle')}
              aria-label={t('header.langToggleTitle')}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold shadow-xs transition hover:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              <Languages className="ml-1.5 hidden h-3.5 w-3.5 text-slate-500 sm:inline" />
              <span
                className={cn(
                  'rounded-lg px-2 py-1 text-[11px] transition-colors',
                  language === 'en'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                Eng
              </span>
              <span
                className={cn(
                  'rounded-lg px-2 py-1 text-[11px] transition-colors',
                  language === 'hi'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                )}
              >
                हिं
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Second Row OmniSearch */}
        <div className="mt-2.5 sm:hidden">
          <OmniSearch />
        </div>
      </div>
    </header>
  );
}
