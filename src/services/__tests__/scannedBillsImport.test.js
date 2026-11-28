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
