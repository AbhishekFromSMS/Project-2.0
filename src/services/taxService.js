const toPaise = (value) => Math.round((Number(value) || 0) * 100);
const toRupees = (paise) => Number((paise / 100).toFixed(2));

const nonNegative = (value, field) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) throw new RangeError(`${field} must be a non-negative number`);
  return number;
};

const itemMode = (item) => item.mode ?? item.inputMode ?? item.pricingMode ?? 'NET_RATE';

function resolveItem(item, taxableBill) {
  const qty = nonNegative(item.qty ?? 0, 'qty');
  const taxRate = nonNegative(item.taxRate ?? 0, 'taxRate');
  const mode = itemMode(item);
  let taxablePaise;
  let enteredPaise = null;

  if (mode === 'FINAL_AMOUNT') {
    enteredPaise = toPaise(item.finalAmount ?? item.enteredAmount ?? item.lineAmount ?? 0);
    taxablePaise = taxableBill && item.gstIncluded
      ? Math.round((enteredPaise * 100) / (100 + taxRate))
      : enteredPaise;
  } else if (mode === 'NET_RATE') {
    taxablePaise = Math.round(toPaise(nonNegative(item.netRate ?? 0, 'netRate')) * qty);
  } else {
    throw new RangeError(`Unsupported item mode: ${mode}`);
  }

  return { item, qty, taxRate, mode, enteredPaise, taxablePaise };
}

function allocateDiscount(lines, discountPaise) {
  const subtotal = lines.reduce((sum, line) => sum + line.taxablePaise, 0);
  const applied = Math.min(Math.max(discountPaise, 0), subtotal);
  if (!subtotal || !applied) return lines.map(() => 0);

  const shares = lines.map((line, index) => {
    const exactNumerator = applied * line.taxablePaise;
    const floor = Math.floor(exactNumerator / subtotal);
    return { index, floor, remainder: exactNumerator % subtotal };
  });
  let remaining = applied - shares.reduce((sum, share) => sum + share.floor, 0);
  shares.sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0; i < remaining; i += 1) shares[i].floor += 1;
  shares.sort((a, b) => a.index - b.index);
  return shares.map((share) => share.floor);
}

export function calculateBillTotals({ items = [], discount = 0, billType = 'GST' } = {}) {
  if (!Array.isArray(items)) throw new TypeError('items must be an array');
  const taxableBill = billType === 'GST';
  const resolved = items.map((item) => resolveItem(item, taxableBill));
  const requestedDiscountPaise = toPaise(nonNegative(discount, 'discount'));
  const discounts = allocateDiscount(resolved, requestedDiscountPaise);
  const breakdown = new Map();

  const calculatedItems = resolved.map((line, index) => {
    const taxablePaise = line.taxablePaise - discounts[index];
    const preservesInclusiveFinal = line.mode === 'FINAL_AMOUNT' && line.item.gstIncluded && discounts[index] === 0;
    const taxPaise = taxableBill
      ? (preservesInclusiveFinal
        ? line.enteredPaise - line.taxablePaise
        : Math.round((taxablePaise * line.taxRate) / 100))
      : 0;
    const cgstPaise = Math.floor(taxPaise / 2);
    const sgstPaise = taxPaise - cgstPaise;
    const netRate = line.qty ? toRupees(line.taxablePaise / line.qty) : 0;
    const current = breakdown.get(line.taxRate) ?? { taxablePaise: 0, cgstPaise: 0, sgstPaise: 0 };
    current.taxablePaise += taxablePaise;
    current.cgstPaise += cgstPaise;
    current.sgstPaise += sgstPaise;
    breakdown.set(line.taxRate, current);

    return {
      ...line.item,
      mode: line.mode,
      taxRate: line.taxRate,
      netRate,
      enteredAmount: line.enteredPaise === null ? undefined : toRupees(line.enteredPaise),
      taxableAmount: toRupees(taxablePaise),
      cgst: toRupees(cgstPaise),
      sgst: toRupees(sgstPaise),
      taxAmount: toRupees(taxPaise),
      lineTotal: toRupees(taxablePaise + taxPaise),
    };
  });

  const totalTaxablePaise = calculatedItems.reduce((sum, item) => sum + toPaise(item.taxableAmount), 0);
  const totalTaxPaise = calculatedItems.reduce((sum, item) => sum + toPaise(item.taxAmount), 0);
  const originalTaxablePaise = resolved.reduce((sum, line) => sum + line.taxablePaise, 0);
  const appliedDiscountPaise = originalTaxablePaise - totalTaxablePaise;
  const taxBreakdown = [...breakdown.entries()]
    .sort(([a], [b]) => a - b)
    .map(([taxRate, values]) => ({
      taxRate,
      perPercent: taxRate / 2,
      taxableAmount: toRupees(values.taxablePaise),
      cgst: toRupees(values.cgstPaise),
      sgst: toRupees(values.sgstPaise),
    }));

  return {
    totalTaxable: toRupees(totalTaxablePaise),
    totalTax: toRupees(totalTaxPaise),
    discount: toRupees(appliedDiscountPaise),
    totalAmount: toRupees(totalTaxablePaise + totalTaxPaise),
    taxBreakdown,
    calculatedItems,
  };
}
