import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Receipt, Sparkles } from 'lucide-react';
import { clsx } from 'clsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { useAppData } from '../../context/AppDataContext';
import { useBills } from '../../hooks/useBills';
import { useSellers } from '../../hooks/useSellers';
import { useTranslation } from '../../i18n/useTranslation';
import { generateUuid } from '../../services/idService';
import { calculateBillTotals } from '../../services/taxService';
import { formatINR } from '../../utils/formatters';
import { isValidHttpsUrl } from '../../utils/validators';
import BillAttachmentWidget from './BillAttachmentWidget';
import BillHeaderForm from './BillHeaderForm';
import BillItemsTable from './BillItemsTable';
import BillSummaryCard from './BillSummaryCard';
import QuickSellerModal from './QuickSellerModal';

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function createEmptyLineItem(defaultUnit = 'pcs') {
  return {
    rowId: generateUuid(),
    productId: '',
    productCode: '',
    productName: '',
    lastPurchasePrice: 0,
    mrp: 0,
    savedTaxRate: null,
    qty: 1,
    unitSymbol: defaultUnit,
    packChain: [{ unit: defaultUnit }],
    inputMode: 'NET_RATE',
    netRate: '',
    enteredAmount: '',
    gstIncluded: true,
    taxRate: null,
  };
}

function createEmptyAttachment() {
  return {
    mode: 'photo',
    blob: null,
    mimeType: '',
    sizeBytes: 0,
    previewUrl: '',
    photoLink: '',
    existingAttachmentId: null,
    removeExistingAttachment: false,
  };
}

