import type { CashDraft, ClosingCash, TillDraft } from '@/modules/accounting/domain/models/accounting';

export interface ClosingCashPort {
  record(closingId: string, cash: CashDraft): Promise<ClosingCash>;
  saveTill(closingId: string, till: TillDraft): Promise<TillDraft>;
}
