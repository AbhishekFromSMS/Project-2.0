import { useEffect, useRef, useState } from 'react';
import { Edit3, ExternalLink, ImagePlus, Trash2 } from 'lucide-react';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import ImageLightbox from '../../components/ui/ImageLightbox';
import Modal from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { useAppData } from '../../context/AppDataContext';
import { useSettings } from '../../context/SettingsContext';
import { useTranslation } from '../../i18n/useTranslation';
import db from '../../services/db';
import { compressBillImage } from '../../services/imageService';
import { formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

const newId = () =>
  globalThis.crypto?.randomUUID?.() ||
  `attachment-${Date.now()}-${Math.random().toString(36).slice(2)}`;

function formatPackChainSummary(chain) {
  if (!Array.isArray(chain) || chain.length === 0) return '';
  if (chain.length === 1) return '';

  let cumulative = 1;
  const parts = [`1 ${chain[0].unit || chain[0].symbol || ''}`.trim()];
  for (let i = 1; i < chain.length; i += 1) {
    const ratio = Number(
      chain[i].conversionRatio ?? chain[i].countPerParent ?? chain[i].unitsPerParent ?? 1
    );
    cumulative *= Number.isFinite(ratio) && ratio > 0 ? ratio : 1;
    const formattedQty = Number.isInteger(cumulative)
      ? cumulative
      : Number(cumulative.toFixed(2));
    parts.push(`${formattedQty} ${chain[i].unit || chain[i].symbol || ''}`.trim());
  }
  return parts.join(' = ');
}

function renderPackInfo(item, canViewKhareedRate) {
  if (Array.isArray(item.pack_chain) && item.pack_chain.length > 0) {
    const chainSummary = formatPackChainSummary(item.pack_chain);
    const baseUnit =
      item.base_unit ||
      item.pack_chain[item.pack_chain.length - 1]?.unit ||
      item.unit_symbol ||
      '';
    const hasTotalBase =
      item.total_base_qty !== null &&
      item.total_base_qty !== undefined &&
      (item.pack_chain.length > 1 ||
        (item.base_unit && item.base_unit !== item.unit_symbol));
    const baseCost = Number(item.cost_per_base_unit);
    const hasBaseCost =
      canViewKhareedRate &&
      Number.isFinite(baseCost) &&
      baseCost > 0 &&
      (item.pack_chain.length > 1 ||
        (item.base_unit && item.base_unit !== item.unit_symbol));

    if (!chainSummary && !hasTotalBase && !hasBaseCost) {
      return '—';
    }

    return (
      <div className="space-y-0.5">
        {chainSummary && <div className="font-medium text-slate-700 dark:text-slate-200">{chainSummary}</div>}
        {(hasTotalBase || hasBaseCost) && (
          <div className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
            {hasTotalBase ? `${item.total_base_qty} ${baseUnit}`.trim() : ''}
            {hasTotalBase && hasBaseCost ? ' · ' : ''}
            {hasBaseCost ? `${formatINR(baseCost)}/${baseUnit}` : ''}
          </div>
        )}
      </div>
    );
  }

  const legacy =
    item.pack_breakdown_snapshot ??
    item.packBreakdownSnapshot ??
    item.pack_breakdown;
  if (!legacy) return '—';
  if (typeof legacy === 'string') return legacy;
  if (Array.isArray(legacy)) {
    return legacy
      .map(
        (level) =>
          `${level.quantity ?? level.count ?? ''} ${level.unit_symbol ?? level.unit ?? ''}`
      )
      .join(' × ');
  }
  return legacy.label || legacy.summary || JSON.stringify(legacy);
}

function AttachmentThumbnail({ blob, onClick, alt }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!(blob instanceof Blob)) {
      setSrc('');
      return undefined;
    }
    const url = URL.createObjectURL(blob);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  if (!src) return null;
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-3 block overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950"
    >
      <img
        src={src}
        alt={alt}
        className="h-32 w-48 object-cover transition hover:scale-[1.02]"
      />
    </button>
  );
}