export default function NewBillView({
  initialEditBill = null,
  onSaved = null,
  onCancelEdit = null,
}) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { units, products } = useAppData();
  const { sellers, cashDefaultSeller } = useSellers();
  const { getBillItems, loadBillAttachment, saveBill, isSaving } = useBills();

  const defaultUnit = units[0]?.symbol || 'pcs';
  const defaultSellerId = cashDefaultSeller?.id || '';

  const [header, setHeader] = useState({
    billType: 'GST',
    sellerId: defaultSellerId,
    billNumber: '',
    billDate: todayIsoDate(),
  });
  const [attachment, setAttachment] = useState(createEmptyAttachment);
  const [items, setItems] = useState(() => [createEmptyLineItem(defaultUnit)]);
  const [discount, setDiscount] = useState('');
  const [headerErrors, setHeaderErrors] = useState({});
  const [invalidRowIds, setInvalidRowIds] = useState(() => new Set());
  const [isQuickSellerOpen, setIsQuickSellerOpen] = useState(false);
  const [duplicateConfirm, setDuplicateConfirm] = useState(null);

  const hydratedEditKeyRef = useRef(null);
  const loadedBlobUrlRef = useRef('');
  const latestHydrationDepsRef = useRef({
    defaultSellerId,
    defaultUnit,
    getBillItems,
    loadBillAttachment,
    products,
  });
  latestHydrationDepsRef.current = {
    defaultSellerId,
    defaultUnit,
    getBillItems,
    loadBillAttachment,
    products,
  };

  const resetDraft = useCallback(() => {
    if (loadedBlobUrlRef.current) {
      URL.revokeObjectURL(loadedBlobUrlRef.current);
      loadedBlobUrlRef.current = '';
    }
    setHeader({
      billType: 'GST',
      sellerId: defaultSellerId,
      billNumber: '',
      billDate: todayIsoDate(),
    });
    setAttachment((prev) => {
      if (prev.previewUrl && prev.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(prev.previewUrl);
      }
      return createEmptyAttachment();
    });
    setItems([createEmptyLineItem(defaultUnit)]);
    setDiscount('');
    setHeaderErrors({});
    setInvalidRowIds(new Set());
  }, [defaultSellerId, defaultUnit]);

  useEffect(() => {
    return () => {
      if (loadedBlobUrlRef.current) {
        URL.revokeObjectURL(loadedBlobUrlRef.current);
        loadedBlobUrlRef.current = '';
      }
    };
  }, []);

  // Populate default Cash seller once sellers hydrate
  useEffect(() => {
    if (!initialEditBill && !header.sellerId && defaultSellerId) {
      setHeader((prev) => ({ ...prev, sellerId: defaultSellerId }));
    }
  }, [initialEditBill, header.sellerId, defaultSellerId]);

  // Hydrate draft when initialEditBill is passed (Sprint 5 Edit Bill)
  useEffect(() => {
    if (!initialEditBill) {
      if (hydratedEditKeyRef.current !== null) {
        hydratedEditKeyRef.current = null;
        resetDraft();
      }
      return undefined;
    }

    const editKey = `${initialEditBill.id}:${initialEditBill.updated_at || ''}`;
    if (hydratedEditKeyRef.current === editKey) {
      return undefined;
    }
    hydratedEditKeyRef.current = editKey;

    const {
      defaultSellerId: fallbackSellerId,
      defaultUnit: fallbackUnit,
      getBillItems: readBillItems,
      loadBillAttachment: fetchBillAttachment,
      products: catalogProducts,
    } = latestHydrationDepsRef.current;

    let active = true;

    setHeader({
      billType: initialEditBill.bill_type === 'NON_GST' ? 'NON_GST' : 'GST',
      sellerId: initialEditBill.seller_id || fallbackSellerId,
      billNumber: initialEditBill.bill_number || '',
      billDate: initialEditBill.bill_date || todayIsoDate(),
    });
    setDiscount(
      initialEditBill.discount !== null &&
        initialEditBill.discount !== undefined &&
        Number(initialEditBill.discount) !== 0
        ? String(initialEditBill.discount)
        : ''
    );
    setHeaderErrors({});
    setInvalidRowIds(new Set());

    const contextLines = readBillItems(initialEditBill.id);
    const savedLines =
      contextLines.length > 0
        ? contextLines
        : Array.isArray(initialEditBill.bill_items)
        ? initialEditBill.bill_items.filter((item) => item.is_deleted !== true)
        : [];

    if (savedLines.length > 0) {
      setItems(
        savedLines.map((line) => {
          const product = catalogProducts.find((p) => p.id === line.product_id);
          const fallbackChain =
            Array.isArray(line.pack_chain) && line.pack_chain.length
              ? line.pack_chain
              : line.conversion_ratio && Number(line.conversion_ratio) !== 1
              ? [
                  { unit: line.unit_symbol || fallbackUnit },
                  {
                    unit: line.base_unit || fallbackUnit,
                    conversionRatio: Number(line.conversion_ratio),
                  },
                ]
              : [{ unit: line.unit_symbol || fallbackUnit }];

          const inputMode =
            line.input_mode === 'FINAL_AMOUNT' ? 'FINAL_AMOUNT' : 'NET_RATE';

          return {
            rowId: generateUuid(),
            productId: line.product_id,
            productCode: line.product_code_snapshot || product?.product_id || '',
            productName: line.product_name_snapshot || product?.name || '',
            lastPurchasePrice: Number(
              product?.last_purchase_price ?? line.net_rate ?? 0
            ),
            mrp: Number(product?.mrp ?? 0),
            savedTaxRate:
              product?.default_tax_rate !== null &&
              product?.default_tax_rate !== undefined
                ? Number(product.default_tax_rate)
                : null,
            qty: Number(line.qty ?? 1),
            unitSymbol: line.unit_symbol || fallbackChain[0]?.unit || fallbackUnit,
            packChain: fallbackChain,
            inputMode,
            netRate:
              line.net_rate !== null && line.net_rate !== undefined
                ? String(line.net_rate)
                : '',
            enteredAmount:
              line.entered_amount !== null && line.entered_amount !== undefined
                ? String(line.entered_amount)
                : inputMode === 'FINAL_AMOUNT' && line.line_total !== undefined
                ? String(line.line_total)
                : '',
            gstIncluded:
              line.gst_included !== undefined && line.gst_included !== null
                ? Boolean(line.gst_included)
                : true,
            taxRate:
              line.tax_rate !== null && line.tax_rate !== undefined
                ? Number(line.tax_rate)
                : null,
          };
        })
      );
    } else {
      setItems([createEmptyLineItem(fallbackUnit)]);
    }

    const hydrateAttachment = async () => {
      const existingAtt =
        initialEditBill.attachment?.blob
          ? initialEditBill.attachment
          : await fetchBillAttachment(
              initialEditBill.photo_attachment_id,
              initialEditBill.id
            );
      if (!active) return;

      if (loadedBlobUrlRef.current) {
        URL.revokeObjectURL(loadedBlobUrlRef.current);
        loadedBlobUrlRef.current = '';
      }

      if (existingAtt?.blob) {
        const loadedUrl = URL.createObjectURL(existingAtt.blob);
        loadedBlobUrlRef.current = loadedUrl;
        setAttachment({
          mode: 'photo',
          blob: null,
          mimeType: existingAtt.mime_type || 'image/webp',
          sizeBytes: existingAtt.size_bytes || existingAtt.blob.size || 0,
          previewUrl: loadedUrl,
          photoLink: initialEditBill.photo_link || '',
          existingAttachmentId: existingAtt.id,
          removeExistingAttachment: false,
        });
      } else if (initialEditBill.photo_link) {
        setAttachment({
          mode: 'link',
          blob: null,
          mimeType: '',
          sizeBytes: 0,
          previewUrl: '',
          photoLink: initialEditBill.photo_link,
          existingAttachmentId: null,
          removeExistingAttachment: false,
        });
      } else {
        setAttachment(createEmptyAttachment());
      }
    };

    void hydrateAttachment();

    return () => {
      active = false;
    };
  }, [initialEditBill, resetDraft]);

  const totals = useMemo(() => {
    const safeDiscount = Math.max(0, Number(discount) || 0);
    const safeItems = items.map((line) => {
      const qty = Number(line.qty);
      const safeQty = Number.isFinite(qty) && qty >= 0 ? qty : 0;
      const mode = line.inputMode === 'FINAL_AMOUNT' ? 'FINAL_AMOUNT' : 'NET_RATE';
      const rawRate = Number(line.netRate);
      const rawFinal = Number(line.enteredAmount);

      return {
        ...line,
        qty: safeQty,
        mode,
        netRate: Number.isFinite(rawRate) && rawRate >= 0 ? rawRate : 0,
        finalAmount: Number.isFinite(rawFinal) && rawFinal >= 0 ? rawFinal : 0,
        gstIncluded: Boolean(line.gstIncluded),
        taxRate:
          line.taxRate !== null &&
          line.taxRate !== undefined &&
          line.taxRate !== ''
            ? Math.max(0, Number(line.taxRate) || 0)
            : 0,
      };
    });

    try {
      return calculateBillTotals({
        items: safeItems,
        discount: safeDiscount,
        billType: header.billType,
      });
    } catch {
      return {
        totalTaxable: 0,
        totalTax: 0,
        discount: 0,
        totalAmount: 0,
        taxBreakdown: [],
        calculatedItems: [],
      };
    }
  }, [items, discount, header.billType]);

  const handleItemChange = useCallback((rowId, patch) => {
    setItems((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row))
    );
    setInvalidRowIds((prev) => {
      if (!prev.has(rowId)) return prev;
      const next = new Set(prev);
      next.delete(rowId);
      return next;
    });
  }, []);

  const handleAddItem = useCallback(() => {
    setItems((prev) => [...prev, createEmptyLineItem(defaultUnit)]);
  }, [defaultUnit]);

  const handleRemoveItem = useCallback((rowId) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((r) => r.rowId !== rowId) : prev));
  }, []);

  const validateBeforeSave = () => {
    const nextHeaderErrors = {};
    const nextInvalidRows = new Set();

    if (!header.sellerId) {
      nextHeaderErrors.sellerId = t('newBill.errors.sellerRequired');
    }
    if (header.billType === 'GST' && !header.billNumber.trim()) {
      nextHeaderErrors.billNumber = t('newBill.errors.billNumberRequired');
    }
    if (!header.billDate) {
      nextHeaderErrors.billDate = t('newBill.errors.billDateRequired');
    }

    const activeRows = items.filter(
      (line) =>
        line.productId ||
        Number(line.netRate) > 0 ||
        Number(line.enteredAmount) > 0
    );

    if (activeRows.length === 0) {
      toast.error(t('newBill.errors.itemsRequired'));
      if (items[0]) nextInvalidRows.add(items[0].rowId);
      setHeaderErrors(nextHeaderErrors);
      setInvalidRowIds(nextInvalidRows);
      return null;
    }

    let firstRowErrorKey = '';

    for (const line of activeRows) {
      if (!line.productId) {
        nextInvalidRows.add(line.rowId);
        firstRowErrorKey ||= 'newBill.errors.itemsRequired';
      }
      const qty = Number(line.qty);
      if (!Number.isFinite(qty) || qty <= 0) {
        nextInvalidRows.add(line.rowId);
        firstRowErrorKey ||= 'newBill.errors.invalidQty';
      }
      if (
        header.billType === 'GST' &&
        (line.taxRate === null || line.taxRate === undefined || line.taxRate === '')
      ) {
        nextInvalidRows.add(line.rowId);
        firstRowErrorKey ||= 'newBill.errors.taxRateRequired';
      }
      const amountVal =
        line.inputMode === 'FINAL_AMOUNT'
          ? Number(line.enteredAmount)
          : Number(line.netRate);
      if (!Number.isFinite(amountVal) || amountVal < 0) {
        nextInvalidRows.add(line.rowId);
        firstRowErrorKey ||= 'newBill.errors.invalidAmount';
      }
    }

    const activeLink =
      attachment.mode === 'link' ? String(attachment.photoLink || '').trim() : '';
    if (activeLink && !isValidHttpsUrl(activeLink)) {
      toast.error(t('newBill.errors.invalidPhotoLink'));
      return null;
    }

    setHeaderErrors(nextHeaderErrors);
    setInvalidRowIds(nextInvalidRows);

    if (Object.keys(nextHeaderErrors).length > 0 || nextInvalidRows.size > 0) {
      if (firstRowErrorKey) {
        toast.error(t(firstRowErrorKey));
      }
      return null;
    }

    return { activeRows, activeLink };
  };

  const executeSave = async (allowDuplicate = false) => {
    const validated = validateBeforeSave();
    if (!validated) return;

    const result = await saveBill({
      header,
      items: validated.activeRows,
      discount: Number(discount) || 0,
      attachmentBlob: attachment.mode === 'photo' ? attachment.blob : null,
      attachmentMimeType: attachment.mimeType,
      photoLink: validated.activeLink,
      removeExistingAttachment: attachment.removeExistingAttachment,
      existingBillId: initialEditBill?.id || null,
      allowDuplicate,
    });

    if (!result.ok) {
      if (result.errorCode === 'duplicateBill') {
        const sellerObj = sellers.find((s) => s.id === header.sellerId);
        setDuplicateConfirm({
          sellerName: sellerObj?.is_cash_default
            ? t('sellers.cashDefaultName')
            : sellerObj?.name || '',
          billNo: header.billNumber.trim(),
          billDate: header.billDate,
        });
        return;
      }

      const errorKey = `newBill.errors.${result.errorCode}`;
      const translated = t(errorKey);
      toast.error(
        translated !== errorKey
          ? translated
          : result.message || t('newBill.errors.saveFailed')
      );
      return;
    }

    const displayBillNo = header.billNumber.trim() || t('newBill.cashNoBillBadge');
    toast.success(
      result.isEdit
        ? t('newBill.billUpdatedSuccess', {
            billNo: displayBillNo,
            amount: formatINR(result.totalAmount),
          })
        : t('newBill.billSavedSuccess', {
            billNo: displayBillNo,
            amount: formatINR(result.totalAmount),
          })
    );

    if (onSaved) {
      onSaved(result);
    } else {
      resetDraft();
    }
  };

  const handleResetOrCancel = () => {
    if (initialEditBill && onCancelEdit) {
      onCancelEdit();
      return;
    }
    resetDraft();
  };

  const activeItemsCount = items.filter((line) => line.productId).length;

  return (
    <div className="space-y-5">
      {/* Command Summary Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-gradient-to-r from-white via-white to-emerald-50/40 px-5 py-4 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/25">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/20">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              {t('newBill.pageTitle')}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              {t('newBill.pageSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={clsx(
              'inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold',
              header.billType === 'GST'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
            )}
          >
            {header.billType === 'GST' ? t('newBill.gstBill') : t('newBill.nonGstCash')}
          </span>

          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold tabular-nums text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
            {t('newBill.itemsCountBadge', { count: activeItemsCount || items.length })}
          </span>

          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold tabular-nums text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-teal-300">
            {formatINR(totals.totalAmount)}
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-white px-3 py-1 text-xs font-semibold text-emerald-700 shadow-2xs dark:border-emerald-500/30 dark:bg-slate-950/60 dark:text-teal-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {initialEditBill
                ? initialEditBill.bill_number
                  ? t('newBill.editingBadge', { billNo: initialEditBill.bill_number })
                  : t('newBill.cashEditingBadge')
                : t('newBill.quickTip')}
            </span>
          </span>
        </div>
      </div>

      <BillHeaderForm
        header={header}
        onChange={(nextHeader) => {
          setHeader(nextHeader);
          setHeaderErrors({});
        }}
        sellers={sellers}
        errors={headerErrors}
        onOpenQuickSeller={() => setIsQuickSellerOpen(true)}
      />

      <BillAttachmentWidget
        attachment={attachment}
        onChange={setAttachment}
        billNumberHint={header.billNumber.trim()}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BillItemsTable
            items={items}
            billType={header.billType}
            calculatedItems={totals.calculatedItems}
            invalidRowIds={invalidRowIds}
            onItemChange={handleItemChange}
            onAddItem={handleAddItem}
            onRemoveItem={handleRemoveItem}
          />
        </div>
        <div className="lg:col-span-1">
          <BillSummaryCard
            billType={header.billType}
            totals={totals}
            discount={discount}
            onDiscountChange={setDiscount}
            onSave={() => void executeSave(false)}
            onReset={handleResetOrCancel}
            isSaving={isSaving}
            isEditing={Boolean(initialEditBill)}
          />
        </div>
      </div>

      <QuickSellerModal
        isOpen={isQuickSellerOpen}
        onClose={() => setIsQuickSellerOpen(false)}
        onCreated={(seller) => {
          setHeader((prev) => ({ ...prev, sellerId: seller.id }));
          setHeaderErrors((prev) => ({ ...prev, sellerId: undefined }));
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(duplicateConfirm)}
        onClose={() => setDuplicateConfirm(null)}
        onConfirm={() => {
          setDuplicateConfirm(null);
          void executeSave(true);
        }}
        variant="warning"
        title={t('newBill.duplicateBillTitle')}
        message={t('newBill.duplicateBillMessage', {
          seller: duplicateConfirm?.sellerName || '',
          billNo: duplicateConfirm?.billNo || '',
          date: duplicateConfirm?.billDate || '',
        })}
        confirmLabel={t('newBill.saveAnywayBtn')}
      />
    </div>
  );
}
