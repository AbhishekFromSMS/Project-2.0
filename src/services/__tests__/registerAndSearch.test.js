import { describe, expect, it } from 'vitest';
import { buildGstPurchaseRegister } from '../registerService.js';
import { searchProducts, searchSellers } from '../searchService.js';

const bills = [
  {
    id: 'later',
    bill_type: 'GST',
    bill_date: '2026-07-10',
    bill_number: 'INV-2',
    seller_snapshot: { name: 'Second Seller', address: 'Varanasi', gstin: '09AAAAA0000A1Z5' },
    discount: 0,
    total_amount: 118,
    tax_breakdown: [{ taxRate: 18, perPercent: 9, taxableAmount: 100, cgst: 9, sgst: 9 }],
  },
  {
    id: 'multi',
    bill_type: 'GST',
    bill_date: '2026-07-02',
    bill_number: 'INV-1',
    seller_snapshot: { name: 'Sunny Enterprises', address: 'Mahmoorganj, Varanasi', gstin: '09AAMFS4158F1ZV' },
    discount: 0.01,
    total_amount: 153.01,
    tax_breakdown: [
      { taxRate: 18, perPercent: 9, taxableAmount: 40, cgst: 3.6, sgst: 3.6 },
      { taxRate: 5, perPercent: 2.5, taxableAmount: 100, cgst: 2.5, sgst: 2.5 },
    ],
  },
  { id: 'cash', bill_type: 'NON_GST', bill_date: '2026-07-01', is_deleted: false },
  { id: 'deleted', bill_type: 'GST', bill_date: '2026-07-01', is_deleted: true },
  { id: 'other-month', bill_type: 'GST', bill_date: '2026-08-01', tax_breakdown: [] },
];

describe('buildGstPurchaseRegister', () => {
  it('filters, chronologically sorts, expands slabs, and totals in paise', () => {
    const register = buildGstPurchaseRegister({ bills, month: '2026-07' });

    expect(register.rows).toHaveLength(3);
    expect(register.rows[0]).toMatchObject({
      sr: 1,
      sellerName: 'Sunny Enterprises\nMahmoorganj, Varanasi',
      date: '02-07-26',
      invoiceNo: 'INV-1',
      perPercent: 2.5,
      discount: 0.01,
      amount: 153.01,
      billGroupIndex: 0,
    });
    expect(register.rows[1]).toMatchObject({
      sr: '', sellerName: '', gstNumber: '', date: '', invoiceNo: '', perPercent: 9,
      discount: '', amount: '', billGroupIndex: 0,
    });
    expect(register.rows[2]).toMatchObject({ sr: 2, invoiceNo: 'INV-2', billGroupIndex: 1 });
    expect(register.totals).toEqual({
      totalCgst: 15.1,
      totalSgst: 15.1,
      totalTaxable: 240,
      totalDiscount: 0.01,
      totalAmount: 271.01,
    });
    expect(register.rows[2].runningTotals).toEqual(register.totals);
  });

  it('supports inclusive custom date ranges', () => {
    const register = buildGstPurchaseRegister({ bills, startDate: '2026-07-10', endDate: '2026-07-10' });
    expect(register.rows.map((row) => row.billId)).toEqual(['later']);
  });
});

describe('alias and typo search', () => {
  const products = [
    { id: 'tea', name: 'Tata Tea Gold 250g', product_id: 'PRD-0002', aliases: ['gold chai'] },
    { id: 'other', name: 'Golden Tea Biscuits', product_id: 'PRD-0001', sku_barcode: '89010001', aliases: [] },
    { id: 'deleted', name: 'Gold Chai', aliases: ['gold chai'], is_deleted: true },
  ];

  it('ranks exact alias before partial matches and returns canonical records', () => {
    const results = searchProducts(products, 'gold chai');
    expect(results.map((product) => product.id)).toEqual(['tea']);
    expect(results[0].name).toBe('Tata Tea Gold 250g');
  });

  it('matches IDs, barcodes, partials, and bounded misspellings', () => {
    expect(searchProducts(products, 'PRD-0002')[0].id).toBe('tea');
    expect(searchProducts(products, '89010001')[0].id).toBe('other');
    expect(searchProducts(products, 'Tea Gold')[0].id).toBe('tea');
    expect(searchProducts(products, 'tata tee')[0].id).toBe('tea');
    expect(searchProducts(products, 'completely unrelated')).toEqual([]);
  });

  it('searches seller identity fields with the same ranking rules', () => {
    const sellers = [
      { id: 'sunny', name: 'Sunny Enterprises', gstin: '09AAMFS4158F1ZV', address: 'Mahmoorganj' },
      { id: 'gupta', name: 'Gupta and Gupta', phone: '9876543210' },
    ];
    expect(searchSellers(sellers, 'sunny')[0].id).toBe('sunny');
    expect(searchSellers(sellers, 'Mahmurganj')[0].id).toBe('sunny');
    expect(searchSellers(sellers, '9876543210')[0].id).toBe('gupta');
  });
});

