import { afterEach, describe, expect, it, vi } from 'vitest';
import ExcelJS from 'exceljs';
import { calculateBillTotals } from '../taxService.js';
import { buildGstPurchaseRegister } from '../registerService.js';
import { generateExcelBuffer } from '../exportExcelService.js';
import { generatePdfArrayBuffer } from '../exportPdfService.js';
import seedSellers from '../../data/seedSellers.js';

const toPaise = (value) => Math.round(value * 100);

afterEach(() => vi.restoreAllMocks());

describe('production seed', () => {
  it('contains only the default cash seller', () => {
    expect(seedSellers).toHaveLength(1);
    expect(seedSellers[0]).toMatchObject({ name: 'Cash Purchase (Default)', is_cash_default: true });
  });
});

describe('GST calculation, register, and exporters pipeline', () => {
  it('keeps a discounted 0%/5%/18% invoice consistent through Excel and PDF', async () => {
    const totals = calculateBillTotals({
      billType: 'GST',
      discount: 1.01,
      items: [
        { qty: 2, netRate: 12.34, taxRate: 0 },
        { qty: 3, netRate: 10.01, taxRate: 5 },
        { qty: 1, mode: 'FINAL_AMOUNT', finalAmount: 118, gstIncluded: true, taxRate: 18 },
      ],
    });

    expect(totals).toMatchObject({
      totalTaxable: 153.7,
      totalTax: 19.37,
      discount: 1.01,
      totalAmount: 173.07,
    });
    expect(totals.taxBreakdown).toEqual([
      { taxRate: 0, perPercent: 0, taxableAmount: 24.52, cgst: 0, sgst: 0 },
      { taxRate: 5, perPercent: 2.5, taxableAmount: 29.83, cgst: 0.74, sgst: 0.75 },
      { taxRate: 18, perPercent: 9, taxableAmount: 99.35, cgst: 8.94, sgst: 8.94 },
    ]);

    const register = buildGstPurchaseRegister({
      month: '2026-11',
      bills: [{
        id: 'gst-1',
        bill_type: 'GST',
        bill_date: '2026-11-28',
        bill_number: 'INV-001',
        seller_snapshot: { name: 'Test Seller', gstin: '09AAAAA0000A1Z5' },
        discount: totals.discount,
        total_amount: totals.totalAmount,
        tax_breakdown: totals.taxBreakdown,
      }, {
        id: 'cash-1',
        bill_type: 'NON_GST',
        bill_date: '2026-11-28',
        total_amount: 999,
      }],
    });

    expect(register.rows).toHaveLength(3);
    expect(register.totals).toEqual({
      totalCgst: 9.68,
      totalSgst: 9.69,
      totalTaxable: 153.7,
      totalDiscount: 1.01,
      totalAmount: 173.07,
    });
    expect(toPaise(register.totals.totalTaxable)).toBe(toPaise(totals.totalTaxable));
    expect(toPaise(register.totals.totalAmount)).toBe(toPaise(totals.totalAmount));
    expect(toPaise(register.totals.totalCgst + register.totals.totalSgst)).toBe(toPaise(totals.totalTax));

    const excelBuffer = await generateExcelBuffer(register);
    expect(excelBuffer).toBeInstanceOf(Uint8Array);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(excelBuffer);
    const sheet = workbook.getWorksheet('GST Purchase Register');
    expect(sheet.getCell('F5').value).toBe(register.totals.totalCgst);
    expect(sheet.getCell('G5').value).toBe(register.totals.totalSgst);
    expect(sheet.getCell('H5').value).toBe(register.totals.totalTaxable);
    expect(sheet.getCell('J5').value).toBe(register.totals.totalAmount);

    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const pdfBuffer = generatePdfArrayBuffer(register, { title: 'QA Register' });
    expect(warn.mock.calls.filter(([message]) => String(message).includes('could not fit page'))).toHaveLength(0);
    expect(pdfBuffer).toBeInstanceOf(ArrayBuffer);
    expect(new Uint8Array(pdfBuffer).slice(0, 5)).toEqual(new TextEncoder().encode('%PDF-'));
    expect(pdfBuffer.byteLength).toBeGreaterThan(1000);
  });

  it('distinguishes GST-included and GST-excluded final amounts', () => {
    const included = calculateBillTotals({
      billType: 'GST',
      items: [{ qty: 1, mode: 'FINAL_AMOUNT', finalAmount: 118, gstIncluded: true, taxRate: 18 }],
    });
    const excluded = calculateBillTotals({
      billType: 'GST',
      items: [{ qty: 1, mode: 'FINAL_AMOUNT', finalAmount: 118, gstIncluded: false, taxRate: 18 }],
    });
    expect(included).toMatchObject({ totalTaxable: 100, totalTax: 18, totalAmount: 118 });
    expect(excluded).toMatchObject({ totalTaxable: 118, totalTax: 21.24, totalAmount: 139.24 });
  });
});
