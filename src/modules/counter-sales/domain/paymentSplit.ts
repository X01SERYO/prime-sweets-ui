export type SplitRow = { paymentMethodId: string; amountCents: number };

export function toCents(amount: number): number {
  return Math.round(amount * 100);
}

export function fromCents(cents: number): number {
  return cents / 100;
}

export function single(total: number, paymentMethodId: string): SplitRow[] {
  return [{ paymentMethodId, amountCents: toCents(total) }];
}

export function paid(rows: SplitRow[]): number {
  return rows.reduce((sum, row) => sum + row.amountCents, 0);
}

export function missing(total: number, rows: SplitRow[]): number {
  return toCents(total) - paid(rows);
}

export function canCharge(total: number, rows: SplitRow[]): boolean {
  if (rows.length === 0) {
    return false;
  }
  const ids = new Set(rows.map(row => row.paymentMethodId));
  if (ids.size !== rows.length) {
    return false;
  }
  if (rows.some(row => !row.paymentMethodId.trim() || row.amountCents <= 0)) {
    return false;
  }
  return missing(total, rows) === 0;
}

export function fillMissing(total: number, rows: SplitRow[], index: number): SplitRow[] {
  const others = rows.reduce((sum, row, current) => (current === index ? sum : sum + row.amountCents), 0);
  const next = Math.max(0, toCents(total) - others);
  return rows.map((row, current) => (current === index ? { ...row, amountCents: next } : row));
}

export function toPayload(rows: SplitRow[]): { paymentMethodId: string; amount: number }[] {
  return rows.map(row => ({ paymentMethodId: row.paymentMethodId, amount: fromCents(row.amountCents) }));
}
