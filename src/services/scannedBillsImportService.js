import db from './db.js';
import { generateNextProductId, generateUuid } from './idService.js';
import { calculateBillTotals } from './taxService.js';
import { calculatePackChainBreakdown } from './unitService.js';

export const SCANNED_BILLS_FORMAT = 'ShopTracker-ScannedBills';
export const SCANNED_BILLS_VERSION = 1;

const norm = (value) => String(value ?? '').trim().toLocaleLowerCase();

function normalizeIsoDate(raw) {
  const value = String(raw ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const dmy = /^(\d{2})[-/](\d{2})[-/](\d{4})$/.exec(value);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
  return new Date().toISOString().slice(0, 10);
}

function normalizeUnit(symbol) {
  const clean = norm(symbol).replace(/[^a-z0-9_-]/g, '');
  return clean || 'pcs';
}

async function parseInput(input) {
  if (typeof input === 'string') return JSON.parse(input);
  if (input && typeof input.text === 'function') return JSON.parse(await input.text());
  return input;
}

export function validateScannedBillsPayload(parsedOrText) {
  let payload;
  try {
    payload = typeof parsedOrText === 'string' ? JSON.parse(parsedOrText) : parsedOrText;
  } catch {
    throw new Error('Invalid scanned bills JSON file.');
  }

  const validRoot = payload && typeof payload === 'object' && !Array.isArray(payload);
  const validFormat = payload?.format === SCANNED_BILLS_FORMAT;
  const validVersion = Number(payload?.version) === SCANNED_BILLS_VERSION;
  const validBills = validRoot && Array.isArray(payload.bills) && payload.bills.length > 0;

  if (!validRoot || !validFormat || !validVersion || !validBills) {
    throw new Error('File does not match ShopTracker-ScannedBills v1 format.');
  }

  for (let i = 0; i < payload.bills.length; i += 1) {
    const bill = payload.bills[i];
    if (!bill || typeof bill !== 'object' || !Array.isArray(bill.items) || bill.items.length === 0) {
      throw new Error(`Bill #${i + 1} has no items.`);
    }
    for (let j = 0; j < bill.items.length; j += 1) {
      const item = bill.items[j];
      if (!item || !String(item.name ?? '').trim()) {
        throw new Error(`Bill #${i + 1}, item #${j + 1} is missing product name.`);
      }
    }
  }

  return payload;
}

const clean = value => norm(value).normalize('NFKC').replace(/\s+/g, ' ');
const stable = value => Array.isArray(value) ? value.map(stable) :
  value && typeof value === 'object' ? Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])])) : value;
