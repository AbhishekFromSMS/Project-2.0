import { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, Eye, EyeOff, ShieldAlert } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { getThrottleStatus, verifyOwnerPin } from '../../services/pinAuthService';
import Modal from '../ui/Modal';

function sanitizeFourDigitInput(value) {
  return String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, 4);
}

export default function PinGateModal({
  isOpen,
  onClose,
  onSuccess,
  onAuthenticated,
  actionLabel,
}) {
  const { t } = useTranslation();
  const inputId = useId();
  const inputRef = useRef(null);

  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [throttleSeconds, setThrottleSeconds] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      setPin('');
      setShowPin(false);
      setErrorMsg('');
      setIsSubmitting(false);
      return;
    }

    const status = getThrottleStatus('owner');
    setThrottleSeconds(status.remainingSeconds);
    if (status.isLocked) {
      setErrorMsg(t('auth.errors.throttled', { seconds: status.remainingSeconds }));
    }

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(focusTimer);
  }, [isOpen, t]);

  useEffect(() => {
    if (!isOpen || throttleSeconds <= 0) return undefined;

    const timer = window.setInterval(() => {
      const status = getThrottleStatus('owner');
      setThrottleSeconds(status.remainingSeconds);
      if (!status.isLocked) {
        setErrorMsg('');
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [isOpen, throttleSeconds]);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose?.();
  };

  // Explicit submit only: typing 4 digits NEVER auto-submits
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting || throttleSeconds > 0) return;

    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const result = await verifyOwnerPin(pin);

      if (result.ok) {
        setPin('');
        setErrorMsg('');
        onSuccess?.({ role: 'owner' });
        onAuthenticated?.({ role: 'owner' });
        return;
      }

      if (result.errorCode === 'invalidPinFormat') {
        setErrorMsg(t('auth.errors.invalidPinFormat'));
        inputRef.current?.focus();
        return;
      }

      setPin('');
      if (result.remainingSeconds > 0) {
        setThrottleSeconds(result.remainingSeconds);
        setErrorMsg(t('auth.errors.throttled', { seconds: result.remainingSeconds }));
      } else {
        setErrorMsg(t('auth.errors.wrongOwnerPin'));
      }
      inputRef.current?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="sm"
      closeOnBackdrop={!isSubmitting}
      closeOnEsc={!isSubmitting}
      showCloseButton={!isSubmitting}
      title={t('auth.ownerGateTitle')}
      subtitle={actionLabel || t('auth.ownerGateSubtitle')}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-500/30 dark:bg-amber-500/10">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
            {t('auth.ownerGateHint')}
          </p>
        </div>

        <div>
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {t('auth.ownerPinLabel')}
          </label>
          <div className="relative">
            <input
              ref={inputRef}
              id={inputId}
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoComplete="off"
              disabled={isSubmitting}
              aria-invalid={Boolean(errorMsg || throttleSeconds > 0)}
              value={pin}
              onChange={(event) => {
                setPin(sanitizeFourDigitInput(event.target.value));
                if (errorMsg && throttleSeconds <= 0) setErrorMsg('');
              }}
              placeholder={t('auth.pinPlaceholder')}
              className={`w-full rounded-xl border bg-slate-50 py-2.5 pl-3.5 pr-10 font-mono text-base font-bold tracking-[0.35em] text-slate-900 placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 disabled:opacity-60 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900 ${
                errorMsg || throttleSeconds > 0
                  ? 'border-red-500 focus:border-red-500 focus:ring-red-500/25'
                  : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/25 dark:border-slate-700'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPin((prev) => !prev)}
              aria-label={showPin ? t('auth.hidePin') : t('auth.showPin')}
              title={showPin ? t('auth.hidePin') : t('auth.showPin')}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {t('auth.pressEnterHint')}
          </p>
        </div>

        {(errorMsg || throttleSeconds > 0) && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>
              {throttleSeconds > 0
                ? t('auth.errors.throttled', { seconds: throttleSeconds })
                : errorMsg}
            </span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            disabled={isSubmitting || throttleSeconds > 0}
            className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50"
          >
            {isSubmitting ? t('ui.processing') : t('auth.enterBtn')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
