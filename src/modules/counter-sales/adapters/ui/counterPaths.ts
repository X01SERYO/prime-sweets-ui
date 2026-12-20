import type { CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';

export const COUNTER_ROOT_PATH = '/point-of-sale';
export const COUNTER_CLOSE_PATH = `${COUNTER_ROOT_PATH}/close`;

export function counterTodayPath(saleType: CounterSaleType): string {
  return `${COUNTER_ROOT_PATH}/${saleType === 'WHOLESALE' ? 'wholesale' : 'retail'}`;
}

export function counterSalePath(saleType: CounterSaleType): string {
  return `${counterTodayPath(saleType)}/sale`;
}

export function counterGroupOfPath(pathname: string): CounterSaleType | null {
  if (pathname.startsWith(counterTodayPath('WHOLESALE'))) return 'WHOLESALE';
  if (pathname.startsWith(counterTodayPath('RETAIL'))) return 'RETAIL';
  return null;
}