export function normalizedBillKey(bill) {
  const totals = bill.totals || {};
  const rows = bill.items.map(row => JSON.stringify([
    clean(row.name), Number(row.qty), Number(row.rate ?? row.net_rate), Number(row.net_amount ?? row.entered_amount),
    Number(row.tax_rate), Number(row.deal_percent ?? row.deal ?? 0), Number(row.discount_percent ?? row.disc ?? 0),
    clean(row.unit_symbol), Number(row.conversion_ratio ?? 1), Boolean(row.gst_included)
  ])).sort();
  return JSON.stringify([clean(bill.seller?.gstin), clean(bill.seller?.name), clean(bill.bill_number),
    normalizeIsoDate(bill.bill_date), Number(totals.total_amount ?? totals.total), Number(bill.discount ?? 0), rows]);
}
async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
}
export function findImportDuplicate(bill, records, sellers, fingerprint) {
  const seller = bill.seller || {};
  return records.find(record => {
    if (fingerprint && [record.normalized_fingerprint, record.edited_fingerprint].includes(fingerprint)) return true;
    const existing = record.seller_snapshot || sellers.find(s => s.id === record.seller_id) || {};
    const sameSeller = seller.gstin && existing.gstin ? clean(seller.gstin) === clean(existing.gstin) :
      Boolean(clean(seller.name)) && clean(seller.name) === clean(existing.name);
    if (!sameSeller || normalizeIsoDate(bill.bill_date) !== record.bill_date) return false;
    const number = clean(bill.bill_number), savedNumber = clean(record.bill_number);
    if (number && savedNumber) return number === savedNumber;
    const total = bill.totals?.total_amount ?? bill.totals?.total;
    return total != null && Math.abs(Number(total) - Number(record.total_amount)) <= 0.02;
  });
}
export const fingerprintImportBill = bill => digest(normalizedBillKey(bill));
export async function checkImportDuplicate(bill, records, sellers) {
  return findImportDuplicate(bill, records, sellers, await digest(normalizedBillKey(bill)));
}
const productKey = value => clean(value).replace(/(\d)\s+(kg|mg|g|ml|l)\b/g, '$1$2').replace(/[^\p{L}\p{N}.]+/gu,' ').trim();
export function matchImportProduct(row, products, seller) {
  const key = productKey(row.name);
  if (!key) return null;
  const tokens = new Set(key.split(' '));
  const size = name => productKey(name).match(/\d+(?:\.\d+)?(?:kg|mg|g|ml|l)\b/g)?.join(',') || '';
  const candidates = products.map(product => {
    const name = productKey(product.name);
    const scoped = (product.seller_aliases || []).filter(a => a.seller_key === clean(seller?.gstin || seller?.name)).map(a=>a.name);
    const names = [product.name, ...(product.aliases || []), ...scoped].map(productKey);
    const barcode = clean(row.barcode ?? row.sku_barcode);
    const knownBarcode = clean(product.sku_barcode);
    const exact = names.includes(key) || (row.aliases || []).some(a => productKey(a) && names.includes(productKey(a)));
    const overlap = name.split(' ').filter(t => tokens.has(t)).length / Math.max(tokens.size, name.split(' ').length);
    const hard = ['brand','variant','flavour','pack_size','weight','volume'].some(k => row[k] && product[k] && clean(row[k]) !== clean(product[k])) ||
      (size(row.name) && size(product.name) && size(row.name) !== size(product.name)) ||
      (row.unit_symbol && product.unit && clean(row.unit_symbol) !== clean(product.unit)) ||
      (row.base_unit && product.base_unit && clean(row.base_unit) !== clean(product.base_unit)) ||
      (row.conversion_ratio && product.conversion_ratio && Number(row.conversion_ratio) !== Number(product.conversion_ratio)) ||
      (row.mrp > 0 && product.mrp > 0 && Math.abs(row.mrp - product.mrp) / Math.max(row.mrp, product.mrp) > .2) ||
      (barcode && knownBarcode && barcode !== knownBarcode);
    const score = barcode && barcode === knownBarcode ? 100 : exact ? 95 : Math.round(overlap * 89);
    return { product, confidence: hard ? Math.min(score,59) : score };
  }).sort((a,b) => b.confidence - a.confidence);
  if (candidates[0]?.confidence >= 90 && candidates[1]?.confidence === candidates[0].confidence) {
    return {...candidates[0], confidence:89};
  }
  return candidates[0] || null;
}
export function validImportConversion(row, units) {
  const unit = clean(row.unit_symbol), base = clean(row.base_unit);
  const ratio = Number(row.conversion_ratio);
  return [unit,base].every(symbol => units.some(u => !u.is_deleted && clean(u.symbol) === symbol)) &&
    Number.isFinite(ratio) && (unit === base ? ratio === 1 : ratio > 1);
}

