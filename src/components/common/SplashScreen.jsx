import { useEffect, useState } from 'react';
import { MapPin, ShieldCheck, Store } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export default function SplashScreen({ isReady = true, onFinished }) {
  const { t } = useTranslation();
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (!isReady) return undefined;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    if (prefersReducedMotion) {
      onFinished?.();
      return undefined;
    }

    const startFadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 220);

    const finishTimer = window.setTimeout(() => {
      onFinished?.();
    }, 820);

    return () => {
      window.clearTimeout(startFadeTimer);
      window.clearTimeout(finishTimer);
    };
  }, [isReady, onFinished]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900 px-6 text-white transition-opacity duration-[600ms] ease-out motion-reduce:transition-none ${
        fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-600/20 shadow-lg shadow-emerald-950/50">
          <Store className="h-10 w-10 text-emerald-400" />
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
          {t('splash.title')}
        </h1>

        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-300">
          <MapPin className="h-4 w-4 text-emerald-400" />
          <span>{t('splash.location')}</span>
        </p>

        <p className="mt-3 text-xs text-slate-400 sm:text-sm">{t('splash.subtitle')}</p>

        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>{t('splash.offlineReady')}</span>
        </div>

        <div className="mt-8 flex items-center gap-2 text-xs text-slate-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 motion-reduce:animate-none" />
          <span>{t('splash.loading')}</span>
        </div>
      </div>
    </div>
  );
}
