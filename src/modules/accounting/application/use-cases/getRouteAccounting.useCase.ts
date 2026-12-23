import type { AccountingPort } from '@/modules/accounting/application/ports/accounting.port';
import type { RouteAccounting } from '@/modules/accounting/domain/models/accounting';

export class GetRouteAccountingUseCase {
  private readonly accounting: AccountingPort;

  constructor(accounting: AccountingPort) {
    this.accounting = accounting;
  }

  execute(from: string, to: string): Promise<RouteAccounting> {
    return this.accounting.route(from, to);
  }
}
