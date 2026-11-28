import { describe, expect, it } from 'vitest';
import ExcelJS from 'exceljs';
import { BACKUP_SCHEMA_VERSION, BACKUP_TABLES, validateBackupData } from '../backupService.js';
import { buildExcelWorkbook, generateExcelBuffer, sanitizeExcelText } from '../exportExcelService.js';

function validBackup() {
  return {
    format: 'ShopTrackerDB-backup',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: '2026-11-28T00:00:00.000Z',
    tables: Object.fromEntries(BACKUP_TABLES.map((name) => [name, []])),
  };
}

const register = {
  rows: [{
    sr: 1,
    sellerName: '=HYPERLINK("https://bad.example")',
    gstNumber: '+09AAMFS4158F1ZV',
    date: '02-07-26',
    invoiceNo: '@INV-1',
    cgst: 2.5,
    sgst: 2.5,
    taxable: 100,
    discount: 0,
    amount: 105,
    perPercent: 2.5,
    billGroupIndex: 0,
  }],
  totals: { totalCgst: 2.5, totalSgst: 2.5, totalTaxable: 100, totalDiscount: 0, totalAmount: 105 },
};

describe('backup validation', () => {
  it('accepts an object or JSON text only when all required tables exist', () => {
    const payload = validBackup();
    expect(validateBackupData(payload)).toBe(payload);
    expect(validateBackupData(JSON.stringify(payload)).tables.companies).toEqual([]);
  });

  it('rejects corrupt JSON, unsupported versions, and missing tables without side effects', () => {
    expect(() => validateBackupData('{bad json')).toThrow('current data was NOT changed');
    expect(() => validateBackupData({ ...validBackup(), schemaVersion: 999 })).toThrow('current data was NOT changed');
    const missing = validBackup();
    delete missing.tables.categories;
    expect(() => validateBackupData(missing)).toThrow('current data was NOT changed');
  });

  it('validates serialized attachment shape', () => {
    const payload = validBackup();
    payload.tables.bill_attachments.push({
      id: 'photo-1',
      blob: { encoding: 'base64', mimeType: 'image/webp', data: 'AA==' },
    });
    expect(validateBackupData(payload)).toBe(payload);
    payload.tables.bill_attachments[0].blob.data = 123;
    expect(() => validateBackupData(payload)).toThrow('current data was NOT changed');
  });
});

describe('Excel register export', () => {
  it('sanitizes every formula-prefix string', () => {
    expect(['=x', '+x', '-x', '@x'].map(sanitizeExcelText)).toEqual(["'=x", "'+x", "'-x", "'@x"]);
    const workbook = buildExcelWorkbook(register);
    const sheet = workbook.getWorksheet('GST Purchase Register');
    expect(sheet.getCell('B2').value).toBe("'=HYPERLINK(\"https://bad.example\")");
    expect(sheet.getCell('C2').value).toBe("'+09AAMFS4158F1ZV");
    expect(sheet.getCell('E2').value).toBe("'@INV-1");
  });

  it('generates a readable XLSX Uint8Array with numeric totals', async () => {
    const buffer = await generateExcelBuffer(register);
    expect(buffer).toBeInstanceOf(Uint8Array);
    expect(Array.from(buffer.slice(0, 2))).toEqual([0x50, 0x4b]);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet('GST Purchase Register');
    expect(sheet.getCell('J3').value).toBe(105);
    expect(sheet.getCell('E3').value).toBe('TOTAL =');
  });

  it('refuses to export an empty register', async () => {
    await expect(generateExcelBuffer({ rows: [], totals: {} })).rejects.toThrow('No GST bills found');
  });
});

