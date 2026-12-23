import { useState } from 'react';
import { accountingErrorKey } from '@/modules/accounting/adapters/ui/hooks/accountingErrorKey';
import type { RecordClosingCashUseCase } from '@/modules/accounting/application/use-cases/recordClosingCash.useCase';
import type { CashDraft } from '@/modules/accounting/domain/models/accounting';
import type { MessageKey } from '@/shared/i18n/messages';

export function useClosingCash(recordCash: RecordClosingCashUseCase) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  async function save(closingId: string, draft: CashDraft): Promise<boolean> {
    setSaving(true);
    setError(null);
    try {
      await recordCash.execute(closingId, draft);
      return true;
    } catch (caught) {
      setError(accountingErrorKey(caught, 'accountingLoadFailed'));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { saving, error, save, clearError: () => setError(null) };
}
