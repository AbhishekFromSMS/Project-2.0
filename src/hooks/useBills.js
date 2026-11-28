import { useCallback, useRef, useState } from 'react';
import { useAppData } from '../context/AppDataContext';
import db from '../services/db';
import { generateUuid } from '../services/idService';
import { StorageQuotaError } from '../services/storageService';
import { calculateBillTotals } from '../services/taxService';
import { calculatePackChainBreakdown } from '../services/unitService';
import { isValidHttpsUrl } from '../utils/validators';
import { normalizePackChain } from './useProducts';

function computeLinePackMeta(line, resolvedNetRate) {
  const normalized = normalizePackChain(
    line.packChain,
    line.unitSymbol,
    line.conversionRatio ?? 1,
    line.baseUnit || line.unitSymbol
  );
  const safeRate = Number(resolvedNetRate) > 0 ? Number(resolvedNetRate) : 1;
  const breakdown = calculatePackChainBreakdown({
    qty: line.qty,
    netRate: safeRate,
    chain: normalized.pack_chain,
  });
  const bottom = breakdown[breakdown.length - 1];
  const costPerBaseUnit =
    Number(resolvedNetRate) > 0 ? Number(bottom?.costPerUnit ?? 0) : 0;

  return {
    unitSymbol: normalized.unit,
    conversionRatio: normalized.conversion_ratio,
    baseUnit: normalized.base_unit,
    packChainSnapshot: normalized.pack_chain,
    totalBaseQty: Number((bottom?.quantity ?? line.qty).toFixed(3)),
    costPerBaseUnit,
  };
}

