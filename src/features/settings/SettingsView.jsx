import CloudCard from './CloudCard';
import {
  Camera,
  KeyRound,
  Languages,
  Lock,
  Moon,
  Package,
  Palette,
  Percent,
  Ruler,
  Search,
  Settings,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import BackupRestoreCard from './BackupRestoreCard';
import UnitsManager from './UnitsManager';

function ToggleRow({ label, hint, enabled, onToggle }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-slate-700 dark:text-slate-200 sm:text-sm">
          {label}
        </span>
        {hint && (
          <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
            {hint}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
        className={clsx(
          'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition focus:outline-none focus:ring-2 focus:ring-emerald-500/30',
          enabled
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-teal-300'
            : 'border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
        )}
      >
        <span
          className={clsx(
            'h-2 w-2 rounded-full',
            enabled ? 'bg-emerald-500 dark:bg-teal-400' : 'bg-slate-400 dark:bg-slate-500'
          )}
        />
        <span>{enabled ? t('settings.enabledPill') : t('settings.disabledPill')}</span>
      </button>
    </div>
  );
}

export default function SettingsView() {
  const { t } = useTranslation();
  const {
    settings,
    allTaxSlabs,
    language,
    setLanguage,
    theme,
    setTheme,
    isOwner,
    toggleSetting,
    toggleTaxSlab,
    requestOwnerAccess,
    lockToStaff,
  } = useSettings();

  const handleProtectedAction = (actionLabel, fn) => {
    requestOwnerAccess(actionLabel || t('settings.unlockSettingsAction'), () => {
      void fn();
    });
  };

  return (
    <div className="space-y-5">
      {/* Page Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-white to-emerald-50/40 px-5 py-4 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/25">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              {t('settings.pageTitle')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              {t('settings.pageSubtitle')}
            </p>
          </div>
        </div>

        {/* Role Status + Quick Toggle */}
        <div
          className={clsx(
            'flex flex-wrap items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs',
            isOwner
              ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200'
              : 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-200'
          )}
        >
          {isOwner ? (
            <>
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-teal-400" />
              <span className="font-semibold">{t('settings.ownerUnlockedBanner')}</span>
              <button
                type="button"
                onClick={() => lockToStaff()}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-50 dark:border-emerald-500/40 dark:bg-slate-900 dark:text-teal-300 dark:hover:bg-slate-800"
              >
                <Lock className="h-3 w-3" />
                <span>{t('header.lockToStaff')}</span>
              </button>
            </>
          ) : (
            <>
              <Lock className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="font-semibold">{t('settings.ownerRequiredBanner')}</span>
              <button
                type="button"
                onClick={() => requestOwnerAccess(t('settings.unlockSettingsAction'))}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs transition hover:bg-emerald-500"
              >
                <KeyRound className="h-3 w-3" />
                <span>{t('settings.unlockToEditBtn')}</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Appearance (Light / Dark) Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('settings.appearanceCardTitle')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('settings.appearanceCardDesc')}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void setTheme('light')}
              aria-pressed={theme === 'light'}
              className={clsx(
                'flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition',
                theme === 'light'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs ring-1 ring-emerald-500/30 dark:border-emerald-500 dark:bg-emerald-500/15 dark:text-teal-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300">
                <Sun className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold sm:text-sm">
                  {t('settings.lightThemeOption')}
                </span>
                <span className="block truncate text-[11px] opacity-75">
                  {t('settings.lightThemeHint')}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => void setTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={clsx(
                'flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition',
                theme === 'dark'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs ring-1 ring-emerald-500/30 dark:border-emerald-500 dark:bg-emerald-500/15 dark:text-teal-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-teal-300 dark:bg-slate-800 dark:text-teal-300">
                <Moon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold sm:text-sm">
                  {t('settings.darkThemeOption')}
                </span>
                <span className="block truncate text-[11px] opacity-75">
                  {t('settings.darkThemeHint')}
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* Language Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
              <Languages className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('settings.languageCardTitle')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('settings.languageCardDesc')}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void setLanguage('en')}
              className={clsx(
                'rounded-xl border px-4 py-3 text-xs font-bold transition sm:text-sm',
                language === 'en'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs ring-1 ring-emerald-500/30 dark:border-emerald-500 dark:bg-emerald-500/15 dark:text-teal-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              {t('settings.englishOption')}
            </button>
            <button
              type="button"
              onClick={() => void setLanguage('hi')}
              className={clsx(
                'rounded-xl border px-4 py-3 text-xs font-bold transition sm:text-sm',
                language === 'hi'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs ring-1 ring-emerald-500/30 dark:border-emerald-500 dark:bg-emerald-500/15 dark:text-teal-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-800'
              )}
            >
              {t('settings.hindiOption')}
            </button>
          </div>
        </section>

        {/* Active GST Tax Slabs Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
              <Percent className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('settings.slabsCardTitle')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('settings.slabsCardDesc')}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {allTaxSlabs.map((rate) => {
              const active = settings.activeTaxSlabs.includes(rate);
              return (
                <button
                  key={rate}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    handleProtectedAction(t('settings.slabsCardTitle'), () =>
                      toggleTaxSlab(rate)
                    )
                  }
                  className={clsx(
                    'rounded-xl border px-4 py-2 text-xs font-bold tabular-nums transition focus:outline-none focus:ring-2 focus:ring-emerald-500/30',
                    active
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs dark:border-emerald-500 dark:bg-emerald-500/15 dark:text-teal-300'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400 dark:hover:bg-slate-800'
                  )}
                >
                  {rate}%
                </button>
              );
            })}
          </div>
        </section>

        {/* Billing & Quantity */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
              <Package className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('settings.billingCardTitle')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <ToggleRow
              label={t('settings.toggleQtyBreakdown')}
              enabled={settings.enableQuantityBreakdown}
              onToggle={() =>
                handleProtectedAction(t('settings.billingCardTitle'), () =>
                  toggleSetting('enableQuantityBreakdown')
                )
              }
            />
          </div>
        </section>

        {/* Attachments & Media */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
              <Camera className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('settings.mediaCardTitle')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <ToggleRow
              label={t('settings.toggleBillPhoto')}
              enabled={settings.enableBillPhoto}
              onToggle={() =>
                handleProtectedAction(t('settings.mediaCardTitle'), () =>
                  toggleSetting('enableBillPhoto')
                )
              }
            />
            <ToggleRow
              label={t('settings.toggleCameraCapture')}
              enabled={settings.enableCameraCapture}
              onToggle={() =>
                handleProtectedAction(t('settings.mediaCardTitle'), () =>
                  toggleSetting('enableCameraCapture')
                )
              }
            />
            <ToggleRow
              label={t('settings.togglePhotoLink')}
              enabled={settings.enablePhotoLink}
              onToggle={() =>
                handleProtectedAction(t('settings.mediaCardTitle'), () =>
                  toggleSetting('enablePhotoLink')
                )
              }
            />
          </div>
        </section>

        {/* Search & Staff Visibility */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
              <Search className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('settings.searchCardTitle')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <ToggleRow
              label={t('settings.toggleGlobalSearch')}
              enabled={settings.enableGlobalSearch}
              onToggle={() =>
                handleProtectedAction(t('settings.searchCardTitle'), () =>
                  toggleSetting('enableGlobalSearch')
                )
              }
            />
            <ToggleRow
              label={t('settings.toggleShowMrp')}
              enabled={settings.searchShowsMrp}
              onToggle={() =>
                handleProtectedAction(t('settings.searchCardTitle'), () =>
                  toggleSetting('searchShowsMrp')
                )
              }
            />
            <ToggleRow
              label={t('settings.toggleShowLastRate')}
              enabled={settings.searchShowsLastPrice}
              onToggle={() =>
                handleProtectedAction(t('settings.searchCardTitle'), () =>
                  toggleSetting('searchShowsLastPrice')
                )
              }
            />
            <ToggleRow
              label={t('settings.toggleStaffKhareedRate')}
              hint={t('settings.toggleStaffKhareedRateHint')}
              enabled={settings.staffCanViewKhareedRate}
              onToggle={() =>
                handleProtectedAction(t('settings.searchCardTitle'), () =>
                  toggleSetting('staffCanViewKhareedRate')
                )
              }
            />
          </div>
        </section>

        {/* Backup & Restore */}
        <BackupRestoreCard />
        {isOwner && <CloudCard language={language} />}

        {/* Products & Units + Custom Units Manager */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-teal-300">
              <Ruler className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {t('settings.productsUnitsCardTitle')}
            </h3>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            <ToggleRow
              label={t('settings.toggleCustomUnits')}
              enabled={settings.enableCustomUnits}
              onToggle={() =>
                handleProtectedAction(t('settings.productsUnitsCardTitle'), () =>
                  toggleSetting('enableCustomUnits')
                )
              }
            />
          </div>

          {settings.enableCustomUnits ? (
            <UnitsManager />
          ) : (
            <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              {t('settings.customUnitsDisabledHint')}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
