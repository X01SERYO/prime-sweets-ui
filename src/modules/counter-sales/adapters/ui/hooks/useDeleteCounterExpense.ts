import { useState } from 'react';
import { expenseErrorKey } from '@/modules/counter-sales/adapters/ui/hooks/expenseErrorKey';
import type { DeleteCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/deleteCounterExpense.useCase';
import type { MessageKey } from '@/shared/i18n/messages';

export function useDeleteCounterExpense(deleteExpense: DeleteCounterExpenseUseCase) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  async function remove(id: string): Promise<boolean> {
    setSaving(true);
    setError(null);
    try {
      await deleteExpense.execute(id);
      return true;
    } catch (caught) {
      setError(expenseErrorKey(caught, 'expenseDeleteFailed'));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { saving, error, remove, clearError: () => setError(null) };
}
