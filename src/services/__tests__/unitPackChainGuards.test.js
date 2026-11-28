import { describe, expect, it } from 'vitest';
import { calculatePackChainBreakdown, calculateQuantityBreakdown } from '../unitService.js';

describe('unitService multi-level pack chains', () => {
  it('converts decimal quantities through case -> bundle -> piece', () => {
    expect(calculatePackChainBreakdown({
      qty: 1.5,
      netRate: 1000,
      chain: [
        { unit: 'cs' },
        { unit: 'bdl', conversionRatio: 10 },
        { unit: 'pcs', conversionRatio: 10 },
      ],
    })).toEqual([
      { unit: 'cs', quantity: 1.5, unitsPerPurchaseUnit: 1, costPerUnit: 1000 },
      { unit: 'bdl', quantity: 15, unitsPerPurchaseUnit: 10, costPerUnit: 100 },
      { unit: 'pcs', quantity: 150, unitsPerPurchaseUnit: 100, costPerUnit: 10 },
    ]);
  });

  it('rejects zero and negative quantities, ratios, rates, and malformed chains', () => {
    expect(() => calculateQuantityBreakdown({ qty: 0, conversionRatio: 10, netRate: 100 })).toThrow(RangeError);
    expect(() => calculateQuantityBreakdown({ qty: 1, conversionRatio: -1, netRate: 100 })).toThrow(RangeError);
    expect(() => calculatePackChainBreakdown({ qty: -1, netRate: 100, chain: [{ unit: 'cs' }] })).toThrow(RangeError);
    expect(() => calculatePackChainBreakdown({ qty: 1, netRate: 0, chain: [{ unit: 'cs' }] })).toThrow(RangeError);
    expect(() => calculatePackChainBreakdown({ qty: 1, netRate: 100, chain: [] })).toThrow(RangeError);
    expect(() => calculatePackChainBreakdown({
      qty: 1, netRate: 100, chain: [{ unit: 'cs' }, { unit: 'bdl', conversionRatio: 0 }],
    })).toThrow(RangeError);
  });
});
