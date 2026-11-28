export function generateNextProductId(existingProducts = []) {
  const highest = existingProducts.reduce((max, product) => {
    const code = typeof product === 'string' ? product : product?.product_id ?? product?.productId;
    const match = /^PRD-(\d+)$/i.exec(code ?? '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `PRD-${String(highest + 1).padStart(4, '0')}`;
}

export function generateUuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (!globalThis.crypto?.getRandomValues) throw new Error('Secure UUID generation is unavailable');
  globalThis.crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
