import { useMemo, useState } from 'react';
import { Building2, Camera, ExternalLink, History, Package, Pencil, Tags } from 'lucide-react';
import ImageLightbox from '../../components/ui/ImageLightbox';
import Modal from '../../components/ui/Modal';
import { useSettings } from '../../context/SettingsContext';
import { useBills } from '../../hooks/useBills';
import { useCatalogs } from '../../hooks/useCatalogs';
import {
  formatPackSummary,
  normalizeAliases,
  normalizePackChain,
  useProducts,
} from '../../hooks/useProducts';
import { useTranslation } from '../../i18n/useTranslation';
import db from '../../services/db';
import { calculatePackChainBreakdown } from '../../services/unitService';
import { formatDateDDMMYYYY, formatINR } from '../../utils/formatters';

export default function ProductDetailModal({
  isOpen,
  onClose,
  product,
  onEdit = null,
}) {
  const { t } = useTranslation();
  const { canViewKhareedRate } = useSettings();
  const { companyById, categoryById } = useCatalogs();
  const { getProductHistory } = useProducts();
  const { bills, loadBillAttachment } = useBills();

  const [lightboxState, setLightboxState] = useState({
    isOpen: false,
    imageBlob: null,
    photoLink: '',
    title: '',
  });

  const history = useMemo(
    () => (product ? getProductHistory(product.id) : []),
    [product, getProductHistory]
  );

  const packBreakdown = useMemo(() => {
    if (!product) return [];
    const normalized = normalizePackChain(
      product.pack_chain,
      product.unit,
      product.conversion_ratio,
      product.base_unit
    );
    const rate = Number(product.last_purchase_price || 0);
    if (rate <= 0) return [];
    return calculatePackChainBreakdown({
      qty: 1,
      netRate: rate,
      chain: normalized.pack_chain,
    });
  }, [product]);

  if (!product) return null;

  const company = product.company_id ? companyById.get(product.company_id) : null;
  const category = product.category_id ? categoryById.get(product.category_id) : null;
  const aliases = normalizeAliases(product.aliases);

  const handleOpenHistoryPhoto = async (entry) => {
    const linkedBill =
      bills.find((b) => b.id === entry.bill_id) ||
      (await db.purchase_bills.get(entry.bill_id));
    const attachment = await loadBillAttachment(
      linkedBill?.photo_attachment_id,
      entry.bill_id
    );

    setLightboxState({
      isOpen: true,
      imageBlob: attachment?.blob || null,
      photoLink: entry.photo_link || linkedBill?.photo_link || '',
      title: `${product.name} — ${
        linkedBill?.bill_number || formatDateDDMMYYYY(entry.bill_date)
      }`,
    });
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="2xl"
        title={product.name}
        subtitle={t('products.detail.title')}
        footer={
          <>
            {onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onEdit(product);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300 dark:hover:bg-emerald-500/25"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{t('common.edit')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {t('ui.close')}
            </button>
          </>
        }
      >
        <div className="space-y-5">
          {/* Identity & Metadata Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
              {product.product_id}
            </span>
            {product.sku_barcode && (
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                SKU: {product.sku_barcode}
              </span>
            )}
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              GST:{' '}
              {product.default_tax_rate !== null &&
              product.default_tax_rate !== undefined
                ? `${product.default_tax_rate}%`
                : t('newBill.gstUnassigned')}
            </span>
            {company && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                <Building2 className="h-3.5 w-3.5" />
                <span>{company.name}</span>
              </span>
            )}
            {category && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
                <Tags className="h-3.5 w-3.5" />
                <span>{category.name}</span>
              </span>
            )}
          </div>

          {/* Key Rate & Pack Summary Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('newBill.lastKhareedLabel')}
              </p>
              <p className="mt-1 text-base font-extrabold tabular-nums text-emerald-700 dark:text-teal-300">
                {canViewKhareedRate
                  ? formatINR(product.last_purchase_price || 0)
                  : t('products.detail.lastRateHidden')}
              </p>
              {product.last_seller_name && (
                <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {product.last_seller_name}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('products.colMrp')}
              </p>
              <p className="mt-1 text-base font-extrabold tabular-nums text-slate-900 dark:text-slate-100">
                {formatINR(product.mrp || 0)}
              </p>
              {product.last_purchase_date && (
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  {formatDateDDMMYYYY(product.last_purchase_date)}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {t('products.detail.packRelation')}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                <Package className="h-4 w-4 text-emerald-600 dark:text-teal-400" />
                <span>{formatPackSummary(product)}</span>
              </p>
              {canViewKhareedRate && packBreakdown.length > 1 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                  {packBreakdown.map((lvl) => (
                    <span
                      key={lvl.unit}
                      className="rounded bg-white px-1.5 py-0.5 font-medium tabular-nums shadow-2xs dark:bg-slate-800"
                    >
                      {formatINR(lvl.costPerUnit)}/{lvl.unit}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Aliases */}
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950/40">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('products.detail.aliasesTitle')}
            </p>
            {aliases.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {aliases.map((alias) => (
                  <span
                    key={alias}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {alias}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                {t('products.detail.noAliases')}
              </p>
            )}
          </div>

          {/* Chronological Price History */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950/40">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-emerald-700 dark:text-teal-300" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  {t('products.detail.priceHistoryTitle')}
                </h4>
              </div>
              <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {history.length}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('products.detail.historyEmpty')}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">{t('products.detail.colBillDate')}</th>
                      <th className="px-3 py-2.5">{t('products.detail.colSupplier')}</th>
                      {canViewKhareedRate && (
                        <th className="px-3 py-2.5 text-right">
                          {t('products.detail.colPurchaseRate')}
                        </th>
                      )}
                      <th className="px-3 py-2.5 text-right">
                        {t('products.detail.colMrp')}
                      </th>
                      <th className="px-4 py-2.5 text-right">
                        {t('products.detail.colProof')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {history.map((entry) => {
                      const canOpenPhoto = Boolean(entry.has_photo || entry.photo_link);
                      return (
                        <tr
                          key={entry.id}
                          className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-4 py-2.5 font-medium tabular-nums text-slate-700 dark:text-slate-300">
                            {formatDateDDMMYYYY(entry.bill_date)}
                          </td>
                          <td className="px-3 py-2.5 font-medium text-slate-900 dark:text-slate-100">
                            {entry.seller_name}
                          </td>
                          {canViewKhareedRate && (
                            <td className="px-3 py-2.5 text-right font-bold tabular-nums text-emerald-700 dark:text-teal-300">
                              {formatINR(entry.purchase_price)}
                            </td>
                          )}
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                            {formatINR(entry.mrp)}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            {canOpenPhoto ? (
                              <button
                                type="button"
                                onClick={() => void handleOpenHistoryPhoto(entry)}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300 dark:hover:bg-blue-500/25"
                              >
                                {entry.photo_link && !entry.has_photo ? (
                                  <ExternalLink className="h-3 w-3" />
                                ) : (
                                  <Camera className="h-3 w-3" />
                                )}
                                <span>{t('products.detail.viewBillPhoto')}</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                                {t('products.detail.noProof')}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Modal>

      <ImageLightbox
        isOpen={lightboxState.isOpen}
        imageBlob={lightboxState.imageBlob}
        photoLink={lightboxState.photoLink}
        title={lightboxState.title}
        onClose={() =>
          setLightboxState((prev) => ({ ...prev, isOpen: false, imageBlob: null }))
        }
      />
    </>
  );
}
