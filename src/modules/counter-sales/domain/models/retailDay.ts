import type { InvoiceDocumentModel } from '@/modules/fulfillment-output/domain/models/invoiceSummary';

export type RetailDayStatus = 'UNREVIEWED' | 'REVIEWED';

export type CounterSaleType = 'RETAIL' | 'WHOLESALE';

export interface MethodTotal {
  paymentMethodId: string;
  code: string;
  name: string;
  total: number;
}

export interface CounterGroupTotals {
  byMethod: MethodTotal[];
  total: number;
  profit: number;
}

export interface RemovedPayment {
  byMethod: { code: string; name: string; amount: number }[];
  total: number;
}

export interface CounterChange {
  day: RetailDayModel;
  removed: RemovedPayment;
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

export interface CounterSaleResult {
  day: RetailDayModel;
  invoice: InvoiceDocumentModel | null;
  payments: { name: string; amount: number }[];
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
  byMethod: MethodTotal[];
  reviewedAt: string | null;
  reviewedByName: string | null;
  editable: boolean;
}

export interface RetailDayPage {
  items: RetailDaySummary[];
  total: number;
  page: number;
  pageSize: number;
}

export function methodAmount(methods: MethodTotal[], code: string): number {
  return methods.find(method => method.code === code)?.total ?? 0;
}