export default function BillDetailModal({
  bill,
  items = [],
  isOpen,
  onClose,
  onEditBill,
}) {
  const { t, language } = useTranslation();
  const tx = (enText, hiText) => (language === 'hi' ? hiText : enText);
  const { requestOwnerAccess, canViewKhareedRate } = useSettings();
  const { refreshData } = useAppData();
  const { toast } = useToast();
  const inputRef = useRef(null);
  const [attachment, setAttachment] = useState(null);
  const [lightbox, setLightbox] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!isOpen || !bill?.id || bill.is_deleted === true) {
      setAttachment(null);
      return undefined;
    }

    const loadAttachment = async () => {
      if (bill.photo_attachment_id) {
        const byId = await db.bill_attachments.get(bill.photo_attachment_id);
        if (byId && byId.is_deleted !== true) {
          if (alive) setAttachment(byId);
          return;
        }
      }
      const byBill = await db.bill_attachments
        .where('bill_id')
        .equals(bill.id)
        .filter((row) => row.is_deleted !== true)
        .first();
      if (alive) setAttachment(byBill || null);
    };

    void loadAttachment();
    return () => {
      alive = false;
    };
  }, [isOpen, bill?.id, bill?.photo_attachment_id, bill?.is_deleted]);

  if (!bill || bill.is_deleted === true) return null;

  const activeItems = (items || []).filter(
    (item) => item && item.is_deleted !== true
  );
  const isGstBill = bill.bill_type === 'GST';
  const taxBreakdown = Array.isArray(bill.tax_breakdown) ? bill.tax_breakdown : [];

  const handlePhoto = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const compressed = await compressBillImage(file);
      const now = new Date().toISOString();
      const recordId = attachment?.id || bill.photo_attachment_id || newId();
      const record = {
        id: recordId,
        bill_id: bill.id,
        blob: compressed.blob,
        mime_type: compressed.mimeType,
        width: compressed.width,
        height: compressed.height,
        size_bytes: compressed.sizeBytes,
        remote_storage_path: attachment?.remote_storage_path ?? null,
        upload_status: 'LOCAL_ONLY',
        created_at: attachment?.created_at || now,
        updated_at: now,
        synced: false,
        is_deleted: false,
      };
      await db.transaction(
        'rw',
        db.bill_attachments,
        db.purchase_bills,
        db.product_price_history,
        async () => {
          await db.bill_attachments.put(record);
          await db.purchase_bills.update(bill.id, {
            photo_attachment_id: record.id,
            has_photo: true,
            ...(bill.import_session_id ? {photo_status:'attached',verification_status:'complete'} : {}),
            updated_at: now,
            synced: false,
          });
          await db.product_price_history
            .where('bill_id')
            .equals(bill.id)
            .filter((row) => row.is_deleted !== true)
            .modify({ has_photo: true, updated_at: now, synced: false });
        }
      );
      URL.revokeObjectURL(compressed.previewUrl);
      setAttachment(record);
      await refreshData();
      toast.success(tx('Bill photo saved.', 'बिल की फोटो सेव हो गई।'));
    } catch (error) {
      toast.error(
        error?.message ||
          tx('Could not process this image.', 'यह फोटो सेव नहीं हो पाई।')
      );
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      const now = new Date().toISOString();
      await db.transaction(
        'rw',
        db.purchase_bills,
        db.bill_items,
        db.product_price_history,
        db.bill_attachments,
        async () => {
          await db.purchase_bills.update(bill.id, {
            is_deleted: true,
            updated_at: now,
            synced: false,
          });
          await db.bill_items
            .where('bill_id')
            .equals(bill.id)
            .modify({ is_deleted: true, updated_at: now, synced: false });
          await db.product_price_history
            .where('bill_id')
            .equals(bill.id)
            .modify({ is_deleted: true, updated_at: now, synced: false });
          await db.bill_attachments
            .where('bill_id')
            .equals(bill.id)
            .modify({ is_deleted: true, updated_at: now, synced: false });
        }
      );
      await refreshData();
      setConfirmDelete(false);
      onClose?.();
      toast.success(tx('Bill deleted.', 'बिल हटा दिया गया।'));
    } catch (error) {
      toast.error(
        error?.message || tx('Bill could not be deleted.', 'बिल नहीं हट पाया।')
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="2xl"
        title={`${tx('Bill', 'बिल')} ${bill.bill_number || ''}`}
        subtitle={`${formatDateDDMMYYYY(bill.bill_date)} · ${
          isGstBill ? 'GST' : 'CASH'
        }`}
        footer={
          <>
            <button
              type="button"
              onClick={() =>
                requestOwnerAccess(tx('Edit this bill', 'यह बिल बदलें'), () => {
                  onClose?.();
                  onEditBill?.(bill);
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Edit3 className="h-4 w-4" />
              {tx('Edit Bill', 'बिल बदलें')}
            </button>
            <button
              type="button"
              onClick={() =>
                requestOwnerAccess(tx('Delete this bill', 'यह बिल हटाएँ'), () =>
                  setConfirmDelete(true)
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
            >
              <Trash2 className="h-4 w-4" />
              {tx('Delete Bill', 'बिल हटाएँ')}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <section className="grid gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-950/70 sm:grid-cols-3">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">
                {tx('Supplier', 'सप्लायर')}
              </p>
              <p className="font-bold text-slate-900 dark:text-slate-100">
                {bill.seller_snapshot?.name || '—'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {bill.seller_snapshot?.address}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">
                GSTIN
              </p>
              <p className="font-mono text-sm text-slate-800 dark:text-slate-200">
                {bill.seller_snapshot?.gstin || '—'}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">
                {tx('Final Amount', 'कुल रकम')}
              </p>
              <p className="text-lg font-black tabular-nums text-emerald-700 dark:text-teal-300">
                {canViewKhareedRate
                  ? formatINR(bill.total_amount ?? bill.totalAmount)
                  : '••••••'}
              </p>
              {canViewKhareedRate && Number(bill.discount) > 0 && (
                <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                  {t('newBill.billDiscount')}: {formatINR(bill.discount)}
                </p>
              )}
            </div>
          </section>

          <section className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 text-left text-slate-600 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-3 py-2">{tx('Item', 'सामान')}</th>
                  <th className="px-3 py-2">{tx('Pack breakdown', 'पैक हिसाब')}</th>
                  <th className="px-3 py-2 text-right">{tx('Qty', 'मात्रा')}</th>
                  <th className="px-3 py-2 text-right">{tx('Rate', 'रेट')}</th>
                  <th className="px-3 py-2 text-right">{tx('Amount', 'रकम')}</th>
                </tr>
              </thead>
              <tbody>
                {activeItems.map((item) => {
                  const qtyValue = item.qty ?? item.quantity ?? '—';
                  const unitLabel =
                    item.unit_symbol || item.unit_symbol_snapshot || item.unit || '';
                  const rateValue =
                    item.net_rate ?? item.rate ?? item.purchase_rate ?? 0;
                  const totalValue =
                    item.line_total ?? item.total_amount ?? item.amount ?? 0;

                  return (
                    <tr key={item.id} className="border-t border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-200">
                      <td className="px-3 py-2 font-semibold text-slate-900 dark:text-slate-100">
                        <div>
                          {item.product_name_snapshot ||
                            item.product_snapshot?.name ||
                            item.product_name ||
                            '—'}
                        </div>
                        {item.product_code_snapshot && (
                          <div className="mt-0.5 font-mono text-[10px] font-normal text-slate-400">
                            {item.product_code_snapshot}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                        {renderPackInfo(item, canViewKhareedRate)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {qtyValue} {unitLabel}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {canViewKhareedRate ? formatINR(rateValue) : '••••'}
                      </td>
                      <td className="px-3 py-2 text-right font-bold tabular-nums">
                        {canViewKhareedRate ? formatINR(totalValue) : '••••'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              {tx('Tax breakdown', 'टैक्स का हिसाब')}
            </h3>
            {!isGstBill ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                {t('newBill.nonGstZeroTax')}
              </div>
            ) : taxBreakdown.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/70 dark:text-slate-400">
                {tx('No GST tax lines (0%).', 'कोई GST टैक्स नहीं (0%)।')}
              </div>
            ) : (
              <div className="grid gap-2 sm:grid-cols-3">
                {taxBreakdown.map((tax, index) => (
                  <div
                    key={`${tax.taxRate}-${index}`}
                    className="rounded-xl border border-cyan-100 bg-cyan-50 p-3 text-xs text-slate-700 dark:border-cyan-500/30 dark:bg-cyan-950/40 dark:text-slate-200"
                  >
                    <p className="font-bold text-cyan-900 dark:text-cyan-300">
                      GST {tax.taxRate ?? 0}%
                    </p>
                    <p>
                      {tx('Taxable', 'टैक्स वाली रकम')}:{' '}
                      {formatINR(tax.taxableAmount ?? tax.taxable_amount)}
                    </p>
                    <p>
                      CGST {formatINR(tax.cgst ?? tax.cgstAmount)} · SGST{' '}
                      {formatINR(tax.sgst ?? tax.sgstAmount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 p-4 dark:border-slate-800 dark:bg-slate-950/40">
            {bill.photo_status === 'missing' && !attachment && <p className="folio-warning" role="status">Missing Photo · Verification incomplete</p>}
            <AttachmentThumbnail
              blob={attachment?.blob}
              onClick={() => setLightbox(true)}
              alt={tx('Bill photo thumbnail', 'बिल फोटो की झलक')}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {tx('Bill photo / link', 'बिल फोटो / लिंक')}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {attachment
                    ? tx('Local photo attached', 'फोटो लगी हुई है')
                    : bill.photo_link
                    ? tx('External photo link attached', 'बाहर की फोटो लिंक लगी है')
                    : tx('No photo attached', 'कोई फोटो नहीं लगी')}
                </p>
              </div>
              <div className="flex gap-2">
                {(attachment || bill.photo_link) && (
                  <button
                    type="button"
                    onClick={() => setLightbox(true)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {tx('View Photo', 'फोटो देखें')}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  <ImagePlus className="h-4 w-4" />
                  {tx('Add / Replace Photo', 'फोटो लगाएँ / बदलें')}
                </button>
              </div>
            </div>
            {bill.photo_link && (
              <a
                href={bill.photo_link}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {tx('Open photo link', 'फोटो लिंक खोलें')}
              </a>
            )}
            <input
              ref={inputRef}
              hidden
              type="file"
              accept="image/*"
              onChange={(e) => void handlePhoto(e.target.files?.[0])}
            />
          </section>
        </div>
      </Modal>

      <ImageLightbox
        isOpen={lightbox}
        imageBlob={attachment?.blob}
        photoLink={bill.photo_link}
        title={`${tx('Bill photo', 'बिल की फोटो')} ${bill.bill_number || ''}`}
        onClose={() => setLightbox(false)}
      />

      <ConfirmDialog
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
        isLoading={busy}
        title={tx('Delete this bill?', 'यह बिल हटाएँ?')}
        message={tx(
          'The bill, its items, and linked price history will be soft-deleted.',
          'बिल, उसके सामान और उससे जुड़ी रेट हिस्ट्री हटा दी जाएगी।'
        )}
      />
    </>
  );
}
