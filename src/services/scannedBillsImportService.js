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

export async function importScannedBills(fileOrPayload) {
  const parsed = await parseInput(fileOrPayload);
  const payload = validateScannedBillsPayload(parsed);

  return db.transaction(
    'rw',
    db.sellers,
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

      for (const rawBill of payload.bills) {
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
              sku_barcode: '',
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
        const billRecord = {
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
          has_photo: false,
          photo_attachment_id: null,
          photo_link: null,
          scanned_totals: rawBill.scanned_totals || rawBill.totals || null,
          notes: 'Imported from scanned JSON',
          version: 1,
          created_at: now,
          updated_at: now,
          synced: false,
          is_deleted: false,
        };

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
            has_photo: false,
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
        createdSellers,
        createdProducts,
      };
    }
  );
}
