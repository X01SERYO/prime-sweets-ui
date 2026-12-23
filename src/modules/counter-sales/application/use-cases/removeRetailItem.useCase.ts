import type { RetailDayPort } from '@/modules/counter-sales/application/ports/retailDay.port';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import type { CounterChange, CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';

export class RemoveRetailItemUseCase {
  private readonly retailDays: RetailDayPort;

  constructor(retailDays: RetailDayPort) {
    this.retailDays = retailDays;
  }

  execute(productId: string, saleType?: CounterSaleType, businessDate?: string): Promise<CounterChange> {
    if (!productId.trim()) {
      return Promise.reject(new RetailInvalidError());
    }
    return this.retailDays.removeItem(productId, saleType, businessDate);
  }
}
