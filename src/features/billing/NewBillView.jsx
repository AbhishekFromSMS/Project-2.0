import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ScanDraft from './ScanDraft';
import { FileInput } from 'lucide-react';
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
  const { language, t } = useTranslation();
  const [scanOpen,setScanOpen]=useState(false);
  const { toast } = useToast();
  const { units, products } = useAppData();
  const { sellers, cashDefaultSeller } = useSellers();
  const { getBillItems, loadBillAttachment, saveBill, isSaving } = useBills();

  const defaultUnit = units[0]?.symbol || 'pcs';
  const defaultSellerId = cashDefaultSeller?.id || '';

  const [header, setHeader] = useState({
    billType: 'NON_GST',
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
      billType: 'NON_GST',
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

  if (scanOpen) return <ScanDraft onClose={()=>setScanOpen(false)} onSaved={()=>{setScanOpen(false);onSaved?.();}}/>;
  return (
    <div className="space-y-5 folio-billing">
      <header className="folio-heading">
        <div><p>{new Intl.DateTimeFormat(language==='hi'?'hi-IN':'en-IN',{weekday:'long',day:'numeric',month:'long'}).format(new Date(header.billDate || todayIsoDate()))}</p>
        <h2>{initialEditBill ? (language==='hi'?'बिल बदलें':'Edit purchase') : (language==='hi'?'खरीद दर्ज करें':'Record purchase')}</h2></div>
        {!initialEditBill&&<button className="folio-import" onClick={()=>setScanOpen(true)}><FileInput size={19}/><span>{language==='hi'?'JSON लाएँ':'Import JSON'}</span></button>}
      </header>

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

      <div className="manual-savebar"><div><small>{t('newBill.grandTotal')}</small><strong>{formatINR(totals.totalAmount)}</strong></div><button className="folio-primary" disabled={isSaving} onClick={()=>void executeSave(false)}>{t(initialEditBill?'newBill.updateBillBtn':'newBill.saveBillBtn')}</button></div>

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
