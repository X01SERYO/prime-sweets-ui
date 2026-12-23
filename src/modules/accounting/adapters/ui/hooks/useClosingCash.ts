import { useState } from 'react';
import { accountingErrorKey } from '@/modules/accounting/adapters/ui/hooks/accountingErrorKey';
import type { RecordClosingCashUseCase } from '@/modules/accounting/application/use-cases/recordClosingCash.useCase';
import type { RecordClosingTillUseCase } from '@/modules/accounting/application/use-cases/recordClosingTill.useCase';
import type { CashDraft, TillDraft } from '@/modules/accounting/domain/models/accounting';
import type { MessageKey } from '@/shared/i18n/messages';

export function useClosingCash(recordCash: RecordClosingCashUseCase, recordTill: RecordClosingTillUseCase) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  async function run(action: () => Promise<void>): Promise<boolean> {
    if (saving) {
      return false;
    }
    setSaving(true);
    setError(null);
    try {
      await action();
      return true;
    } catch (caught) {
      setError(accountingErrorKey(caught, 'accountingLoadFailed'));
      return false;
    } finally {
      setSaving(false);
    }
  }

  function save(closingId: string, draft: CashDraft): Promise<boolean> {
    return run(() => recordCash.execute(closingId, draft).then(() => undefined));
  }

  function saveTill(closingId: string, draft: TillDraft): Promise<boolean> {
    return run(() => recordTill.execute(closingId, draft).then(() => undefined));
  }

  return { saving, error, save, saveTill, clearError: () => setError(null) };
}
