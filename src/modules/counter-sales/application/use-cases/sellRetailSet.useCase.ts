import type { RetailDayPort } from '@/modules/counter-sales/application/ports/retailDay.port';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import type { CounterSaleResult, CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';
import { isCounterQuantity } from '@/modules/counter-sales/domain/quantity';

export class SellRetailSetUseCase {
  private readonly retailDays: RetailDayPort;

  constructor(retailDays: RetailDayPort) {
    this.retailDays = retailDays;
  }

  execute(input: {
    priceList: CounterSaleType;
    printInvoice: boolean;
    items: { productId: string; quantity: number }[];
    payments: { paymentMethodId: string; amount: number }[];
    businessDate?: string;
  }): Promise<CounterSaleResult> {
    if (
      input.items.length === 0 ||
      input.payments.length === 0 ||
      input.payments.some(payment => !payment.paymentMethodId.trim() || !(payment.amount > 0)) ||
      input.items.some(item => !isCounterQuantity(item.quantity, input.priceList))
    ) {
      return Promise.reject(new RetailInvalidError());
    }
    return this.retailDays.record(input);
  }
}
