import {
  Camera,
  DatabaseBackup,
  KeyRound,
  Languages,
  Lock,
  Package,
  Percent,
  Ruler,
  Search,
  Settings,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useToast } from '../../components/ui/Toast';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import UnitsManager from './UnitsManager';

function ToggleRow({ label, hint, enabled, onToggle }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-slate-700 sm:text-sm">
          {label}
        </span>
        {hint && <span className="mt-0.5 block text-[11px] text-slate-500">{hint}</span>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
        className={clsx(
          'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition focus:outline-none focus:ring-2 focus:ring-emerald-500/30',
          enabled
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-slate-200 bg-slate-100 text-slate-500'
        )}
      >
        <span
          className={clsx(
            'h-2 w-2 rounded-full',
            enabled ? 'bg-emerald-500' : 'bg-slate-400'
          )}
        />
        <span>{enabled ? t('settings.enabledPill') : t('settings.disabledPill')}</span>
      </button>
    </div>
  );
}

export default function SettingsView() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const {
    settings,
    allTaxSlabs,
    language,
    setLanguage,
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">{t('settings.pageTitle')}</h2>
            <p className="text-xs text-slate-500 sm:text-sm">{t('settings.pageSubtitle')}</p>
          </div>
        </div>

        {/* Role Status + Quick Toggle */}
        <div
          className={clsx(
            'flex flex-wrap items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs',
            isOwner
              ? 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
              : 'border-amber-200 bg-amber-50/80 text-amber-900'
          )}
        >
          {isOwner ? (
            <>
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="font-semibold">{t('settings.ownerUnlockedBanner')}</span>
              <button
                type="button"
                onClick={() => lockToStaff()}
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-50"
              >
                <Lock className="h-3 w-3" />
                <span>{t('header.lockToStaff')}</span>
              </button>
            </>
          ) : (
            <>
              <Lock className="h-4 w-4 shrink-0 text-amber-600" />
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
        {/* Language Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Languages className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t('settings.languageCardTitle')}
              </h3>
              <p className="text-xs text-slate-500">{t('settings.languageCardDesc')}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => void setLanguage('en')}
              className={clsx(
                'rounded-xl border px-4 py-3 text-xs font-bold transition sm:text-sm',
                language === 'en'
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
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
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              )}
            >
              {t('settings.hindiOption')}
            </button>
          </div>
        </section>

        {/* Active GST Tax Slabs Card */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Percent className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t('settings.slabsCardTitle')}
              </h3>
              <p className="text-xs text-slate-500">{t('settings.slabsCardDesc')}</p>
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
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                  )}
                >
                  {rate}%
                </button>
              );
            })}
          </div>
        </section>

        {/* Billing & Quantity */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Package className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {t('settings.billingCardTitle')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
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
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Camera className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {t('settings.mediaCardTitle')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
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
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Search className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {t('settings.searchCardTitle')}
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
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

        {/* Backup & Restore (Shell ready for Backup module) */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <DatabaseBackup className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {t('settings.backupCardTitle')}
              </h3>
              <p className="text-xs text-slate-500">{t('settings.backupCardDesc')}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                handleProtectedAction(t('settings.backupCardTitle'), () => {
                  toast.info(t('settings.backupComingNext'));
                })
              }
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
            >
              <DatabaseBackup className="h-4 w-4" />
              <span>{t('settings.exportBackupBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                handleProtectedAction(t('settings.backupCardTitle'), () => {
                  toast.info(t('settings.backupComingNext'));
                })
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-slate-500" />
              <span>{t('settings.restoreBackupBtn')}</span>
            </button>
          </div>
        </section>

        {/* Products & Units + Custom Units Manager */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Ruler className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              {t('settings.productsUnitsCardTitle')}
            </h3>
          </div>

          <div className="divide-y divide-slate-100">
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
            <p className="mt-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
              {t('settings.customUnitsDisabledHint')}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
