import { useEffect, useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Link2, Loader2, Trash2, ZoomIn } from 'lucide-react';
import ImageLightbox from '../../components/ui/ImageLightbox';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import { compressBillImage } from '../../services/imageService';
import { isValidHttpsUrl } from '../../utils/validators';

export default function BillAttachmentWidget({
  attachment,
  onChange,
  billNumberHint = '',
}) {
  const { t } = useTranslation();
  const { enableBillPhoto, enableCameraCapture, enablePhotoLink } = useSettings();

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const ownedPreviewUrlsRef = useRef(new Set());

  const [isCompressing, setIsCompressing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const usePhotoLink =
    enablePhotoLink && (!enableBillPhoto || attachment.mode === 'link');

  // Cleanup any created object URLs on unmount
  useEffect(() => {
    const urls = ownedPreviewUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  if (!enableBillPhoto && !enablePhotoLink) {
    return null;
  }

  const revokeUrlIfOwned = (url) => {
    if (url && ownedPreviewUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      ownedPreviewUrlsRef.current.delete(url);
    }
  };

  const handleTogglePhotoLink = (checked) => {
    setErrorMessage('');
    onChange?.({
      ...attachment,
      mode: checked ? 'link' : 'photo',
    });
  };

  const handleFileSelected = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMessage('');
    setIsCompressing(true);

    try {
      const compressed = await compressBillImage(file);
      revokeUrlIfOwned(attachment.previewUrl);
      if (compressed.previewUrl) {
        ownedPreviewUrlsRef.current.add(compressed.previewUrl);
      }

      onChange?.({
        ...attachment,
        mode: 'photo',
        blob: compressed.blob,
        mimeType: compressed.mimeType,
        sizeBytes: compressed.sizeBytes,
        previewUrl: compressed.previewUrl,
        removeExistingAttachment: false,
      });
    } catch {
      setErrorMessage(t('newBill.photoCompressionError'));
    } finally {
      setIsCompressing(false);
    }
  };

  const handleRemovePhoto = () => {
    revokeUrlIfOwned(attachment.previewUrl);
    setErrorMessage('');
    onChange?.({
      ...attachment,
      blob: null,
      mimeType: '',
      sizeBytes: 0,
      previewUrl: '',
      removeExistingAttachment: Boolean(attachment.existingAttachmentId),
    });
  };

  const trimmedLink = String(attachment.photoLink || '').trim();
  const isLinkInvalid = Boolean(trimmedLink) && !isValidHttpsUrl(trimmedLink);
  const sizeKb = attachment.sizeBytes
    ? Math.max(1, Math.round(attachment.sizeBytes / 1024))
    : 0;

  return (
    <>
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                {t('newBill.attachmentCardTitle')}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t('newBill.attachmentHint')}
              </p>
            </div>
          </div>

          {enablePhotoLink && enableBillPhoto && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-slate-800">
              <input
                type="checkbox"
                checked={usePhotoLink}
                onChange={(e) => handleTogglePhotoLink(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 dark:border-slate-600 dark:bg-slate-900"
              />
              <Link2 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              <span>{t('newBill.photoLinkToggle')}</span>
            </label>
          )}
        </div>

        {usePhotoLink ? (
          <div className="mt-4 space-y-2">
            <div className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400 dark:text-slate-500" />
                <input
                  type="url"
                  value={attachment.photoLink || ''}
                  onChange={(e) =>
                    onChange?.({
                      ...attachment,
                      mode: 'link',
                      photoLink: e.target.value,
                    })
                  }
                  placeholder={t('newBill.photoLinkPlaceholder')}
                  className={`w-full rounded-xl border bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:bg-white focus:outline-none focus:ring-2 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-900 sm:text-sm ${
                    isLinkInvalid
                      ? 'border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-slate-700'
                  }`}
                />
              </div>

              {trimmedLink && !isLinkInvalid && (
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(true)}
                  className="shrink-0 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
                >
                  {t('lightbox.openExternalLink')}
                </button>
              )}
            </div>

            {isLinkInvalid && (
              <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                {t('newBill.invalidPhotoLinkError')}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {enableCameraCapture && (
                <>
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={isCompressing}
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/60 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-50 dark:border-emerald-500/50 dark:bg-emerald-500/10 dark:text-teal-300 dark:hover:bg-emerald-500/20"
                  >
                    <Camera className="h-4 w-4" />
                    <span>{t('newBill.cameraShot')}</span>
                  </button>
                </>
              )}

              <input
                ref={galleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelected}
                className="hidden"
              />
              <button
                type="button"
                disabled={isCompressing}
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ImageIcon className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                <span>{t('newBill.galleryUpload')}</span>
              </button>

              {isCompressing && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-teal-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>{t('newBill.compressingPhoto')}</span>
                </span>
              )}

              {!isCompressing && !attachment.previewUrl && (
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  {t('newBill.noPhotoAttached')}
                </span>
              )}
            </div>

            {errorMessage && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400">
                {errorMessage}
              </p>
            )}

            {attachment.previewUrl && (
              <div className="inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-950/60">
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(true)}
                  className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
                  title={t('newBill.viewFullPhoto')}
                >
                  <img
                    src={attachment.previewUrl}
                    alt={t('lightbox.title')}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-slate-900/40 text-white opacity-0 transition group-hover:opacity-100">
                    <ZoomIn className="h-4 w-4" />
                  </span>
                </button>

                <div className="min-w-0">
                  {sizeKb > 0 && (
                    <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      {t('newBill.photoSizeLabel', { kb: sizeKb })}
                    </span>
                  )}
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {t('newBill.viewFullPhoto')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRemovePhoto}
                  aria-label={t('newBill.removePhoto')}
                  title={t('newBill.removePhoto')}
                  className="ml-2 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      <ImageLightbox
        isOpen={isLightboxOpen}
        imageSrc={usePhotoLink ? '' : attachment.previewUrl}
        photoLink={trimmedLink && !isLinkInvalid ? trimmedLink : ''}
        title={
          billNumberHint
            ? `${t('lightbox.title')} — ${billNumberHint}`
            : t('lightbox.title')
        }
        onClose={() => setIsLightboxOpen(false)}
      />
    </>
  );
}
