import { useState } from 'react';
import { expenseErrorKey } from '@/modules/counter-sales/adapters/ui/hooks/expenseErrorKey';
import type { AddCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/addCounterExpense.useCase';
import type { CounterExpenseDraft } from '@/modules/counter-sales/domain/models/counterExpense';
import type { MessageKey } from '@/shared/i18n/messages';

export function useAddCounterExpense(addExpense: AddCounterExpenseUseCase) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  async function save(draft: CounterExpenseDraft): Promise<boolean> {
    setSaving(true);
    setError(null);
    try {
      await addExpense.execute(draft);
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
