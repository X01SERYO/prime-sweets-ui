import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import { isWholesaleQuantity } from '@/modules/counter-sales/domain/quantity';
import type {
  CounterGroupTotals,
  CounterSaleType,
  MethodTotal,
  RemovedPayment,
  RetailDayItem,
  RetailDayModel,
  RetailDayPage,
  RetailDayStatus,
  RetailDaySummary,
  RetailProductOption
} from '@/modules/counter-sales/domain/models/retailDay';
import { methodAmount } from '@/modules/counter-sales/domain/models/retailDay';

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function money(value: unknown): number {
  if (value === null || value === undefined || value === '') {
    return 0;
  }
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(amount)) {
    throw new RetailInvalidError();
  }
  return amount;
}

function optionalMoney(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const amount = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function item(value: unknown, saleType: CounterSaleType): RetailDayItem {
  if (!value || typeof value !== 'object') {
    throw new RetailInvalidError();
  }
  const row = value as Record<string, unknown>;
  const quantity = typeof row.quantity === 'number' ? row.quantity : Number(row.quantity);
  if (typeof row.productId !== 'string' || !isWholesaleQuantity(quantity)) {
    throw new RetailInvalidError();
  }
  return {
    productId: row.productId,
    productCode: text(row.productCode),
    brandName: text(row.brandName),
    productName: text(row.productName),
    saleType,
    unitPrice: money(row.unitPrice ?? row.retailPrice),
    quantity: Math.round(quantity * 1000) / 1000,
    totalPrice: money(row.totalPrice),
    profit: money(row.profit),
    hasCost: row.hasCost === true,
    paymentMethodId: null
  };
}

function methodTotal(value: unknown): MethodTotal {
  if (!value || typeof value !== 'object') {
    throw new RetailInvalidError();
  }
  const row = value as Record<string, unknown>;
  if (typeof row.paymentMethodId !== 'string' || typeof row.code !== 'string' || typeof row.name !== 'string') {
    throw new RetailInvalidError();
  }
  return {
    paymentMethodId: row.paymentMethodId,
    code: row.code,
    name: row.name,
    total: money(row.total)
  };
}

function groupTotals(value: unknown): CounterGroupTotals {
  const group = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const byMethod = Array.isArray(group.byMethod) ? group.byMethod.map(methodTotal) : [];
  return { byMethod, total: money(group.total), profit: money(group.profit) };
}

export function toRetailDay(value: unknown): RetailDayModel {
  if (!value || typeof value !== 'object') {
    throw new RetailInvalidError();
  }
  const day = value as Record<string, unknown>;
  const status = day.status === 'REVIEWED' ? 'REVIEWED' : day.status === 'UNREVIEWED' ? 'UNREVIEWED' : null;
  const products = day.products && typeof day.products === 'object' ? (day.products as Record<string, unknown>) : null;
  const totals = day.totals && typeof day.totals === 'object' ? (day.totals as Record<string, unknown>) : null;
  if (typeof day.businessDate !== 'string' || status === null || !products || !totals) {
    throw new RetailInvalidError();
  }
  if (!Array.isArray(products.retail) || !Array.isArray(products.wholesale)) {
    throw new RetailInvalidError();
  }
  const retail = groupTotals(totals.retail);
  const wholesale = groupTotals(totals.wholesale);
  const byMethod = Array.isArray(totals.byMethod) ? totals.byMethod.map(methodTotal) : [...retail.byMethod, ...wholesale.byMethod];
  return {
    id: typeof day.id === 'string' ? day.id : null,
    businessDate: day.businessDate,
    editable: day.editable === true,
    status: status as RetailDayStatus,
    reviewedAt: typeof day.reviewedAt === 'string' ? day.reviewedAt : null,
    reviewedByName: typeof day.reviewedByName === 'string' ? day.reviewedByName : null,
    totalAmount: money(totals.total),
    totalProfit: money(totals.profit),
    cashAmount: methodAmount(byMethod, 'CASH'),
    nequiAmount: methodAmount(byMethod, 'NEQUI'),
    groups: { RETAIL: retail, WHOLESALE: wholesale },
    items: [
      ...products.retail.map(row => item(row, 'RETAIL')),
      ...products.wholesale.map(row => item(row, 'WHOLESALE'))
    ]
  };
}

export function toRemovedPayment(value: unknown): RemovedPayment {
  if (!value || typeof value !== 'object') {
    throw new RetailInvalidError();
  }
  const removed = value as Record<string, unknown>;
  if (!Array.isArray(removed.byMethod)) {
    throw new RetailInvalidError();
  }
  return {
    byMethod: removed.byMethod.map(row => {
      if (!row || typeof row !== 'object') {
        throw new RetailInvalidError();
      }
      const method = row as Record<string, unknown>;
      if (typeof method.code !== 'string' || typeof method.name !== 'string') {
        throw new RetailInvalidError();
      }
      return { code: method.code, name: method.name, amount: money(method.amount) };
    }),
    total: money(removed.total)
  };
}

export function toRetailProductOption(value: unknown): RetailProductOption {
  if (!value || typeof value !== 'object') {
    throw new RetailInvalidError();
  }
  const product = value as Record<string, unknown>;
  if (typeof product.id !== 'string') {
    throw new RetailInvalidError();
  }
  const retailPrice = optionalMoney(product.retailPrice);
  const retailCost = optionalMoney(product.retailCost);
  const wholesaleCost = optionalMoney(product.wholesaleCost);
  return {
    id: product.id,
    code: text(product.code) || text(product.alegraId),
    brandName: text(product.brandName),
    name: text(product.name),
    retailPrice,
    hasCost: retailCost !== null && retailCost > 0,
    wholesalePrice: optionalMoney(product.wholesalePrice),
    hasWholesaleCost: wholesaleCost !== null && wholesaleCost > 0
  };
}

export function toRetailDayPage(value: unknown): RetailDayPage {
  if (!value || typeof value !== 'object') {
    throw new RetailInvalidError();
  }
  const page = value as Record<string, unknown>;
  if (!Array.isArray(page.items) || !Number.isInteger(page.total) || !Number.isInteger(page.page) || !Number.isInteger(page.pageSize)) {
    throw new RetailInvalidError();
  }
  return {
    items: page.items.map(summary),
    total: page.total as number,
    page: page.page as number,
    pageSize: page.pageSize as number
  };
}

function summary(value: unknown): RetailDaySummary {
  if (!value || typeof value !== 'object') {
    throw new RetailInvalidError();
  }
  const day = value as Record<string, unknown>;
  const status = retailStatus(day.status);
  if (typeof day.businessDate !== 'string' || status === null) {
    throw new RetailInvalidError();
  }
  const byMethod = Array.isArray(day.byMethod) ? day.byMethod.map(methodTotal) : [];
  return {
    businessDate: day.businessDate.slice(0, 10),
    status,
    totalAmount: money(day.total),
    totalProfit: money(day.profit),
    cashAmount: methodAmount(byMethod, 'CASH'),
    nequiAmount: methodAmount(byMethod, 'NEQUI'),
    byMethod,
    reviewedAt: typeof day.reviewedAt === 'string' ? day.reviewedAt : null,
    reviewedByName: typeof day.reviewedByName === 'string' ? day.reviewedByName : null,
    editable: day.editable === true
  };
}

function retailStatus(value: unknown): RetailDayStatus | null {
  return value === 'REVIEWED' || value === 'UNREVIEWED' ? value : null;
}
