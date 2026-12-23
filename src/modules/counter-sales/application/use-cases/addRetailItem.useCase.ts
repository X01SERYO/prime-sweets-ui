import type { RetailDayPort } from '@/modules/counter-sales/application/ports/retailDay.port';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import type { CounterSaleType, RetailDayModel } from '@/modules/counter-sales/domain/models/retailDay';
import { isCounterQuantity } from '@/modules/counter-sales/domain/quantity';

export class AddRetailItemUseCase {
  private readonly retailDays: RetailDayPort;

  constructor(retailDays: RetailDayPort) {
    this.retailDays = retailDays;
  }

  execute(productId: string, quantity: number, saleType?: CounterSaleType, businessDate?: string): Promise<RetailDayModel> {
    if (!productId.trim() || !isCounterQuantity(quantity, saleType)) {
      return Promise.reject(new RetailInvalidError());
    }
    return this.retailDays.addItem(productId, quantity, saleType, businessDate);
  }
}
