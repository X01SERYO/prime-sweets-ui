import { useState } from 'react';
import { expenseErrorKey } from '@/modules/counter-sales/adapters/ui/hooks/expenseErrorKey';
import type { UpdateCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/updateCounterExpense.useCase';
import type { CounterExpenseDraft } from '@/modules/counter-sales/domain/models/counterExpense';
import type { MessageKey } from '@/shared/i18n/messages';

export function useUpdateCounterExpense(updateExpense: UpdateCounterExpenseUseCase) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  async function save(id: string, draft: CounterExpenseDraft): Promise<boolean> {
    setSaving(true);
    setError(null);
    try {
      await updateExpense.execute(id, draft);
      return true;
    } catch (caught) {
      setError(expenseErrorKey(caught, 'expenseFailed'));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { saving, error, save, clearError: () => setError(null) };
}
