export function centsToDollars(cents: number): number {
  return cents / 100;
}

export function dollarsToCents(dollars: number): number {
  return Math.round(dollars * 100);
}

export function formatPrice(price: number, decimals: number = 1): string {
  return `${(price * 100).toFixed(decimals)}¢`;
}

export function formatDollar(amount: number, decimals: number = 2): string {
  return `$${amount.toFixed(decimals)}`;
}

export function formatPnL(pnl: number): string {
  const sign = pnl >= 0 ? '+' : '';
  return `${sign}$${pnl.toFixed(2)}`;
}

export function formatPercent(value: number, decimals: number = 1): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${(value * 100).toFixed(decimals)}%`;
}

export function clampPrice(price: number, min: number = 0.01, max: number = 0.99): number {
  return Math.max(min, Math.min(max, price));
}

export function roundToTick(price: number, tickSize: number = 0.01): number {
  return Math.round(price / tickSize) * tickSize;
}

export function calculateSharesFromDollars(dollars: number, price: number): number {
  return dollars / price;
}

export function calculateDollarsFromShares(shares: number, price: number): number {
  return shares * price;
}

export function calculatePnl(entryPrice: number, exitPrice: number, shares: number): number {
  return (exitPrice - entryPrice) * shares;
}

export function calculatePnlPercent(entryPrice: number, exitPrice: number): number {
  return (exitPrice - entryPrice) / entryPrice;
}

export function isPriceInRange(price: number, min: number = 0.05, max: number = 0.95): boolean {
  return price >= min && price <= max;
}
