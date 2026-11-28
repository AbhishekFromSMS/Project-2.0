import {
  CheckCircle2,
  Clock,
  HardDrive,
  KeyRound,
  Languages,
  Lock,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useSettings } from '../../context/SettingsContext';
import { useNetworkSync } from '../../hooks/useNetworkSync';
import { useTranslation } from '../../i18n/useTranslation';
import OmniSearch from './OmniSearch';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export default function Header({
  shopName,
  shopLocation,
  sidebarCollapsed = false,
  isOnline: isOnlineProp,
  pendingCount: pendingCountProp,
  syncEnabled: syncEnabledProp,
  onSelectProduct,
  onSelectSeller,
}) {
  const { language, toggleLanguage, t } = useTranslation();
  const {
    isOnline: networkOnline,
    pendingCount: networkPending,
    syncEnabled: networkSyncEnabled,
  } = useNetworkSync();
  const {
    enableGlobalSearch,
    isOwner,
    isDark,
    toggleTheme,
    requestOwnerAccess,
    lockToStaff,
  } = useSettings();

  const isOnline = isOnlineProp !== undefined ? isOnlineProp : networkOnline;
  const syncEnabled =
    syncEnabledProp !== undefined ? syncEnabledProp : networkSyncEnabled;
  const pendingCount =
    pendingCountProp !== undefined ? pendingCountProp : networkPending;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/75 bg-white/80 backdrop-blur-xl transition-colors duration-200 dark:border-slate-800/80 dark:bg-slate-950/80">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2.5 sm:gap-3">
          {/* Mobile Shop Identity (< md) OR Desktop Compact Command Badge (md:+) */}
          <div className="flex min-w-0 items-center gap-2.5 md:hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/25">
              <Store className="h-4.5 w-4.5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-sm font-extrabold leading-tight text-slate-900 dark:text-slate-100">
                  {shopName || t('common.shopNameDefault')}
                </h1>
                <span className="shrink-0 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {t('common.posBadge')}
                </span>
              </div>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                <MapPin className="h-3 w-3 shrink-0 text-emerald-600 dark:text-teal-400" />
                <span className="truncate">
                  {shopLocation || t('common.shopLocationDefault')}
                </span>
              </p>
            </div>
          </div>

          {/* Desktop Command Identity Chip */}
          <div className="hidden min-w-0 items-center gap-2.5 md:flex">
            {sidebarCollapsed ? (
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-extrabold text-slate-900 dark:text-slate-100">
                  {shopName || t('common.shopNameDefault')}
                </span>
                <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {t('common.posBadge')}
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-teal-300">
                <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-teal-400" />
                <span>{t('nav.commandCenterBadge')}</span>
              </div>
            )}
          </div>

          {/* Desktop/Tablet OmniSearch */}
          {enableGlobalSearch && (
            <div className="hidden max-w-md flex-1 sm:block">
              <OmniSearch
                onSelectProduct={onSelectProduct}
                onSelectSeller={onSelectSeller}
              />
            </div>
          )}

          {/* Right Command Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Staff / Owner Mode Pill & Switcher */}
            <div className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold',
                  isOwner
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                    : 'bg-white text-slate-700 shadow-2xs dark:bg-slate-800 dark:text-slate-200'
                )}
              >
                {isOwner ? (
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-teal-400" />
                ) : (
                  <User className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                )}
                <span>
                  {isOwner ? t('header.ownerModeBadge') : t('header.staffModeBadge')}
                </span>
              </span>

              {isOwner ? (
                <button
                  type="button"
                  onClick={() => lockToStaff()}
                  title={t('header.lockToStaff')}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <Lock className="h-3 w-3" />
                  <span className="hidden xl:inline">{t('header.lockToStaff')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => requestOwnerAccess(t('auth.switchToOwnerAction'))}
                  title={t('header.switchToOwner')}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:text-teal-300 dark:hover:bg-emerald-500/10"
                >
                  <KeyRound className="h-3 w-3" />
                  <span className="hidden xl:inline">{t('header.switchToOwner')}</span>
                </button>
              )}
            </div>

            {/* Honest Sync / Network Status Pills */}
            {syncEnabled ? (
              <>
                <div
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-semibold transition-colors sm:px-2.5',
                    isOnline
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                  )}
                  title={isOnline ? t('common.online') : t('common.offline')}
                >
                  {isOnline ? (
                    <Wifi className="h-3.5 w-3.5 text-emerald-600 dark:text-teal-400" />
                  ) : (
                    <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                  )}
                  <span className="hidden xl:inline">
                    {isOnline ? t('common.online') : t('common.offline')}
                  </span>
                </div>

                <div
                  className={cn(
                    'hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold lg:inline-flex',
                    pendingCount > 0
                      ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  )}
                >
                  {pendingCount > 0 ? (
                    <>
                      <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      <span>{t('header.pendingLabel', { count: pendingCount })}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-teal-400" />
                      <span>{t('common.synced')}</span>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div
                title={t('header.localReadyTitle')}
                className="hidden items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 lg:inline-flex"
              >
                <HardDrive className="h-3.5 w-3.5 text-emerald-600 dark:text-teal-400" />
                <span>{t('header.localReady')}</span>
                <span
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    isOnline ? 'bg-emerald-500 dark:bg-teal-400' : 'bg-amber-500'
                  )}
                  title={isOnline ? t('common.online') : t('common.offline')}
                />
              </div>
            )}

            {/* 1-Click Sun / Moon Theme Toggle Pill */}
            <button
              type="button"
              onClick={() => void toggleTheme()}
              title={isDark ? t('header.themeToggleToLight') : t('header.themeToggleToDark')}
              aria-label={
                isDark ? t('header.themeToggleToLight') : t('header.themeToggleToDark')
              }
              aria-pressed={isDark}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-100/90 px-2.5 text-[11px] font-bold text-slate-700 shadow-2xs transition hover:border-emerald-300 hover:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-emerald-500/40 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden xl:inline">{t('header.lightShort')}</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-slate-600" />
                  <span className="hidden xl:inline">{t('header.darkShort')}</span>
                </>
              )}
            </button>

            {/* 1-Click Eng / हिं Language Toggle */}
            <button
              type="button"
              onClick={toggleLanguage}
              title={t('header.langToggleTitle')}
              aria-label={t('header.langToggleTitle')}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200/90 bg-slate-100/90 p-0.5 text-xs font-bold shadow-2xs transition hover:border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-500/40"
            >
              <Languages className="ml-1.5 hidden h-3.5 w-3.5 text-slate-500 dark:text-slate-400 xl:inline" />
              <span
                className={cn(
                  'rounded-lg px-2 py-1 text-[11px] transition-colors',
                  language === 'en'
                    ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                )}
              >
                Eng
              </span>
              <span
                className={cn(
                  'rounded-lg px-2 py-1 text-[11px] transition-colors',
                  language === 'hi'
                    ? 'bg-emerald-600 text-white shadow-xs dark:bg-emerald-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                )}
              >
                हिं
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Second Row OmniSearch */}
        {enableGlobalSearch && (
          <div className="mt-2.5 sm:hidden">
            <OmniSearch
              onSelectProduct={onSelectProduct}
              onSelectSeller={onSelectSeller}
            />
          </div>
        )}
      </div>
    </header>
  );
}
