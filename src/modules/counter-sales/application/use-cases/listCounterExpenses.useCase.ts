import type { CounterExpensePort } from '@/modules/counter-sales/application/ports/counterExpense.port';
import type { CounterExpenseFilter, CounterExpenseList } from '@/modules/counter-sales/domain/models/counterExpense';

export class ListCounterExpensesUseCase {
  private readonly expenses: CounterExpensePort;

  constructor(expenses: CounterExpensePort) {
    this.expenses = expenses;
  }

  execute(from: string, to: string, filter: CounterExpenseFilter = {}): Promise<CounterExpenseList> {
    return this.expenses.list(from, to, filter);
  }
}