export async function importScannedBills(fileOrPayload, verification) {
  const parsed = await parseInput(fileOrPayload);
  const payload = validateScannedBillsPayload(parsed);

  const fingerprints = await Promise.all(payload.bills.map(b => digest(normalizedBillKey(b))));
  const original = verification ? JSON.stringify(stable(verification.source)) : null;
  const sourceHash = original ? await digest(original) : null;
  return db.transaction(
    'rw',
    db.sellers,
    db.units,
    db.bill_attachments,
    db.products,
    db.purchase_bills,
    db.bill_items,
    db.product_price_history,
    async () => {
      const now = new Date().toISOString();
      const activeSellers = await db.sellers.filter((s) => s.is_deleted !== true).toArray();
      const allProducts = await db.products.toArray();
      const activeProducts = allProducts.filter((product) => product.is_deleted !== true);
      const activeBills = await db.purchase_bills.filter((b) => b.is_deleted !== true).toArray();

      const cashDefault = activeSellers.find((s) => s.is_cash_default) || activeSellers[0] || null;
      let importedCount = 0;
      let skippedDuplicates = 0;
      let createdSellers = 0;
      let createdProducts = 0;

      let duplicate;
      const units = verification ? await db.units.toArray() : [];
      for (const [index, rawBill] of payload.bills.entries()) {
        const fingerprint = fingerprints[index];
        duplicate = findImportDuplicate(rawBill, activeBills, activeSellers, fingerprint) ||
          (verification && findImportDuplicate(verification.originalBill, activeBills, activeSellers, verification.originalFingerprint));
        if (duplicate) { skippedDuplicates += 1; continue; }
        if (verification && !verification.photo?.blob && !verification.skipPhoto) throw new Error('Attach the original bill photo or confirm Skip Photo.');
        if (verification && rawBill.items.some(row => !validImportConversion(row, units))) throw new Error('Unit missing or invalid conversion.');
        const billType = rawBill.bill_type === 'GST' ? 'GST' : 'NON_GST';
        const billDate = normalizeIsoDate(rawBill.bill_date);
        const billNumber = String(rawBill.bill_number ?? '').trim();
        const discount = Math.max(0, Number(rawBill.discount) || 0);

        // Match or create seller
        const sellerIn = rawBill.seller || {};
        const sellerName = String(sellerIn.name ?? '').trim();
        const sellerGstin = String(sellerIn.gstin ?? '').trim().toUpperCase();
        let seller = null;

        if (sellerGstin) {
          seller = activeSellers.find((s) => norm(s.gstin) === norm(sellerGstin)) || null;
        }
        if (!seller && sellerName) {
          seller = activeSellers.find((s) => norm(s.name) === norm(sellerName)) || null;
        }
        if (!seller && sellerName) {
          seller = {
            id: generateUuid(),
            name: sellerName,
            address: String(sellerIn.address ?? '').trim(),
            gstin: sellerGstin,
            phone: String(sellerIn.phone ?? '').trim(),
            is_cash_default: false,
            created_at: now,
            updated_at: now,
            synced: false,
            is_deleted: false,
          };
          await db.sellers.add(seller);
          activeSellers.push(seller);
          createdSellers += 1;
        }
        if (!seller) {
          seller = cashDefault || {
            id: generateUuid(),
            name: 'Cash Purchase (Default)',
            address: '',
            gstin: '',
            phone: '',
            is_cash_default: true,
          };
        }

        // Skip duplicate bills when billNumber is present
        if (billNumber) {
          const isDup = activeBills.some(
            (b) =>
              b.seller_id === seller.id &&
              norm(b.bill_number) === norm(billNumber) &&
              String(b.bill_date ?? '').slice(0, 10) === billDate
          );
          if (isDup) {
            skippedDuplicates += 1;
            continue;
          }
        }

        // Resolve/create products and prepare taxService inputs
        const taxInputs = [];
        for (const rawItem of rawBill.items) {
          const itemName = String(rawItem.name ?? '').trim();
          const qty = Number(rawItem.qty) > 0 ? Number(rawItem.qty) : 1;
          const unitSymbol = normalizeUnit(rawItem.unit_symbol);
          const ratio = Number(rawItem.conversion_ratio) > 0 ? Number(rawItem.conversion_ratio) : 1;
          const baseUnit = normalizeUnit(rawItem.base_unit || unitSymbol);
          const taxRate = billType === 'GST' ? Math.max(0, Number(rawItem.tax_rate) || 0) : 0;
          const mrp = Math.max(0, Number(rawItem.mrp) || 0);
          const amountSource = rawBill.amount_source === 'CALCULATED' ? 'CALCULATED' : 'SCANNED';
          const inputMode = amountSource === 'SCANNED'
            ? 'FINAL_AMOUNT'
            : (rawItem.input_mode === 'FINAL_AMOUNT' ? 'FINAL_AMOUNT' : 'NET_RATE');
          const netRate = Math.max(0, Number(rawItem.net_rate) || 0);
          const rate = Number(rawItem.rate ?? rawItem.list_rate ?? rawItem.gross_rate);
          const dealPercent = Math.max(0, Number(rawItem.deal_percent ?? rawItem.deal) || 0);
          const lineDiscountPercent = Math.max(0, Number(rawItem.discount_percent ?? rawItem.disc_percent ?? rawItem.disc) || 0);
          const formulaAmount = Number.isFinite(rate) && rate > 0
            ? qty * rate * (1 - dealPercent / 100) * (1 - lineDiscountPercent / 100)
            : Number(rawItem.net_amount ?? rawItem.entered_amount ?? netRate * qty);
          const enteredAmount = Math.max(0, amountSource === 'SCANNED' ? formulaAmount : Number(rawItem.entered_amount ?? netRate * qty));
          const gstIncluded = Boolean(rawItem.gst_included);
          const rawAliases = Array.isArray(rawItem.aliases)
            ? rawItem.aliases.map((a) => String(a ?? '').trim()).filter(Boolean)
            : [];

          let product =
            activeProducts.find(
              (p) =>
                norm(p.name) === norm(itemName) ||
                (Array.isArray(p.aliases) && p.aliases.some((al) => norm(al) === norm(itemName)))
            ) || null;

          if (verification) {
            const suggested = matchImportProduct(rawItem, activeProducts, sellerIn);
            const choice = rawItem.match_choice;
            product = choice === 'new' ? null : choice ? activeProducts.find(p => p.id === choice) :
              suggested?.confidence >= 90 ? suggested.product : null;
            if (!choice && !product) throw new Error('Confirm the product for ' + itemName);
            if (choice && choice !== 'new' && !product) throw new Error('The selected product no longer exists.');
          }
          if (!product) {
            const packChain =
              ratio > 1 && baseUnit !== unitSymbol
                ? [{ unit: unitSymbol }, { unit: baseUnit, conversionRatio: ratio }]
                : [{ unit: unitSymbol }];

            product = {
              id: generateUuid(),
              product_id: generateNextProductId(allProducts),
              name: itemName,
              aliases: rawAliases,
              sku_barcode: String(rawItem.barcode ?? rawItem.sku_barcode ?? ''),
              ...Object.fromEntries(['brand','variant','flavour','pack_size','weight','volume'].filter(k=>rawItem[k]!=null).map(k=>[k,rawItem[k]])),
              company_id: null,
              category_id: null,
              mrp,
              last_purchase_price: netRate,
              default_tax_rate: billType === 'GST' ? taxRate : null,
              unit: unitSymbol,
              conversion_ratio: ratio,
              base_unit: baseUnit,
              pack_chain: packChain,
              last_purchase_date: billDate,
              last_seller_name: seller.name,
              last_bill_id: null,
              created_at: now,
              updated_at: now,
              synced: false,
              is_deleted: false,
            };
            await db.products.add(product);
            allProducts.push(product);
            activeProducts.push(product);
            createdProducts += 1;
          }

          if (verification) {
            const importedName = String(rawItem.imported_product_name || itemName);
            const aliases = [...new Set([...(product.aliases || []), importedName, ...rawAliases])];
            const sellerKey = clean(sellerIn.gstin || sellerIn.name);
            const sellerAliases = [...(product.seller_aliases || [])];
            if (sellerKey && !sellerAliases.some(a => a.seller_key === sellerKey && clean(a.name) === clean(importedName))) {
              sellerAliases.push({seller_key:sellerKey,seller_name:sellerName,name:importedName});
            }
            await db.products.update(product.id, {aliases,seller_aliases:sellerAliases,updated_at:now,synced:false});
            Object.assign(product,{aliases,seller_aliases:sellerAliases});
          }
          taxInputs.push({
            product,
            scan: rawItem,
            qty,
            unitSymbol,
            conversionRatio: ratio,
            baseUnit,
            mode: inputMode,
            netRate,
            finalAmount: enteredAmount,
            gstIncluded,
            taxRate,
            mrp,
          });
        }

        const calculatedTotals = calculateBillTotals({
          items: taxInputs,
          discount: rawBill.amount_source === 'CALCULATED' ? discount : 0,
          billType,
        });
        const rawTotals = rawBill.scanned_totals || rawBill.totals || {};
        const scannedTaxable = Number(rawTotals.total_taxable ?? rawTotals.taxable);
        const scannedTax = Number(rawTotals.total_tax ?? rawTotals.tax);
        const scannedAmount = Number(rawTotals.total_amount ?? rawTotals.total);
        const hasScannedTotals = Number.isFinite(scannedTaxable) && Number.isFinite(scannedTax)
          && Number.isFinite(scannedAmount);
        const selectedSource = rawBill.amount_source === 'CALCULATED' ? 'CALCULATED' : (rawBill.amount_source === 'SCANNED_TAXABLE' ? 'SCANNED_TAXABLE' : 'SCANNED_TOTAL');
        const totals = selectedSource === 'CALCULATED' || !hasScannedTotals
          ? calculatedTotals
          : {
              ...calculatedTotals,
              totalTaxable: scannedTaxable,
              totalTax: scannedTax,
              totalAmount: selectedSource === 'SCANNED_TAXABLE' ? Number((scannedTaxable + scannedTax).toFixed(2)) : scannedAmount,
              discount,
            };

        const billId = generateUuid();
        const photo = verification?.photo;
        const attachmentId = photo?.blob ? generateUuid() : null;
        const billRecord = {
          normalized_fingerprint: verification?.originalFingerprint || fingerprint,
          edited_fingerprint: fingerprint,
          ...(verification ? {
            import_session_id: verification.sessionId,
            source_file_name: verification.fileName,
            source_file_type: verification.fileType,
            source_json_hash: sourceHash,
            normalized_source_json: original,
            photo_status: attachmentId ? 'attached' : 'missing',
            verification_status: attachmentId ? 'complete' : 'incomplete',
          } : {}),
          id: billId,
          bill_type: billType,
          bill_number: billNumber,
          bill_date: billDate,
          seller_id: seller.id,
          seller_snapshot: {
            name: sellerName || seller.name,
            phone: sellerIn.phone ?? seller.phone ?? '',
            address: sellerIn.address ?? seller.address ?? '',
            gstin: sellerIn.gstin ?? seller.gstin ?? '',
          },
          discount: rawBill.amount_source === 'CALCULATED' ? totals.discount : discount,
          tax_breakdown: totals.taxBreakdown,
          total_taxable: totals.totalTaxable,
          total_tax: totals.totalTax,
          total_amount: totals.totalAmount,
          has_photo: Boolean(attachmentId),
          photo_attachment_id: attachmentId,
          photo_link: null,
          scanned_totals: rawBill.scanned_totals || rawBill.totals || null,
          notes: 'Imported from scanned JSON',
          version: 1,
          created_at: now,
          updated_at: now,
          synced: false,
          is_deleted: false,
        };

        if (attachmentId) await db.bill_attachments.add({
          id:attachmentId, bill_id:billId, blob:photo.blob, mime_type:photo.mimeType, width:photo.width,
          height:photo.height, size_bytes:photo.sizeBytes, upload_status:'LOCAL_ONLY',
          created_at:now, updated_at:now, synced:false, is_deleted:false
        });
        await db.purchase_bills.add(billRecord);
        activeBills.push(billRecord);

        for (let idx = 0; idx < totals.calculatedItems.length; idx += 1) {
          const calc = totals.calculatedItems[idx];
          const prod = calc.product;
          const chain =
            calc.conversionRatio > 1 && calc.baseUnit !== calc.unitSymbol
              ? [{ unit: calc.unitSymbol }, { unit: calc.baseUnit, conversionRatio: calc.conversionRatio }]
              : [{ unit: calc.unitSymbol }];
          const breakdown = calculatePackChainBreakdown({
            qty: calc.qty,
            netRate: calc.netRate > 0 ? calc.netRate : 1,
            chain,
          });
          const bottom = breakdown[breakdown.length - 1];
          const costPerBase = calc.netRate > 0 ? Number(bottom?.costPerUnit ?? 0) : 0;

          await db.bill_items.add({
            id: generateUuid(),
            bill_id: billId,
            product_id: prod.id,
            product_code_snapshot: prod.product_id,
            product_name_snapshot: String(calc.scan.name).trim(),
            aliases_snapshot: calc.scan.aliases ?? [],
            imported_product_name: calc.scan.imported_product_name || calc.scan.name,
            seller_product_name: calc.scan.imported_product_name || calc.scan.name,
            product_match_status: calc.scan.match_choice === 'new' ? 'new' : calc.scan.match_choice ? 'confirmed' : 'matched',
            product_match_confidence: calc.scan.match_confidence ?? null,
            needs_review: Boolean(calc.scan.needs_review),
            note: String(calc.scan.note ?? ''),
            mrp: calc.mrp,
            scanned_net_rate: Number(calc.scan.net_rate ?? 0),
            scanned_entered_amount: Number(calc.scan.entered_amount ?? 0),
            qty: calc.qty,
            unit_symbol: calc.unitSymbol,
            conversion_ratio: calc.conversionRatio,
            base_unit: calc.baseUnit,
            pack_chain: chain,
            total_base_qty: Number((bottom?.quantity ?? calc.qty).toFixed(3)),
            input_mode: calc.mode,
            entered_amount: calc.enteredAmount ?? null,
            gst_included: Boolean(calc.gstIncluded),
            net_rate: calc.netRate,
            cost_per_base_unit: costPerBase,
            tax_rate: calc.taxRate,
            taxable_amount: calc.taxableAmount,
            cgst_amount: calc.cgst,
            sgst_amount: calc.sgst,
            line_total: calc.lineTotal,
            sort_order: idx,
            created_at: now,
            updated_at: now,
            synced: false,
            is_deleted: false,
          });

          const nextMrp = calc.mrp > 0 ? calc.mrp : Number(prod.mrp || 0);
          await db.products.update(prod.id, {
            last_purchase_price: calc.netRate,
            mrp: nextMrp,
            last_purchase_date: billDate,
            last_seller_name: seller.name,
            last_bill_id: billId,
            updated_at: now,
            synced: false,
          });
          prod.last_purchase_price = calc.netRate;
          prod.mrp = nextMrp;

          await db.product_price_history.add({
            id: generateUuid(),
            product_id: prod.id,
            bill_id: billId,
            bill_date: billDate,
            purchase_price: calc.netRate,
            mrp: nextMrp,
            seller_id: seller.id,
            seller_name: seller.name,
            has_photo: Boolean(attachmentId),
            photo_link: null,
            created_at: now,
            updated_at: now,
            synced: false,
            is_deleted: false,
          });
        }

        importedCount += 1;
      }

      return {
        importedCount,
        skippedDuplicates,
        duplicate,
        createdSellers,
        createdProducts,
      };
    }
  );
}