export function useBills() {
  const { purchaseBills, billItems, sellers, products, refreshData } = useAppData();
  const [isSaving, setIsSaving] = useState(false);
  const savingLockRef = useRef(false);

  const getBillItems = useCallback(
    (billId) =>
      billItems
        .filter((item) => item.bill_id === billId)
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    [billItems]
  );

  const findDuplicateBill = useCallback(
    ({ sellerId, billNumber, billDate, excludeBillId = null }) => {
      const cleanNumber = String(billNumber ?? '').trim().toLowerCase();
      const cleanDate = String(billDate ?? '').slice(0, 10);
      if (!sellerId || !cleanNumber || !cleanDate) return null;

      return (
        purchaseBills.find(
          (bill) =>
            bill.id !== excludeBillId &&
            bill.seller_id === sellerId &&
            String(bill.bill_number ?? '').trim().toLowerCase() === cleanNumber &&
            String(bill.bill_date ?? '').slice(0, 10) === cleanDate
        ) || null
      );
    },
    [purchaseBills]
  );

  const loadBillAttachment = useCallback(async (attachmentId, billId = null) => {
    if (attachmentId) {
      const byId = await db.bill_attachments.get(attachmentId);
      if (byId && byId.is_deleted !== true) return byId;
    }
    if (billId) {
      const byBill = await db.bill_attachments
        .where('bill_id')
        .equals(billId)
        .filter((record) => record.is_deleted !== true)
        .first();
      if (byBill) return byBill;
    }
    return null;
  }, []);

  const saveBill = useCallback(
    async ({
      header,
      items = [],
      discount = 0,
      attachmentBlob = null,
      attachmentMimeType = 'image/webp',
      photoLink = '',
      removeExistingAttachment = false,
      existingBillId = null,
      allowDuplicate = false,
    }) => {
      if (savingLockRef.current) {
        return { ok: false, errorCode: 'alreadySaving' };
      }

      const cleanBillNumber = String(header?.billNumber ?? '').trim();
      const cleanBillDate = String(header?.billDate ?? '').slice(0, 10);
      const billType = header?.billType === 'NON_GST' ? 'NON_GST' : 'GST';
      const seller = sellers.find((item) => item.id === header?.sellerId);
      const cleanPhotoLink = String(photoLink ?? '').trim();

      if (!seller) {
        return { ok: false, errorCode: 'sellerRequired' };
      }
      if (billType === 'GST' && !cleanBillNumber) {
        return { ok: false, errorCode: 'billNumberRequired' };
      }
      if (!cleanBillDate) {
        return { ok: false, errorCode: 'billDateRequired' };
      }
      if (cleanPhotoLink && !isValidHttpsUrl(cleanPhotoLink)) {
        return { ok: false, errorCode: 'invalidPhotoLink' };
      }

      const validItems = Array.isArray(items)
        ? items.filter((line) => Boolean(line?.productId))
        : [];
      if (validItems.length === 0) {
        return { ok: false, errorCode: 'itemsRequired' };
      }

      for (const line of validItems) {
        const qty = Number(line.qty);
        if (!Number.isFinite(qty) || qty <= 0) {
          return { ok: false, errorCode: 'invalidQty' };
        }
        if (billType === 'GST' && (line.taxRate === null || line.taxRate === undefined || line.taxRate === '')) {
          return { ok: false, errorCode: 'taxRateRequired', rowId: line.rowId };
        }
        const mode = line.inputMode === 'FINAL_AMOUNT' ? 'FINAL_AMOUNT' : 'NET_RATE';
        const rawMoney = mode === 'FINAL_AMOUNT' ? Number(line.enteredAmount) : Number(line.netRate);
        if (!Number.isFinite(rawMoney) || rawMoney < 0) {
          return { ok: false, errorCode: 'invalidAmount', rowId: line.rowId };
        }
      }

      const numericDiscount = Number(discount || 0);
      if (!Number.isFinite(numericDiscount) || numericDiscount < 0) {
        return { ok: false, errorCode: 'invalidDiscount' };
      }

      if (!allowDuplicate && cleanBillNumber) {
        const duplicate = findDuplicateBill({
          sellerId: seller.id,
          billNumber: cleanBillNumber,
          billDate: cleanBillDate,
          excludeBillId: existingBillId,
        });
        if (duplicate) {
          return { ok: false, errorCode: 'duplicateBill', duplicateBill: duplicate };
        }
      }

      const taxInputItems = validItems.map((line) => ({
        ...line,
        qty: Number(line.qty),
        mode: line.inputMode === 'FINAL_AMOUNT' ? 'FINAL_AMOUNT' : 'NET_RATE',
        netRate: Number(line.netRate || 0),
        finalAmount: Number(line.enteredAmount || 0),
        gstIncluded: Boolean(line.gstIncluded),
        taxRate:
          line.taxRate !== null && line.taxRate !== undefined && line.taxRate !== ''
            ? Number(line.taxRate)
            : 0,
      }));

      const totals = calculateBillTotals({
        items: taxInputItems,
        discount: numericDiscount,
        billType,
      });

      savingLockRef.current = true;
      setIsSaving(true);

      try {
        let savedBillId = existingBillId || generateUuid();

        await db.transaction(
          'rw',
          db.purchase_bills,
          db.bill_items,
          db.bill_attachments,
          db.products,
          db.product_price_history,
          async () => {
            const now = new Date().toISOString();
            const existingBill = existingBillId
              ? await db.purchase_bills.get(existingBillId)
              : null;

            if (existingBillId && !existingBill) {
              throw new Error('BILL_NOT_FOUND');
            }

            const sellerSnapshot = {
              name: seller.name,
              address: seller.address || '',
              gstin: seller.gstin || '',
            };

            let photoAttachmentId = existingBill?.photo_attachment_id ?? null;

            if (existingBill) {
              const prevItems = await db.bill_items
                .where('bill_id')
                .equals(existingBill.id)
                .filter((record) => record.is_deleted !== true)
                .toArray();
              for (const prev of prevItems) {
                await db.bill_items.update(prev.id, {
                  is_deleted: true,
                  updated_at: now,
                  synced: false,
                });
              }

              const prevHistory = await db.product_price_history
                .where('bill_id')
                .equals(existingBill.id)
                .filter((record) => record.is_deleted !== true)
                .toArray();
              for (const prev of prevHistory) {
                await db.product_price_history.update(prev.id, {
                  is_deleted: true,
                  updated_at: now,
                  synced: false,
                });
              }
            }

            if (attachmentBlob) {
              if (photoAttachmentId) {
                await db.bill_attachments.update(photoAttachmentId, {
                  is_deleted: true,
                  updated_at: now,
                  synced: false,
                });
              }

              const newAttachmentId = generateUuid();
              await db.bill_attachments.add({
                id: newAttachmentId,
                bill_id: savedBillId,
                blob: attachmentBlob,
                mime_type: attachmentBlob.type || attachmentMimeType || 'image/webp',
                size_bytes: attachmentBlob.size,
                remote_storage_path: null,
                upload_status: 'LOCAL_ONLY',
                created_at: now,
                updated_at: now,
                synced: false,
                is_deleted: false,
              });
              photoAttachmentId = newAttachmentId;
            } else if (removeExistingAttachment && photoAttachmentId) {
              await db.bill_attachments.update(photoAttachmentId, {
                is_deleted: true,
                updated_at: now,
                synced: false,
              });
              photoAttachmentId = null;
            }

            const hasPhoto = Boolean(photoAttachmentId || cleanPhotoLink);
            const billRecord = {
              id: savedBillId,
              bill_type: billType,
              bill_number: cleanBillNumber,
              bill_date: cleanBillDate,
              seller_id: seller.id,
              seller_snapshot: sellerSnapshot,
              discount: totals.discount,
              tax_breakdown: totals.taxBreakdown,
              total_taxable: totals.totalTaxable,
              total_tax: totals.totalTax,
              total_amount: totals.totalAmount,
              has_photo: hasPhoto,
              photo_attachment_id: photoAttachmentId,
              photo_link: cleanPhotoLink || null,
              notes: String(header?.notes ?? '').trim() || null,
              version: existingBill ? (Number(existingBill.version) || 1) + 1 : 1,
              created_at: existingBill?.created_at || now,
              updated_at: now,
              synced: false,
              is_deleted: false,
            };

            if (existingBill) {
              await db.purchase_bills.put(billRecord);
            } else {
              await db.purchase_bills.add(billRecord);
            }

            for (let index = 0; index < totals.calculatedItems.length; index += 1) {
              const calc = totals.calculatedItems[index];
              const product =
                (await db.products.get(calc.productId)) ||
                products.find((p) => p.id === calc.productId);
              const packMeta = computeLinePackMeta(calc, calc.netRate);

              await db.bill_items.add({
                id: generateUuid(),
                bill_id: savedBillId,
                product_id: calc.productId,
                product_code_snapshot: calc.productCode || product?.product_id || '',
                product_name_snapshot: calc.productName || product?.name || '',
                qty: calc.qty,
                unit_symbol: packMeta.unitSymbol,
                conversion_ratio: packMeta.conversionRatio,
                base_unit: packMeta.baseUnit,
                pack_chain: packMeta.packChainSnapshot,
                total_base_qty: packMeta.totalBaseQty,
                input_mode: calc.mode,
                entered_amount: calc.enteredAmount ?? null,
                gst_included: Boolean(calc.gstIncluded),
                net_rate: calc.netRate,
                cost_per_base_unit: packMeta.costPerBaseUnit,
                tax_rate: calc.taxRate,
                taxable_amount: calc.taxableAmount,
                cgst_amount: calc.cgst,
                sgst_amount: calc.sgst,
                line_total: calc.lineTotal,
                sort_order: index,
                created_at: now,
                updated_at: now,
                synced: false,
                is_deleted: false,
              });

              if (product) {
                const lineMrp =
                  calc.mrp !== undefined && calc.mrp !== '' && Number(calc.mrp) > 0
                    ? Number(Number(calc.mrp).toFixed(2))
                    : Number(product.mrp || 0);

                await db.products.update(product.id, {
                  last_purchase_price: calc.netRate,
                  mrp: lineMrp,
                  last_purchase_date: cleanBillDate,
                  last_seller_name: seller.name,
                  last_bill_id: savedBillId,
                  updated_at: now,
                  synced: false,
                });

                await db.product_price_history.add({
                  id: generateUuid(),
                  product_id: product.id,
                  bill_id: savedBillId,
                  bill_date: cleanBillDate,
                  purchase_price: calc.netRate,
                  mrp: lineMrp,
                  seller_id: seller.id,
                  seller_name: seller.name,
                  has_photo: hasPhoto,
                  photo_link: cleanPhotoLink || null,
                  created_at: now,
                  updated_at: now,
                  synced: false,
                  is_deleted: false,
                });
              }
            }
          }
        );

        await refreshData();
        return {
          ok: true,
          billId: savedBillId,
          totalAmount: totals.totalAmount,
          isEdit: Boolean(existingBillId),
        };
      } catch (error) {
        if (error instanceof StorageQuotaError) {
          return { ok: false, errorCode: 'storageQuota', message: error.message };
        }
        return { ok: false, errorCode: 'unknown', message: error?.message };
      } finally {
        savingLockRef.current = false;
        setIsSaving(false);
      }
    },
    [sellers, products, findDuplicateBill, refreshData]
  );

  return {
    bills: purchaseBills,
    billItems,
    isSaving,
    getBillItems,
    findDuplicateBill,
    loadBillAttachment,
    saveBill,
  };
}

export default useBills;
