import { describe, expect, it } from 'vitest';
import { calculateBillTotals } from '../taxService.js';
import { calculatePackChainBreakdown, calculateQuantityBreakdown } from '../unitService.js';
import { generateNextProductId, generateUuid } from '../idService.js';
import { isValidGstin, isValidHttpsUrl } from '../../utils/validators.js';

describe('taxService', () => {
  it('calculates GST and paise-safe rounding for single and multiple slabs', () => {
    const result = calculateBillTotals({
      billType: 'GST',
      items: [
        { qty: 1, netRate: 100.01, taxRate: 5 },
        { qty: 2, netRate: 50.05, taxRate: 18 },
      ],
    });

    expect(result.totalTaxable).toBe(200.11);
    expect(result.totalTax).toBe(23.02);
    expect(result.totalAmount).toBe(223.13);
    expect(result.taxBreakdown).toEqual([
      { taxRate: 5, perPercent: 2.5, taxableAmount: 100.01, cgst: 2.5, sgst: 2.5 },
      { taxRate: 18, perPercent: 9, taxableAmount: 100.1, cgst: 9.01, sgst: 9.01 },
    ]);
  });

  it('keeps Non-GST tax at zero and allocates discount exactly', () => {
    const result = calculateBillTotals({
      billType: 'NON_GST',
      discount: 0.01,
      items: [{ qty: 3, netRate: 0.1, taxRate: 18 }],
    });
    expect(result).toMatchObject({ totalTaxable: 0.29, totalTax: 0, totalAmount: 0.29, discount: 0.01 });
  });
});

describe('unitService', () => {
  it('calculates one-step and multi-level pack conversions', () => {
    expect(calculateQuantityBreakdown({ qty: 2, conversionRatio: 24, netRate: 1200 }))
      .toEqual({ totalBaseQty: 48, costPerBaseUnit: 50 });
    expect(calculatePackChainBreakdown({
      qty: 2,
      netRate: 1200,
      chain: [
        { unit: 'case' },
        { unit: 'box', conversionRatio: 4 },
        { unit: 'pcs', conversionRatio: 6 },
      ],
    })).toEqual([
      { unit: 'case', quantity: 2, unitsPerPurchaseUnit: 1, costPerUnit: 1200 },
      { unit: 'box', quantity: 8, unitsPerPurchaseUnit: 4, costPerUnit: 300 },
      { unit: 'pcs', quantity: 48, unitsPerPurchaseUnit: 24, costPerUnit: 50 },
    ]);
  });
});

describe('idService', () => {
  it('generates the next PRD code while ignoring unrelated IDs', () => {
    expect(generateNextProductId([{ product_id: 'PRD-0009' }, { product_id: 'SKU-99' }, 'prd-0012']))
      .toBe('PRD-0013');
  });

  it('generates a UUID v4', () => {
    expect(generateUuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });
});

describe('validators', () => {
  it('validates GSTIN and https-only photo links', () => {
    expect(isValidGstin('09AAMFS4158F1ZV')).toBe(true);
    expect(isValidGstin('09AAMFS4158F1Z')).toBe(false);
    expect(isValidHttpsUrl('https://drive.google.com/file/123')).toBe(true);
    expect(isValidHttpsUrl('http://drive.google.com/file/123')).toBe(false);
    expect(isValidHttpsUrl('javascript:alert(1)')).toBe(false);
  });
});

