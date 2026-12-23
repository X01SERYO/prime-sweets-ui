import type { ClosingCashPort } from '@/modules/accounting/application/ports/closingCash.port';
import type { CashDraft, ClosingCash } from '@/modules/accounting/domain/models/accounting';

export class RecordClosingCashUseCase {
  private readonly cash: ClosingCashPort;

  constructor(cash: ClosingCashPort) {
    this.cash = cash;
  }

  execute(closingId: string, draft: CashDraft): Promise<ClosingCash> {
    return this.cash.record(closingId, draft);
  }
}
