import type { RetailDayPort } from '@/modules/counter-sales/application/ports/retailDay.port';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import type { CounterChange, CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';
import { isCounterQuantity } from '@/modules/counter-sales/domain/quantity';

export class SetRetailItemQuantityUseCase {
  private readonly retailDays: RetailDayPort;

  constructor(retailDays: RetailDayPort) {
    this.retailDays = retailDays;
  }

  execute(productId: string, quantity: number, saleType?: CounterSaleType, businessDate?: string): Promise<CounterChange> {
    if (!productId.trim() || !isCounterQuantity(quantity, saleType)) {
      return Promise.reject(new RetailInvalidError());
    }
    return this.retailDays.setQuantity(productId, quantity, saleType, businessDate);
  }
}
