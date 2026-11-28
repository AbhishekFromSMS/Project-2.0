const toPaise = (value) => Math.round((Number(value) || 0) * 100);
const toRupees = (paise) => Number((paise / 100).toFixed(2));

function formatRegisterDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''));
  if (!match) return '';
  return `${match[3]}-${match[2]}-${match[1].slice(-2)}`;
}

function isInSelectedPeriod(billDate, month, startDate, endDate) {
  const date = String(billDate ?? '').slice(0, 10);
  if (month) return date.startsWith(`${month}-`);
  if (startDate && date < String(startDate).slice(0, 10)) return false;
  if (endDate && date > String(endDate).slice(0, 10)) return false;
  return true;
}

function sellerLabel(snapshot = {}) {
  return [snapshot.name, snapshot.address]
    .map((part) => String(part ?? '').trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Builds the CA-facing GST purchase register without mutating source bills.
 * Monetary output values are INR numbers, but every aggregation is performed
 * in integer paise.
 */
export function buildGstPurchaseRegister({ bills = [], month, startDate, endDate } = {}) {
  if (!Array.isArray(bills)) throw new TypeError('bills must be an array');
  if (month && !/^\d{4}-\d{2}$/.test(month)) throw new RangeError('month must use YYYY-MM format');
  if (startDate && endDate && String(startDate).slice(0, 10) > String(endDate).slice(0, 10)) {
    throw new RangeError('startDate must be on or before endDate');
  }

  const selected = bills
    .filter((bill) => bill?.bill_type === 'GST' && bill.is_deleted !== true)
    .filter((bill) => isInSelectedPeriod(bill.bill_date, month, startDate, endDate))
    .map((bill, sourceIndex) => ({ bill, sourceIndex }))
    .sort((a, b) => String(a.bill.bill_date ?? '').localeCompare(String(b.bill.bill_date ?? ''))
      || a.sourceIndex - b.sourceIndex);

  const totalsPaise = {
    totalCgst: 0,
    totalSgst: 0,
    totalTaxable: 0,
    totalDiscount: 0,
    totalAmount: 0,
  };
  const rows = [];

  selected.forEach(({ bill }, billGroupIndex) => {
    const breakdown = Array.isArray(bill.tax_breakdown) && bill.tax_breakdown.length
      ? bill.tax_breakdown
      : [{
        taxRate: 0,
        perPercent: 0,
        taxableAmount: bill.total_taxable ?? 0,
        cgst: 0,
        sgst: 0,
      }];

    const sortedBreakdown = breakdown
      .map((slab, slabIndex) => ({ slab, slabIndex }))
      .sort((a, b) => Number(a.slab.perPercent ?? (Number(a.slab.taxRate ?? 0) / 2))
        - Number(b.slab.perPercent ?? (Number(b.slab.taxRate ?? 0) / 2))
        || a.slabIndex - b.slabIndex);

    sortedBreakdown.forEach(({ slab }, slabIndex) => {
      const first = slabIndex === 0;
      const cgstPaise = toPaise(slab.cgst ?? slab.cgstAmount);
      const sgstPaise = toPaise(slab.sgst ?? slab.sgstAmount);
      const taxablePaise = toPaise(slab.taxableAmount ?? slab.taxable_amount);
      const discountPaise = first ? toPaise(bill.discount) : 0;
      const amountPaise = first ? toPaise(bill.total_amount ?? bill.totalAmount) : 0;

      totalsPaise.totalCgst += cgstPaise;
      totalsPaise.totalSgst += sgstPaise;
      totalsPaise.totalTaxable += taxablePaise;
      totalsPaise.totalDiscount += discountPaise;
      totalsPaise.totalAmount += amountPaise;

      rows.push({
        sr: first ? billGroupIndex + 1 : '',
        sellerName: first ? sellerLabel(bill.seller_snapshot) : '',
        gstNumber: first ? String(bill.seller_snapshot?.gstin ?? '') : '',
        date: first ? formatRegisterDate(bill.bill_date) : '',
        invoiceNo: first ? String(bill.bill_number ?? '') : '',
        cgst: toRupees(cgstPaise),
        sgst: toRupees(sgstPaise),
        taxable: toRupees(taxablePaise),
        discount: first ? toRupees(discountPaise) : '',
        amount: first ? toRupees(amountPaise) : '',
        perPercent: Number(slab.perPercent ?? (Number(slab.taxRate ?? 0) / 2)),
        billGroupIndex,
        billId: bill.id,
        runningTotals: Object.fromEntries(
          Object.entries(totalsPaise).map(([key, value]) => [key, toRupees(value)]),
        ),
      });
    });
  });

  const totals = Object.fromEntries(
    Object.entries(totalsPaise).map(([key, value]) => [key, toRupees(value)]),
  );

  return { rows, totals };
}

export default buildGstPurchaseRegister;
