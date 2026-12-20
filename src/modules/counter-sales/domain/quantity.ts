import type { CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';

export function isRetailQuantity(quantity: number): boolean {
  return Number.isInteger(quantity) && quantity >= 1;
}

export function isWholesaleQuantity(quantity: number): boolean {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return false;
  }
  const thousandths = Math.round(quantity * 1000);
  return Math.abs(quantity * 1000 - thousandths) < 1e-6;
}

export function isCounterQuantity(quantity: number, saleType: CounterSaleType = 'RETAIL'): boolean {
  return saleType === 'WHOLESALE' ? isWholesaleQuantity(quantity) : isRetailQuantity(quantity);
}

export function parseRetailQuantity(value: string): number | null {
  return parseCounterQuantity(value, 'RETAIL');
}

export function sanitizeCounterQuantityInput(value: string, saleType: CounterSaleType = 'RETAIL'): string {
  if (saleType !== 'WHOLESALE') {
    return value.replace(/\D/g, '');
  }
  const compact = value.replace(/\s/g, '').replace(/[^\d.,]/g, '');
  const separatorAt = compact.search(/[.,]/);
  if (separatorAt < 0) {
    return compact;
  }
  const separator = compact[separatorAt];
  const whole = compact.slice(0, separatorAt).replace(/\D/g, '');
  const fraction = (compact.slice(separatorAt + 1).match(/^\d*/)?.[0] ?? '').slice(0, 3);
  return `${whole}${separator}${fraction}`;
}

export function parseCounterQuantity(value: string, saleType: CounterSaleType = 'RETAIL'): number | null {
  const trimmed = value.trim();
  if (saleType !== 'WHOLESALE') {
    if (!/^\d+$/.test(trimmed)) {
      return null;
    }
    const quantity = Number(trimmed);
    return isRetailQuantity(quantity) ? quantity : null;
  }
  const compact = trimmed.replace(/\s/g, '');
  if (!/^(\d+([.,]\d{0,3})?|[.,]\d{1,3})$/.test(compact)) {
    return null;
  }
  const normalized = compact.replace(',', '.');
  const parsed = Number(normalized.endsWith('.') ? normalized.slice(0, -1) : normalized);
  if (!isWholesaleQuantity(parsed)) {
    return null;
  }
  return Math.round(parsed * 1000) / 1000;
}
