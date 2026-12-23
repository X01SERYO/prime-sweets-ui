import type { CounterExpense, CounterExpenseDraft, CounterExpenseFilter, CounterExpenseList } from '@/modules/counter-sales/domain/models/counterExpense';

export interface CounterExpensePort {
  list(from: string, to: string, filter?: CounterExpenseFilter): Promise<CounterExpenseList>;
  add(expense: CounterExpenseDraft): Promise<CounterExpense>;
  update(id: string, expense: CounterExpenseDraft): Promise<CounterExpense>;
  remove(id: string): Promise<void>;
}
