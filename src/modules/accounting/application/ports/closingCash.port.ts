import type { CashDraft, ClosingCash } from '@/modules/accounting/domain/models/accounting';

export interface ClosingCashPort {
  record(closingId: string, cash: CashDraft): Promise<ClosingCash>;
}
