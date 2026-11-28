function normalize(value) {
  return String(value ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function editDistance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    let rowMinimum = i;
    for (let j = 1; j <= b.length; j += 1) {
      const value = Math.min(
        previous[j] + 1,
        current[j - 1] + 1,
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      current.push(value);
      rowMinimum = Math.min(rowMinimum, value);
    }
    if (rowMinimum > limit) return limit + 1;
    previous = current;
  }
  return previous[b.length];
}

function typoCandidates(field, query) {
  const words = field.split(' ');
  const queryWords = query.split(' ').length;
  const candidates = [field, ...words];
  for (let size = Math.max(1, queryWords - 1); size <= queryWords + 1; size += 1) {
    for (let index = 0; index + size <= words.length; index += 1) {
      candidates.push(words.slice(index, index + size).join(' '));
    }
  }
  return candidates;
}

function fieldRank(fieldValue, query) {
  const field = normalize(fieldValue);
  if (!field) return null;
  if (field === query) return { tier: 0, distance: 0 };
  if (field.startsWith(query) || field.split(' ').some((word) => word.startsWith(query))) {
    return { tier: 1, distance: 0 };
  }
  if (field.includes(query)) return { tier: 2, distance: 0 };

  const limit = query.length <= 4 ? 1 : 2;
  let best = limit + 1;
  for (const candidate of typoCandidates(field, query)) {
    best = Math.min(best, editDistance(candidate, query, limit));
    if (best === 0) break;
  }
  return best <= limit ? { tier: 3, distance: best } : null;
}

function rankedSearch(records, query, fieldsFor) {
  if (!Array.isArray(records)) throw new TypeError('records must be an array');
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return records.filter((record) => record?.is_deleted !== true);

  return records
    .map((record, index) => {
      if (!record || record.is_deleted === true) return null;
      const ranks = fieldsFor(record)
        .map((field) => fieldRank(field, normalizedQuery))
        .filter(Boolean);
      if (!ranks.length) return null;
      ranks.sort((a, b) => a.tier - b.tier || a.distance - b.distance);
      return { record, index, rank: ranks[0] };
    })
    .filter(Boolean)
    .sort((a, b) => a.rank.tier - b.rank.tier
      || a.rank.distance - b.rank.distance
      || normalize(a.record.name).localeCompare(normalize(b.record.name))
      || a.index - b.index)
    .map(({ record }) => record);
}

export function searchProducts(products, query) {
  return rankedSearch(products, query, (product) => [
    product.name,
    product.product_id ?? product.productId,
    product.sku_barcode ?? product.skuBarcode,
    ...(Array.isArray(product.aliases) ? product.aliases : []),
  ]);
}

export function searchSellers(sellers, query) {
  return rankedSearch(sellers, query, (seller) => [
    seller.name,
    seller.gstin,
    seller.phone,
    seller.address,
    ...(Array.isArray(seller.aliases) ? seller.aliases : []),
  ]);
}

