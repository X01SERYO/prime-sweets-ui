import type { ClosingCashPort } from '@/modules/accounting/application/ports/closingCash.port';
import type { TillDraft } from '@/modules/accounting/domain/models/accounting';

export class RecordClosingTillUseCase {
  private readonly cash: ClosingCashPort;

  constructor(cash: ClosingCashPort) {
    this.cash = cash;
  }

  execute(closingId: string, draft: TillDraft): Promise<TillDraft> {
    return this.cash.saveTill(closingId, draft);
  }
}
