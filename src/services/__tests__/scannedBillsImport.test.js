import { describe, expect, it } from 'vitest';
import {
  SCANNED_BILLS_FORMAT,
  SCANNED_BILLS_VERSION,
  validateScannedBillsPayload,
} from '../scannedBillsImportService.js';

describe('scannedBillsImportService', () => {
  it('accepts valid ShopTracker-ScannedBills v1 payload', () => {
    const payload = {
      format: SCANNED_BILLS_FORMAT,
      version: SCANNED_BILLS_VERSION,
      bills: [
        {
          bill_type: 'GST',
          bill_number: 'INV-1042',
          bill_date: '2026-11-28',
          discount: 0,
          seller: { name: 'Gupta Traders', gstin: '09AAMFS4158F1ZV' },
          items: [
            {
              name: 'Tata Tea Gold 250g',
              qty: 2,
              unit_symbol: 'pcs',
              conversion_ratio: 1,
              base_unit: 'pcs',
              input_mode: 'NET_RATE',
              net_rate: 118,
              tax_rate: 5,
              mrp: 140,
            },
          ],
        },
      ],
    };

    const validated = validateScannedBillsPayload(JSON.stringify(payload));
    expect(validated.bills).toHaveLength(1);
    expect(validated.bills[0].items[0].name).toBe('Tata Tea Gold 250g');
  });

  it('rejects wrong format or missing items', () => {
    expect(() => validateScannedBillsPayload('{"format":"wrong","version":1,"bills":[{}]}')).toThrow();
    expect(() =>
      validateScannedBillsPayload({
        format: SCANNED_BILLS_FORMAT,
        version: SCANNED_BILLS_VERSION,
        bills: [{ bill_type: 'NON_GST', items: [] }],
      })
    ).toThrow();
  });
});

describe('verified import matching and duplicate guards', () => {
  it('ignores row order and normalized names but distinguishes invoice numbers', async () => {
    const {normalizedBillKey,findImportDuplicate} = await import('../scannedBillsImportService.js');
    const bill = {seller:{name:'Example Store'},bill_number:'A1',bill_date:'2025-04-01',totals:{total:40},
      items:[{name:'Tea',qty:1,net_rate:10},{name:'Soap',qty:2,net_rate:15}]};
    expect(normalizedBillKey(bill)).toBe(normalizedBillKey({...bill,items:[bill.items[1],{...bill.items[0],name:' TEA '}]}));
    const existing = {seller_snapshot:bill.seller,bill_number:'A1',bill_date:bill.bill_date,total_amount:40};
    expect(findImportDuplicate(bill,[existing],[])).toBe(existing);
    expect(findImportDuplicate({...bill,bill_number:'A2'},[existing],[])).toBeUndefined();
  });
  it('learns aliases conservatively and checks unit conversion', async () => {
    const {matchImportProduct,validImportConversion} = await import('../scannedBillsImportService.js');
    const products = [{name:'Tea Gold 250g',aliases:['Gold Tea 250 G'],unit:'pcs',mrp:50}];
    expect(matchImportProduct({name:'Gold Tea 250g'},products,{name:'Another shop'}).confidence).toBeGreaterThanOrEqual(90);
    expect(matchImportProduct({name:'Tea Gold 500g'},products).confidence).toBeLessThan(60);
    const units = [{symbol:'box'},{symbol:'pcs'}];
    expect(validImportConversion({unit_symbol:'box',base_unit:'pcs',conversion_ratio:12},units)).toBe(true);
    expect(validImportConversion({unit_symbol:'box',base_unit:'pcs',conversion_ratio:1},units)).toBe(false);
  });
});
