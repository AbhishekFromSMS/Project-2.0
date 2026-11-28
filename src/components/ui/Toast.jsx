import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTranslation } from '../../i18n/useTranslation';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const TOAST_STYLES = {
  success: {
    border: 'border-emerald-200 dark:border-emerald-500/35',
    iconWrap: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-teal-400',
    Icon: CheckCircle2,
    role: 'status',
  },
  error: {
    border: 'border-red-200 dark:border-red-500/35',
    iconWrap: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400',
    Icon: AlertCircle,
    role: 'alert',
  },
  warning: {
    border: 'border-amber-200 dark:border-amber-500/35',
    iconWrap: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    Icon: AlertTriangle,
    role: 'status',
  },
  info: {
    border: 'border-blue-200 dark:border-blue-500/35',
    iconWrap: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400',
    Icon: Info,
    role: 'status',
  },
};

const DEFAULT_DURATION_MS = 3500;

const ToastContext = createContext({
  toasts: [],
  showToast: () => '',
  dismissToast: () => {},
  clearToasts: () => {},
  toast: Object.assign(() => '', {
    success: () => '',
    error: () => '',
    warning: () => '',
    info: () => '',
  }),
});

export function ToastProvider({ children }) {
  const { t } = useTranslation();
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current.clear();
    setToasts([]);
  }, []);

  useEffect(() => clearToasts, [clearToasts]);

  const showToast = useCallback(
    (input, typeArg = 'info', optionsArg = {}) => {
      const normalized =
        typeof input === 'string'
          ? { message: input, type: typeArg, ...optionsArg }
          : { type: 'info', ...input };

      const id =
        normalized.id ||
        `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const duration =
        normalized.duration !== undefined ? normalized.duration : DEFAULT_DURATION_MS;
      const type = TOAST_STYLES[normalized.type] ? normalized.type : 'info';

      setToasts((prev) => {
        const next = prev.filter((item) => item.id !== id);
        return [
          ...next,
          {
            id,
            type,
            title: normalized.title || '',
            message: normalized.message || '',
          },
        ].slice(-5);
      });

      const existingTimer = timersRef.current.get(id);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        timersRef.current.delete(id);
      }

      if (duration > 0) {
        const timer = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, duration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    []
  );

  const toast = useMemo(() => {
    const fn = (input, typeArg, optionsArg) => showToast(input, typeArg, optionsArg);
    fn.success = (message, options = {}) =>
      showToast({ ...options, message, type: 'success' });
    fn.error = (message, options = {}) =>
      showToast({ ...options, message, type: 'error' });
    fn.warning = (message, options = {}) =>
      showToast({ ...options, message, type: 'warning' });
    fn.info = (message, options = {}) =>
      showToast({ ...options, message, type: 'info' });
    return fn;
  }, [showToast]);

  const contextValue = useMemo(
    () => ({
      toasts,
      showToast,
      dismissToast,
      clearToasts,
      toast,
    }),
    [toasts, showToast, dismissToast, clearToasts, toast]
  );

  return (
    <ToastContext.Provider value={contextValue}>
      {children}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed left-3 right-3 top-3 z-[60] flex flex-col gap-2.5 sm:left-auto sm:right-4 sm:top-4 sm:w-96"
        >
          {toasts.map((item) => {
            const style = TOAST_STYLES[item.type] || TOAST_STYLES.info;
            const { Icon } = style;

            return (
              <div
                key={item.id}
                role={style.role}
                className={cn(
                  'pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white/95 p-3.5 shadow-xl backdrop-blur-md transition-all dark:bg-slate-900/95 dark:shadow-black/50',
                  style.border
                )}
              >
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                    style.iconWrap
                  )}
                >
                  <Icon className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1 pt-0.5">
                  {item.title && (
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </p>
                  )}
                  {item.message && (
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      {item.message}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => dismissToast(item.id)}
                  aria-label={t('ui.dismissToast')}
                  title={t('ui.dismissToast')}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export default ToastProvider;
