import type {
  CounterChange,
  CounterSaleResult,
  CounterSaleType,
  RetailDayModel,
  RetailDayPage
} from '@/modules/counter-sales/domain/models/retailDay';

export interface RetailDayPort {
  getToday(): Promise<RetailDayModel>;
  getDay(date: string): Promise<RetailDayModel>;
  addItem(productId: string, quantity: number, saleType?: CounterSaleType, businessDate?: string): Promise<RetailDayModel>;
  setQuantity(productId: string, quantity: number, saleType?: CounterSaleType, businessDate?: string): Promise<CounterChange>;
  removeItem(productId: string, saleType?: CounterSaleType, businessDate?: string): Promise<CounterChange>;
  record(input: {
    priceList: CounterSaleType;
    printInvoice: boolean;
    items: { productId: string; quantity: number }[];
    payments: { paymentMethodId: string; amount: number }[];
    businessDate?: string;
  }): Promise<CounterSaleResult>;
  list(status: 'UNREVIEWED' | 'REVIEWED', page: number, pageSize: number): Promise<RetailDayPage>;
  review(dates: string[]): Promise<void>;
}
