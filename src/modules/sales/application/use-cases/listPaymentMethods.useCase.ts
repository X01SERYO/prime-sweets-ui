import type { PaymentMethodModel, PaymentMethodPort } from '@/modules/sales/application/ports/paymentMethod.port';

export class ListPaymentMethodsUseCase {
  private readonly methods: PaymentMethodPort;

  constructor(methods: PaymentMethodPort) {
    this.methods = methods;
  }

  execute(): Promise<PaymentMethodModel[]> {
    return this.methods.list();
  }
}