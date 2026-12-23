import type { CounterExpensePort } from '@/modules/counter-sales/application/ports/counterExpense.port';
import type { CounterExpense, CounterExpenseDraft } from '@/modules/counter-sales/domain/models/counterExpense';

export class UpdateCounterExpenseUseCase {
  private readonly expenses: CounterExpensePort;

  constructor(expenses: CounterExpensePort) {
    this.expenses = expenses;
  }

  execute(id: string, expense: CounterExpenseDraft): Promise<CounterExpense> {
    return this.expenses.update(id, expense);
  }
}
