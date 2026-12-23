import { AccountingInvalidError } from '@/modules/accounting/domain/errors/accountingInvalid.error';
import type {
  AccountingClosing,
  AccountingExpense,
  CashStatus,
  ClosingCash,
  CounterAccounting,
  MethodTotal,
  RouteAccounting
} from '@/modules/accounting/domain/models/accounting';

export function toRouteAccounting(value: unknown): RouteAccounting {
  const row = record(value);
  return {
    from: text(row.from),
    to: text(row.to),
    totals: { sold: money(record(row.totals).sold), profit: money(record(row.totals).profit) },
    days: list(row.days).map(day => {
      const item = record(day);
      return { date: text(item.date), sold: money(item.sold), profit: money(item.profit) };
    })
  };
}

export function toCounterAccounting(value: unknown): CounterAccounting {
  const row = record(value);
  const totals = record(row.totals);
  return {
    from: text(row.from),
    to: text(row.to),
    totals: { sold: money(totals.sold), profit: money(totals.profit), expenses: money(totals.expenses), byMethod: methods(totals.byMethod) },
    closings: list(row.closings).map(toClosing),
    cashToRecord: row.cashToRecord == null ? null : toClosing(row.cashToRecord)
  };
}

export function toClosingCash(value: unknown): ClosingCash {
  const row = record(value);
  return {
    openingBalance: money(row.openingBalance),
    countedCash: money(row.countedCash),
    savedCash: money(row.savedCash),
    difference: money(row.difference),
    balance: money(row.balance)
  };
}

function toClosing(value: unknown): AccountingClosing {
  const row = record(value);
  return {
    id: text(row.id),
    firstDate: text(row.firstDate),
    lastDate: text(row.lastDate),
    closedAt: text(row.closedAt),
    closedByName: row.closedByName == null ? null : text(row.closedByName),
    sold: money(row.sold),
    profit: money(row.profit),
    byMethod: methods(row.byMethod),
    days: list(row.days).map(day => {
      const item = record(day);
      return { date: text(item.date), sold: money(item.sold), profit: money(item.profit), byMethod: methods(item.byMethod), expensesTotal: money(item.expensesTotal) };
    }),
    expenses: list(row.expenses).map(toExpense),
    expensesTotal: money(row.expensesTotal),
    cashStatus: cashStatus(row.cashStatus),
    cashEditable: row.cashEditable === true || cashStatus(row.cashStatus) === 'PENDING',
    suggestedOpening: row.suggestedOpening == null ? null : money(row.suggestedOpening),
    tillBalance: row.tillBalance == null ? null : money(row.tillBalance),
    cash: row.cash == null ? null : toClosingCash(row.cash)
  };
}

function toExpense(value: unknown): AccountingExpense {
  const row = record(value);
  return {
    id: text(row.id),
    date: text(row.date),
    amount: money(row.amount),
    invoiceName: text(row.invoiceName),
    supplier: text(row.supplier),
    reportedToDian: row.reportedToDian === true,
    countsInTill: row.countsInTill === true
  };
}

function methods(value: unknown): MethodTotal[] {
  return list(value).map(item => {
    const row = record(item);
    return { code: text(row.code), name: text(row.name), total: money(row.total) };
  });
}

function cashStatus(value: unknown): CashStatus {
  if (value === 'NOT_TRACKED' || value === 'BLOCKED' || value === 'PENDING' || value === 'RECORDED') return value;
  throw new AccountingInvalidError();
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') throw new AccountingInvalidError();
  return value as Record<string, unknown>;
}

function list(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new AccountingInvalidError();
  return value;
}

function text(value: unknown): string {
  if (typeof value !== 'string') throw new AccountingInvalidError();
  return value;
}

function money(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new AccountingInvalidError();
  return value;
}
