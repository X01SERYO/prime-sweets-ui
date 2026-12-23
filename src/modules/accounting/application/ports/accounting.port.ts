import type { CounterAccounting, RouteAccounting } from '@/modules/accounting/domain/models/accounting';

export interface AccountingPort {
  route(from: string, to: string): Promise<RouteAccounting>;
  counter(from: string, to: string): Promise<CounterAccounting>;
}
