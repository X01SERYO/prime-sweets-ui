export type PaymentMethodModel = {
  id: string;
  code: string;
  name: string;
};

export interface PaymentMethodPort {
  list(): Promise<PaymentMethodModel[]>;
}