import { useState } from 'react';
import {
  Camera,
  DatabaseBackup,
  Languages,
  Package,
  Percent,
  Search,
  Settings,
  Upload,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useTranslation } from '../../i18n/useTranslation';

function ToggleRow({ label, enabled, onToggle }) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <span className="text-xs font-medium text-slate-700 sm:text-sm">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
        className={clsx(
          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition',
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
  const { language, setLanguage, t } = useTranslation();
  const [toggles, setToggles] = useState({
    qtyBreakdown: true,
    customUnits: true,
    billPhoto: true,
    cameraCapture: true,
    photoLink: true,
    globalSearch: true,
    showMrp: true,
    showLastRate: true,
  });
  const [slabs, setSlabs] = useState([0, 5, 18]);

  const flipToggle = (key) => {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleSlab = (rate) => {
    setSlabs((prev) =>
      prev.includes(rate) ? prev.filter((item) => item !== rate) : [...prev, rate].sort((a, b) => a - b)
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
          <Settings className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">{t('settings.pageTitle')}</h2>
          <p className="text-xs text-slate-500 sm:text-sm">{t('settings.pageSubtitle')}</p>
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
              <h3 className="text-sm font-bold text-slate-900">{t('settings.languageCardTitle')}</h3>
              <p className="text-xs text-slate-500">{t('settings.languageCardDesc')}</p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setLanguage('en')}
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
              onClick={() => setLanguage('hi')}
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
              <h3 className="text-sm font-bold text-slate-900">{t('settings.slabsCardTitle')}</h3>
              <p className="text-xs text-slate-500">{t('settings.slabsCardDesc')}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {[0, 5, 12, 18, 28].map((rate) => {
              const active = slabs.includes(rate);
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => toggleSlab(rate)}
                  className={clsx(
                    'rounded-xl border px-4 py-2 text-xs font-bold tabular-nums transition',
                    active
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                  )}
                >
                  {rate}%
                </button>
              );
            })}
          </div>
        </section>

        {/* Billing & Pack Units */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Package className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">{t('settings.billingCardTitle')}</h3>
          </div>
          <div className="divide-y divide-slate-100">
            <ToggleRow
              label={t('settings.toggleQtyBreakdown')}
              enabled={toggles.qtyBreakdown}
              onToggle={() => flipToggle('qtyBreakdown')}
            />
            <ToggleRow
              label={t('settings.toggleCustomUnits')}
              enabled={toggles.customUnits}
              onToggle={() => flipToggle('customUnits')}
            />
          </div>
        </section>

        {/* Bill Photos & Links */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Camera className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">{t('settings.mediaCardTitle')}</h3>
          </div>
          <div className="divide-y divide-slate-100">
            <ToggleRow
              label={t('settings.toggleBillPhoto')}
              enabled={toggles.billPhoto}
              onToggle={() => flipToggle('billPhoto')}
            />
            <ToggleRow
              label={t('settings.toggleCameraCapture')}
              enabled={toggles.cameraCapture}
              onToggle={() => flipToggle('cameraCapture')}
            />
            <ToggleRow
              label={t('settings.togglePhotoLink')}
              enabled={toggles.photoLink}
              onToggle={() => flipToggle('photoLink')}
            />
          </div>
        </section>

        {/* Search & Display */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-2 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <Search className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">{t('settings.searchCardTitle')}</h3>
          </div>
          <div className="divide-y divide-slate-100">
            <ToggleRow
              label={t('settings.toggleGlobalSearch')}
              enabled={toggles.globalSearch}
              onToggle={() => flipToggle('globalSearch')}
            />
            <ToggleRow
              label={t('settings.toggleShowMrp')}
              enabled={toggles.showMrp}
              onToggle={() => flipToggle('showMrp')}
            />
            <ToggleRow
              label={t('settings.toggleShowLastRate')}
              enabled={toggles.showLastRate}
              onToggle={() => flipToggle('showLastRate')}
            />
          </div>
        </section>

        {/* Backup & Restore */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <DatabaseBackup className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t('settings.backupCardTitle')}</h3>
              <p className="text-xs text-slate-500">{t('settings.backupCardDesc')}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
            >
              <DatabaseBackup className="h-4 w-4" />
              <span>{t('settings.exportBackupBtn')}</span>
            </button>

            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Upload className="h-4 w-4 text-slate-500" />
              <span>{t('settings.restoreBackupBtn')}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
