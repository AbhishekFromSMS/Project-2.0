const requirePositive = (value, field) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new RangeError(`${field} must be greater than zero`);
  return number;
};

const money = (value) => Number(value.toFixed(2));

export function calculateQuantityBreakdown({ qty, conversionRatio, netRate }) {
  const quantity = requirePositive(qty, 'qty');
  const ratio = requirePositive(conversionRatio, 'conversionRatio');
  const rate = requirePositive(netRate, 'netRate');
  return {
    totalBaseQty: quantity * ratio,
    costPerBaseUnit: money(rate / ratio),
  };
}

export function calculatePackChainBreakdown({ qty = 1, netRate, chain, packChain, levels } = {}) {
  const purchaseQty = requirePositive(qty, 'qty');
  const rate = requirePositive(netRate, 'netRate');
  const orderedChain = chain ?? packChain ?? levels;
  if (!Array.isArray(orderedChain) || orderedChain.length === 0) throw new RangeError('chain must contain at least one unit level');

  let unitsPerPurchaseUnit = 1;
  return orderedChain.map((level, index) => {
    const unit = level.unit ?? level.symbol;
    if (!unit) throw new TypeError(`chain[${index}].unit is required`);
    if (index > 0) unitsPerPurchaseUnit *= requirePositive(
      level.conversionRatio ?? level.countPerParent ?? level.unitsPerParent,
      `chain[${index}].conversionRatio`,
    );
    return {
      unit,
      quantity: purchaseQty * unitsPerPurchaseUnit,
      unitsPerPurchaseUnit,
      costPerUnit: money(rate / unitsPerPurchaseUnit),
    };
  });
}
