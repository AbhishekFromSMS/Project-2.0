import { AlertTriangle, HelpCircle } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useTranslation } from '../../i18n/useTranslation';
import Modal from './Modal';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const VARIANT_STYLES = {
  danger: {
    iconWrap:
      'bg-red-50 text-red-600 border-red-100 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30',
    confirmBtn:
      'bg-red-600 text-white hover:bg-red-500 focus:ring-red-500/40 shadow-sm shadow-red-600/20',
    Icon: AlertTriangle,
  },
  warning: {
    iconWrap:
      'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
    confirmBtn:
      'bg-amber-600 text-white hover:bg-amber-500 focus:ring-amber-500/40 shadow-sm shadow-amber-600/20',
    Icon: AlertTriangle,
  },
  primary: {
    iconWrap:
      'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-500/15 dark:text-teal-400 dark:border-emerald-500/30',
    confirmBtn:
      'bg-emerald-600 text-white hover:bg-emerald-500 focus:ring-emerald-500/40 shadow-sm shadow-emerald-600/20',
    Icon: HelpCircle,
  },
};

export default function ConfirmDialog({
  isOpen,
  onClose,
  onCancel,
  onConfirm,
  title,
  message,
  description,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  isLoading = false,
}) {
  const { t } = useTranslation();
  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.danger;
  const { Icon } = styles;

  const handleClose = () => {
    if (isLoading) return;
    onCancel?.();
    onClose?.();
  };

  const resolvedTitle = title || t('ui.confirmTitle');
  const resolvedMessage = message ?? description ?? t('ui.confirmDefaultMessage');
  const resolvedConfirmLabel =
    confirmLabel || (variant === 'danger' ? t('common.delete') : t('ui.confirm'));
  const resolvedCancelLabel = cancelLabel || t('common.cancel');

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      size="sm"
      closeOnBackdrop={!isLoading}
      closeOnEsc={!isLoading}
      showCloseButton={!isLoading}
      title={resolvedTitle}
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={isLoading}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {resolvedCancelLabel}
          </button>
          <button
            type="button"
            onClick={() => onConfirm?.()}
            disabled={isLoading}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-bold transition focus:outline-none focus:ring-2 disabled:opacity-50',
              styles.confirmBtn
            )}
          >
            {isLoading ? t('ui.processing') : resolvedConfirmLabel}
          </button>
        </>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
            styles.iconWrap
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1 pt-0.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {resolvedMessage}
        </div>
      </div>
    </Modal>
  );
}
