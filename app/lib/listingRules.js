// Returns an error message, or null when price and stock are acceptable
export function priceStockError(price, stock) {
  const p = Number(price || 0);
  const s = Number(stock || 0);
  if (!Number.isFinite(p) || p < 0 || p > 100000) return 'Price must be between 0 and 100000.';
  if (!Number.isInteger(s) || s < 0 || s > 10000) return 'Stock must be a whole number from 0 to 10000.';
  return null;
}
