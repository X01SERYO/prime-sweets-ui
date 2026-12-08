import type { InvoiceDocumentModel } from '@/modules/fulfillment-output/domain/models/invoiceSummary';

export type RetailDayStatus = 'UNREVIEWED' | 'REVIEWED';

export type CounterSaleType = 'RETAIL' | 'WHOLESALE';

export interface CounterGroupTotals {
  byMethod: Record<string, number>;
  total: number;
  profit: number;
}

export interface RetailDayItem {
  productId: string;
  productCode: string;
  brandName: string;
  productName: string;
  saleType: CounterSaleType;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  profit: number;
  hasCost: boolean;
  paymentMethodId: string | null;
}

export interface RetailSetSale {
  day: RetailDayModel;
  ticket: {
    paymentMethodName: string;
    printInvoice: boolean;
    totalAmount: number;
    items: { productName: string; quantity: number; retailPrice: number; totalPrice: number }[];
  };
  invoice: InvoiceDocumentModel | null;
}

export interface RetailDayModel {
  id: string | null;
  businessDate: string;
  editable: boolean;
  status: RetailDayStatus;
  reviewedAt: string | null;
  reviewedByName: string | null;
  totalAmount: number;
  totalProfit: number;
  cashAmount: number;
  nequiAmount: number;
  groups: Record<CounterSaleType, CounterGroupTotals>;
  items: RetailDayItem[];
}

export interface RetailProductOption {
  id: string;
  code: string;
  brandName: string;
  name: string;
  retailPrice: number | null;
  hasCost: boolean;
  wholesalePrice: number | null;
  hasWholesaleCost: boolean;
}

export function counterPrice(option: RetailProductOption, saleType: CounterSaleType): number | null {
  const price = saleType === 'WHOLESALE' ? option.wholesalePrice : option.retailPrice;
  return price !== null && price > 0 ? price : null;
}

export interface RetailDaySummary {
  businessDate: string;
  status: RetailDayStatus;
  totalAmount: number;
  totalProfit: number;
  cashAmount: number;
  nequiAmount: number;
  reviewedAt: string | null;
  reviewedByName: string | null;
}

export interface RetailDayPage {
  items: RetailDaySummary[];
  total: number;
  page: number;
  pageSize: number;
}
