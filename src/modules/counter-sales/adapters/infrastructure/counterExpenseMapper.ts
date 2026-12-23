import { ExpenseInvalidError } from '@/modules/counter-sales/domain/errors/expenseInvalid.error';
import type { CounterExpense, CounterExpenseList } from '@/modules/counter-sales/domain/models/counterExpense';

export function toCounterExpense(value: unknown, editable = true): CounterExpense {
  const row = record(value);
  return {
    id: text(row.id),
    date: text(row.date),
    amount: money(row.amount),
    invoiceName: text(row.invoiceName),
    supplierId: text(row.supplierId),
    supplier: text(row.supplier),
    reportedToDian: row.reportedToDian === true,
    countsInTill: row.countsInTill === true,
    editable
  };
}

export function toCounterExpenseList(value: unknown): CounterExpenseList {
  const row = record(value);
  if (!Array.isArray(row.items)) throw new ExpenseInvalidError();
  return {
    items: row.items.map(item => {
      const listed = record(item);
      if (typeof listed.editable !== 'boolean') throw new ExpenseInvalidError();
      return toCounterExpense(listed, listed.editable);
    }),
    total: money(row.total)
  };
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object') throw new ExpenseInvalidError();
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  if (typeof value !== 'string') throw new ExpenseInvalidError();
  return value;
}

function money(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ExpenseInvalidError();
  return value;
}
