import ExcelJS from 'exceljs';

const HEADERS = ['Sr.', 'Seller Name', 'GST Number', 'Date', 'Invoice No', 'CGST', 'SGST', 'Taxable', 'Disc.', 'Amount', 'Per %'];
const HEADER_FILL = 'FF164E63';
const BAND_FILL = 'FFD9F3F8';
const BORDER = { style: 'thin', color: { argb: 'FF64748B' } };
const MONEY_FORMAT = '#,##0.00';

function assertRows(register) {
  if (!register || !Array.isArray(register.rows) || register.rows.length === 0) {
    throw new Error('No GST bills found for selected period');
  }
}

export function sanitizeExcelText(value) {
  if (typeof value !== 'string') return value;
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

function rowValues(row) {
  return [
    row.sr,
    row.sellerName,
    row.gstNumber,
    row.date,
    row.invoiceNo,
    row.cgst,
    row.sgst,
    row.taxable,
    row.discount,
    row.amount,
    row.perPercent,
  ].map(sanitizeExcelText);
}

export function buildExcelWorkbook(register, { sheetName = 'GST Purchase Register' } = {}) {
  assertRows(register);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Shop Purchase Tracker';
  workbook.created = new Date();
  const sheet = workbook.addWorksheet(sheetName, {
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = [
    { width: 7 }, { width: 34 }, { width: 22 }, { width: 13 }, { width: 18 },
    { width: 13 }, { width: 13 }, { width: 15 }, { width: 13 }, { width: 15 }, { width: 10 },
  ];

  const header = sheet.addRow(HEADERS);
  header.height = 24;
  header.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } };
    cell.font = { color: { argb: 'FFFFFFFF' }, bold: true };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
  });

  register.rows.forEach((source) => {
    const row = sheet.addRow(rowValues(source));
    row.height = source.sellerName?.includes('\n') ? 32 : 22;
    row.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
      cell.border = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
      cell.alignment = {
        vertical: 'middle',
        horizontal: columnNumber >= 6 ? 'right' : (columnNumber === 1 ? 'center' : 'left'),
        wrapText: columnNumber === 2 || columnNumber === 5,
      };
      if (source.billGroupIndex % 2 === 0) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BAND_FILL } };
      }
      if (columnNumber >= 6 && columnNumber <= 10 && cell.value !== '') cell.numFmt = MONEY_FORMAT;
      if (columnNumber === 11 && cell.value !== '') cell.numFmt = '0.##';
    });
  });

  const totals = register.totals ?? {};
  const totalRow = sheet.addRow([
    '', '', '', '', 'TOTAL =', totals.totalCgst ?? 0, totals.totalSgst ?? 0,
    totals.totalTaxable ?? 0, totals.totalDiscount ?? 0, totals.totalAmount ?? 0, '',
  ]);
  totalRow.eachCell({ includeEmpty: true }, (cell, columnNumber) => {
    cell.font = { bold: true };
    cell.border = { top: BORDER, left: BORDER, bottom: BORDER, right: BORDER };
    cell.alignment = { horizontal: columnNumber >= 5 ? 'right' : 'left', vertical: 'middle' };
    if (columnNumber >= 6 && columnNumber <= 10) cell.numFmt = MONEY_FORMAT;
  });
  sheet.autoFilter = { from: 'A1', to: 'K1' };

  return workbook;
}

export async function generateExcelBuffer(register, options) {
  const workbook = buildExcelWorkbook(register, options);
  const buffer = await workbook.xlsx.writeBuffer();
  return buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
}

export async function generateExcelBlob(register, options) {
  const buffer = await generateExcelBuffer(register, options);
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function triggerDownload(blob, filename) {
  if (!globalThis.document || !globalThis.URL?.createObjectURL) {
    throw new Error('Browser download is unavailable in this environment');
  }
  const url = globalThis.URL.createObjectURL(blob);
  const anchor = globalThis.document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  globalThis.URL.revokeObjectURL(url);
}

export async function downloadExcelRegister(register, filename = 'gst-purchase-register.xlsx', options) {
  const blob = await generateExcelBlob(register, options);
  triggerDownload(blob, filename);
  return blob;
}

export const exportRegisterToExcel = generateExcelBuffer;

