import { useState } from 'react';
import { Camera, Image as ImageIcon, Link2 } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export default function BillAttachmentWidget() {
  const { t } = useTranslation();
  const [usePhotoLink, setUsePhotoLink] = useState(false);

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Camera className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              {t('newBill.attachmentCardTitle')}
            </h3>
            <p className="text-[11px] text-slate-500">{t('newBill.attachmentHint')}</p>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
          <input
            type="checkbox"
            checked={usePhotoLink}
            onChange={(e) => setUsePhotoLink(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <Link2 className="h-3.5 w-3.5 text-blue-600" />
          <span>{t('newBill.photoLinkToggle')}</span>
        </label>
      </div>

      {usePhotoLink ? (
        <div className="mt-4">
          <div className="relative">
            <Link2 className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="url"
              placeholder={t('newBill.photoLinkPlaceholder')}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 transition focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:text-sm"
            />
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-dashed border-emerald-400 bg-emerald-50/60 px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
          >
            <Camera className="h-4 w-4" />
            <span>{t('newBill.cameraShot')}</span>
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ImageIcon className="h-4 w-4 text-slate-500" />
            <span>{t('newBill.galleryUpload')}</span>
          </button>

          <span className="text-[11px] text-slate-400">{t('newBill.noPhotoAttached')}</span>
        </div>
      )}
    </section>
  );
}
