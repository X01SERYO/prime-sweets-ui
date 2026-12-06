import type { RetailDayModel, RetailDayPage, RetailSetSale } from '@/modules/retail-sales/domain/models/retailDay';

export interface RetailDayPort {
  getToday(): Promise<RetailDayModel>;
  addItem(productId: string, quantity: number, paymentMethodId?: string): Promise<RetailDayModel>;
  setQuantity(productId: string, quantity: number, paymentMethodId?: string): Promise<RetailDayModel>;
  removeItem(productId: string, paymentMethodId?: string): Promise<RetailDayModel>;
  sellSet(input: { paymentMethodId: string; printInvoice: boolean; items: { productId: string; quantity: number }[] }): Promise<RetailSetSale>;
  list(status: 'UNREVIEWED' | 'REVIEWED', page: number, pageSize: number): Promise<RetailDayPage>;
  review(dates: string[]): Promise<void>;
}
