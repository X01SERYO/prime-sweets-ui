import type { RetailDayPort } from '@/modules/retail-sales/application/ports/retailDay.port';
import { RetailInvalidError } from '@/modules/retail-sales/domain/errors/retailInvalid.error';
import type { CounterSaleType, RetailSetSale } from '@/modules/retail-sales/domain/models/retailDay';
import { isCounterQuantity } from '@/modules/retail-sales/domain/quantity';

export class SellRetailSetUseCase {
  private readonly retailDays: RetailDayPort;

  constructor(retailDays: RetailDayPort) {
    this.retailDays = retailDays;
  }

  execute(input: { paymentMethodId: string; printInvoice: boolean; saleType?: CounterSaleType; items: { productId: string; quantity: number }[] }): Promise<RetailSetSale> {
    if (!input.paymentMethodId.trim() || input.items.length === 0 || input.items.some(item => !isCounterQuantity(item.quantity, input.saleType))) {
      return Promise.reject(new RetailInvalidError());
    }
    return this.retailDays.sellSet(input);
  }
}
