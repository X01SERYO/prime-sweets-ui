import type { RetailDayPort } from '@/modules/retail-sales/application/ports/retailDay.port';
import { RetailInvalidError } from '@/modules/retail-sales/domain/errors/retailInvalid.error';
import type { CounterChange, CounterSaleType } from '@/modules/retail-sales/domain/models/retailDay';

export class RemoveRetailItemUseCase {
  private readonly retailDays: RetailDayPort;

  constructor(retailDays: RetailDayPort) {
    this.retailDays = retailDays;
  }

  execute(productId: string, saleType?: CounterSaleType): Promise<CounterChange> {
    if (!productId.trim()) {
      return Promise.reject(new RetailInvalidError());
    }
    return this.retailDays.removeItem(productId, saleType);
  }
}
