import type { AccountingPort } from '@/modules/accounting/application/ports/accounting.port';
import type { CounterAccounting } from '@/modules/accounting/domain/models/accounting';

export class GetCounterAccountingUseCase {
  private readonly accounting: AccountingPort;

  constructor(accounting: AccountingPort) {
    this.accounting = accounting;
  }

  execute(from: string, to: string): Promise<CounterAccounting> {
    return this.accounting.counter(from, to);
  }
}
