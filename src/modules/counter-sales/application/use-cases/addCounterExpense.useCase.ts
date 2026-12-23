import type { CounterExpensePort } from '@/modules/counter-sales/application/ports/counterExpense.port';
import type { CounterExpense, CounterExpenseDraft } from '@/modules/counter-sales/domain/models/counterExpense';

export class AddCounterExpenseUseCase {
  private readonly expenses: CounterExpensePort;

  constructor(expenses: CounterExpensePort) {
    this.expenses = expenses;
  }

  execute(expense: CounterExpenseDraft): Promise<CounterExpense> {
    return this.expenses.add(expense);
  }
}
