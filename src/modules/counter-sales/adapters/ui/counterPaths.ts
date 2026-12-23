import type { CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';

export const COUNTER_ROOT_PATH = '/point-of-sale';
export const COUNTER_CLOSE_PATH = `${COUNTER_ROOT_PATH}/close`;
export const COUNTER_EXPENSES_PATH = `${COUNTER_ROOT_PATH}/expenses`;
export const COUNTER_ACCOUNTING_PATH = `${COUNTER_ROOT_PATH}/accounting`;
export const ROUTE_ACCOUNTING_PATH = '/route/accounting';

export function counterTodayPath(saleType: CounterSaleType, date?: string | null): string {
  const path = `${COUNTER_ROOT_PATH}/${saleType === 'WHOLESALE' ? 'wholesale' : 'retail'}`;
  return date ? `${path}?date=${date}` : path;
}

export function counterSalePath(saleType: CounterSaleType, date?: string | null): string {
  const path = `${COUNTER_ROOT_PATH}/${saleType === 'WHOLESALE' ? 'wholesale' : 'retail'}/sale`;
  return date ? `${path}?date=${date}` : path;
}

export function counterDateOfSearch(search: string): string | null {
  const date = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get('date');
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
}

export function counterGroupOfPath(pathname: string): CounterSaleType | null {
  if (pathname.startsWith(counterTodayPath('WHOLESALE'))) return 'WHOLESALE';
  if (pathname.startsWith(counterTodayPath('RETAIL'))) return 'RETAIL';
  return null;
}
