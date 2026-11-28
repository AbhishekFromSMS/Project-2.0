import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const HEADERS = ['Sr.', 'Seller Name', 'GST Number', 'Date', 'Invoice No', 'CGST', 'SGST', 'Taxable', 'Disc.', 'Amount', 'Per %'];

function assertRows(register) {
  if (!register || !Array.isArray(register.rows) || register.rows.length === 0) {
    throw new Error('No GST bills found for selected period');
  }
}

const money = (value) => value === '' ? '' : Number(value ?? 0).toFixed(2);

export function buildPdfDocument(register, { title = 'GST Purchase Register' } = {}) {
  assertRows(register);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(title, 14, 11);

  const body = register.rows.map((row) => [
    row.sr,
    row.sellerName,
    row.gstNumber,
    row.date,
    row.invoiceNo,
    money(row.cgst),
    money(row.sgst),
    money(row.taxable),
    money(row.discount),
    money(row.amount),
    row.perPercent,
  ]);
  const totals = register.totals ?? {};

  autoTable(doc, {
    startY: 15,
    margin: { left: 8, right: 8 },
    tableWidth: 281,
    head: [HEADERS],
    body,
    foot: [[
      '', '', '', '', 'TOTAL =', money(totals.totalCgst), money(totals.totalSgst),
      money(totals.totalTaxable), money(totals.totalDiscount), money(totals.totalAmount), '',
    ]],
    showFoot: 'lastPage',
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 7, cellPadding: 1.5, lineColor: [100, 116, 139], lineWidth: 0.2, valign: 'middle' },
    headStyles: { fillColor: [22, 78, 99], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center' },
    footStyles: { fillColor: [255, 255, 255], textColor: [15, 23, 42], fontStyle: 'bold', halign: 'right' },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 42 },
      2: { cellWidth: 27 },
      3: { cellWidth: 18 },
      4: { cellWidth: 25 },
      5: { cellWidth: 18, halign: 'right' },
      6: { cellWidth: 18, halign: 'right' },
      7: { cellWidth: 21, halign: 'right' },
      8: { cellWidth: 17, halign: 'right' },
      9: { cellWidth: 20, halign: 'right' },
      10: { cellWidth: 13, halign: 'right' },
    },
    didParseCell(data) {
      if (data.section === 'body') {
        const groupIndex = register.rows[data.row.index]?.billGroupIndex ?? 0;
        data.cell.styles.fillColor = groupIndex % 2 === 0 ? [217, 243, 248] : [255, 255, 255];
      }
    },
  });

  return doc;
}

export function generatePdfArrayBuffer(register, options) {
  return buildPdfDocument(register, options).output('arraybuffer');
}

export function generatePdfBlob(register, options) {
  return buildPdfDocument(register, options).output('blob');
}

export function downloadPdfRegister(register, filename = 'gst-purchase-register.pdf', options) {
  const doc = buildPdfDocument(register, options);
  doc.save(filename);
  return doc;
}

export const exportRegisterToPdf = generatePdfBlob;

