import { useEffect, useState } from 'react';
import { Store } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useSellers } from '../../hooks/useSellers';
import { useTranslation } from '../../i18n/useTranslation';
import { isValidGstin } from '../../utils/validators';

export default function QuickSellerModal({ isOpen, onClose, onCreated }) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { createSeller, isSaving } = useSellers();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setAddress('');
    setGstin('');
    setPhone('');
    setErrors({});
  }, [isOpen]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const cleanName = name.trim();
    const cleanGstin = gstin.trim().toUpperCase();

    if (!cleanName) {
      nextErrors.name = t('newBill.quickSeller.nameRequired');
    }
    if (cleanGstin && !isValidGstin(cleanGstin)) {
      nextErrors.gstin = t('newBill.quickSeller.invalidGstin');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const result = await createSeller({
      name: cleanName,
      address,
      gstin: cleanGstin,
      phone,
    });

    if (!result.ok) {
      if (result.errorCode === 'nameRequired') {
        setErrors({ name: t('newBill.quickSeller.nameRequired') });
      } else if (result.errorCode === 'invalidGstin') {
        setErrors({ gstin: t('newBill.quickSeller.invalidGstin') });
      } else {
        toast.error(result.message || t('newBill.errors.saveFailed'));
      }
      return;
    }

    toast.success(
      t('newBill.quickSeller.createdSuccess', { name: result.seller.name })
    );
    onCreated?.(result.seller);
    onClose?.();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t('newBill.quickSeller.title')}
      subtitle={t('newBill.quickSeller.subtitle')}
      size="md"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {t('common.cancel')}
          </button>
          <button
            type="submit"
            form="quick-seller-form"
            disabled={isSaving}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
          >
            <Store className="h-3.5 w-3.5" />
            <span>{t('newBill.quickSeller.saveBtn')}</span>
          </button>
        </>
      }
    >
      <form id="quick-seller-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('newBill.quickSeller.nameLabel')} <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            placeholder={t('newBill.quickSeller.namePlaceholder')}
            className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm ${
              errors.name
                ? 'border-red-500 focus:ring-red-500/20'
                : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
            }`}
          />
          {errors.name && (
            <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
            {t('newBill.quickSeller.addressLabel')}
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t('newBill.quickSeller.addressPlaceholder')}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('newBill.quickSeller.gstinLabel')}
            </label>
            <input
              type="text"
              maxLength={15}
              value={gstin}
              onChange={(e) => {
                setGstin(e.target.value.toUpperCase());
                if (errors.gstin) setErrors((prev) => ({ ...prev, gstin: undefined }));
              }}
              placeholder={t('newBill.quickSeller.gstinPlaceholder')}
              className={`w-full rounded-xl border bg-slate-50 px-3 py-2 font-mono text-xs uppercase text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm ${
                errors.gstin
                  ? 'border-red-500 focus:ring-red-500/20'
                  : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
              }`}
            />
            {errors.gstin && (
              <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                {errors.gstin}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t('newBill.quickSeller.phoneLabel')}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t('newBill.quickSeller.phonePlaceholder')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-700 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm"
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
