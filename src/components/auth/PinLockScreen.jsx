import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Languages,
  Lock,
  Moon,
  ShieldCheck,
  Store,
  Sun,
} from 'lucide-react';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import {
  getThrottleStatus,
  isPinConfigured,
  setupPins,
  verifyLoginPin,
} from '../../services/pinAuthService';

function sanitizeFourDigitInput(value) {
  return String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, 4);
}

function PinField({
  id,
  label,
  value,
  onChange,
  show,
  onToggleShow,
  placeholder,
  disabled,
  autoFocus = false,
  inputRef,
  toggleShowLabel,
  toggleHideLabel,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>
      <div className="relative">
        <input
          ref={inputRef}
          id={id}
          type={show ? 'text' : 'password'}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          autoComplete="off"
          autoFocus={autoFocus}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(sanitizeFourDigitInput(event.target.value))}
          placeholder={placeholder}
          className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-3.5 pr-10 font-mono text-base font-bold tracking-[0.35em] text-slate-900 placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:bg-slate-900"
        />
        <button
          type="button"
          onClick={onToggleShow}
          aria-label={show ? toggleHideLabel : toggleShowLabel}
          title={show ? toggleHideLabel : toggleShowLabel}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

export default function PinLockScreen({
  mode: modeProp,
  shopName,
  shopLocation,
  onAuthenticated,
  onSuccess,
  onUnlock,
}) {
  const { language, toggleLanguage, t } = useTranslation();
  const { isDark, toggleTheme } = useSettings();
  const baseId = useId();
  const loginInputRef = useRef(null);

  const [mode, setMode] = useState(
    () => modeProp || (isPinConfigured() ? 'login' : 'setup')
  );

  useEffect(() => {
    if (modeProp) {
      setMode(modeProp);
    } else {
      setMode(isPinConfigured() ? 'login' : 'setup');
    }
  }, [modeProp]);

  // Setup state
  const [loginPin, setLoginPin] = useState('');
  const [confirmLoginPin, setConfirmLoginPin] = useState('');
  const [ownerPin, setOwnerPin] = useState('');
  const [confirmOwnerPin, setConfirmOwnerPin] = useState('');
  const [showSetupPins, setShowSetupPins] = useState({
    login: false,
    confirmLogin: false,
    owner: false,
    confirmOwner: false,
  });

  // Login state
  const [unlockPin, setUnlockPin] = useState('');
  const [showUnlockPin, setShowUnlockPin] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [throttleSeconds, setThrottleSeconds] = useState(() =>
    getThrottleStatus('login').remainingSeconds
  );

  useEffect(() => {
    if (mode !== 'login' || throttleSeconds <= 0) return undefined;

    const timer = window.setInterval(() => {
      const status = getThrottleStatus('login');
      setThrottleSeconds(status.remainingSeconds);
      if (!status.isLocked) {
        setErrorMsg('');
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [mode, throttleSeconds]);

  const emitSuccess = (payload) => {
    onAuthenticated?.(payload);
    onSuccess?.(payload);
    onUnlock?.(payload.role);
  };

  const mapSetupError = (errorCode) => {
    switch (errorCode) {
      case 'invalidLoginPinFormat':
      case 'invalidOwnerPinFormat':
        return t('auth.errors.invalidPinFormat');
      case 'loginPinMismatch':
        return t('auth.errors.loginPinMismatch');
      case 'ownerPinMismatch':
        return t('auth.errors.ownerPinMismatch');
      case 'pinsMustBeDistinct':
        return t('auth.errors.pinsMustBeDistinct');
      default:
        return t('auth.errors.storageFailed');
    }
  };

  const handleSetupSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const result = await setupPins({
        loginPin,
        confirmLoginPin,
        ownerPin,
        confirmOwnerPin,
      });

      if (!result.ok) {
        setErrorMsg(mapSetupError(result.errorCode));
        return;
      }

      emitSuccess({ role: 'staff', justConfigured: true });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting || throttleSeconds > 0) return;

    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const result = await verifyLoginPin(unlockPin);

      if (result.ok) {
        setUnlockPin('');
        emitSuccess({ role: 'staff', justConfigured: false });
        return;
      }

      if (result.errorCode === 'notConfigured') {
        setMode('setup');
        return;
      }

      if (result.errorCode === 'invalidPinFormat') {
        setErrorMsg(t('auth.errors.invalidPinFormat'));
        return;
      }

      setUnlockPin('');
      if (result.remainingSeconds > 0) {
        setThrottleSeconds(result.remainingSeconds);
        setErrorMsg(t('auth.errors.throttled', { seconds: result.remainingSeconds }));
      } else {
        setErrorMsg(t('auth.errors.wrongLoginPin'));
      }
      loginInputRef.current?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSetup = mode === 'setup';

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-slate-950 px-4 py-6 text-slate-800 dark:text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/4 h-96 w-96 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      {/* Top Bar: Shop Identity + Theme & Language Switcher */}
      <div className="relative mb-4 flex w-full max-w-md items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5 text-white">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-md shadow-emerald-600/30">
            <Store className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold leading-tight">
              {shopName || t('common.shopNameDefault')}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {shopLocation || t('common.shopLocationDefault')}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => void toggleTheme()}
            title={isDark ? t('header.themeToggleToLight') : t('header.themeToggleToDark')}
            aria-label={
              isDark ? t('header.themeToggleToLight') : t('header.themeToggleToDark')
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-slate-900 text-slate-200 transition hover:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-400" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-teal-300" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleLanguage}
            title={t('header.langToggleTitle')}
            aria-label={t('header.langToggleTitle')}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-slate-900 p-0.5 text-xs font-bold text-slate-200 transition hover:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            <Languages className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
            <span
              className={`rounded-lg px-2 py-1 text-[11px] ${
                language === 'en' ? 'bg-emerald-600 text-white' : 'text-slate-300'
              }`}
            >
              Eng
            </span>
            <span
              className={`rounded-lg px-2 py-1 text-[11px] ${
                language === 'hi' ? 'bg-emerald-600 text-white' : 'text-slate-300'
              }`}
            >
              हिं
            </span>
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="relative w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300">
            {isSetup ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {isSetup ? t('auth.setupTitle') : t('auth.loginTitle')}
            </h1>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {isSetup ? t('auth.setupSubtitle') : t('auth.loginSubtitle')}
            </p>
          </div>
        </div>

        {isSetup ? (
          <form onSubmit={handleSetupSubmit} className="space-y-4" noValidate>
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {t('auth.staffPinGroupTitle')}
                </span>
                <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                  {t('auth.staffBadge')}
                </span>
              </div>
              <PinField
                id={`${baseId}-login-pin`}
                label={t('auth.loginPinLabel')}
                value={loginPin}
                onChange={(val) => {
                  setLoginPin(val);
                  if (errorMsg) setErrorMsg('');
                }}
                show={showSetupPins.login}
                onToggleShow={() =>
                  setShowSetupPins((prev) => ({ ...prev, login: !prev.login }))
                }
                placeholder={t('auth.pinPlaceholder')}
                disabled={isSubmitting}
                autoFocus
                toggleShowLabel={t('auth.showPin')}
                toggleHideLabel={t('auth.hidePin')}
              />
              <PinField
                id={`${baseId}-confirm-login-pin`}
                label={t('auth.confirmLoginPinLabel')}
                value={confirmLoginPin}
                onChange={(val) => {
                  setConfirmLoginPin(val);
                  if (errorMsg) setErrorMsg('');
                }}
                show={showSetupPins.confirmLogin}
                onToggleShow={() =>
                  setShowSetupPins((prev) => ({
                    ...prev,
                    confirmLogin: !prev.confirmLogin,
                  }))
                }
                placeholder={t('auth.pinPlaceholder')}
                disabled={isSubmitting}
                toggleShowLabel={t('auth.showPin')}
                toggleHideLabel={t('auth.hidePin')}
              />
            </div>

            <div className="space-y-3 rounded-xl border border-amber-200/80 bg-amber-50/40 p-3.5 dark:border-amber-500/30 dark:bg-amber-500/10">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {t('auth.ownerPinGroupTitle')}
                </span>
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                  {t('auth.ownerBadge')}
                </span>
              </div>
              <PinField
                id={`${baseId}-owner-pin`}
                label={t('auth.ownerPinLabel')}
                value={ownerPin}
                onChange={(val) => {
                  setOwnerPin(val);
                  if (errorMsg) setErrorMsg('');
                }}
                show={showSetupPins.owner}
                onToggleShow={() =>
                  setShowSetupPins((prev) => ({ ...prev, owner: !prev.owner }))
                }
                placeholder={t('auth.pinPlaceholder')}
                disabled={isSubmitting}
                toggleShowLabel={t('auth.showPin')}
                toggleHideLabel={t('auth.hidePin')}
              />
              <PinField
                id={`${baseId}-confirm-owner-pin`}
                label={t('auth.confirmOwnerPinLabel')}
                value={confirmOwnerPin}
                onChange={(val) => {
                  setConfirmOwnerPin(val);
                  if (errorMsg) setErrorMsg('');
                }}
                show={showSetupPins.confirmOwner}
                onToggleShow={() =>
                  setShowSetupPins((prev) => ({
                    ...prev,
                    confirmOwner: !prev.confirmOwner,
                  }))
                }
                placeholder={t('auth.pinPlaceholder')}
                disabled={isSubmitting}
                toggleShowLabel={t('auth.showPin')}
                toggleHideLabel={t('auth.hidePin')}
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>{errorMsg}</span>
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {t('auth.deviceLocalNotice')}
            </p>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:from-emerald-500 hover:to-teal-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50"
            >
              <KeyRound className="h-4 w-4" />
              <span>
                {isSubmitting ? t('ui.processing') : t('auth.setupSubmitBtn')}
              </span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
            <PinField
              id={`${baseId}-unlock-pin`}
              inputRef={loginInputRef}
              label={t('auth.loginPinLabel')}
              value={unlockPin}
              onChange={(val) => {
                setUnlockPin(val);
                if (errorMsg && throttleSeconds <= 0) setErrorMsg('');
              }}
              show={showUnlockPin}
              onToggleShow={() => setShowUnlockPin((prev) => !prev)}
              placeholder={t('auth.pinPlaceholder')}
              disabled={isSubmitting}
              autoFocus
              toggleShowLabel={t('auth.showPin')}
              toggleHideLabel={t('auth.hidePin')}
            />

            {(errorMsg || throttleSeconds > 0) && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>
                  {throttleSeconds > 0
                    ? t('auth.errors.throttled', { seconds: throttleSeconds })
                    : errorMsg}
                </span>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
              {t('auth.staffLaunchHint')}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || throttleSeconds > 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-600/20 transition hover:from-emerald-500 hover:to-teal-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              <span>
                {isSubmitting ? t('ui.processing') : t('auth.loginSubmitBtn')}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
