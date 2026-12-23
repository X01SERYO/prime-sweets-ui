import type { CounterExpensePort } from '@/modules/counter-sales/application/ports/counterExpense.port';

export class DeleteCounterExpenseUseCase {
  private readonly expenses: CounterExpensePort;

  constructor(expenses: CounterExpensePort) {
    this.expenses = expenses;
  }

  execute(id: string): Promise<void> {
    return this.expenses.remove(id);
  }
}
