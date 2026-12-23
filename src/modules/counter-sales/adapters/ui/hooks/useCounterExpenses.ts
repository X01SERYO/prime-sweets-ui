import { useCallback, useEffect, useState } from 'react';
import { expenseErrorKey } from '@/modules/counter-sales/adapters/ui/hooks/expenseErrorKey';
import type { ListCounterExpensesUseCase } from '@/modules/counter-sales/application/use-cases/listCounterExpenses.useCase';
import type { CounterExpenseFilter, CounterExpenseList } from '@/modules/counter-sales/domain/models/counterExpense';
import type { MessageKey } from '@/shared/i18n/messages';

export function useCounterExpenses(
  listExpenses: ListCounterExpensesUseCase,
  from: string,
  to: string,
  inverted: boolean,
  filter: CounterExpenseFilter
) {
  const [data, setData] = useState<CounterExpenseList | null>(null);
  const [loading, setLoading] = useState(!inverted);
  const [error, setError] = useState<MessageKey | null>(null);
  const invoiceName = filter.invoiceName;
  const supplierId = filter.supplierId;
  const reportedToDian = filter.reportedToDian;
  const countsInTill = filter.countsInTill;

  const reload = useCallback(async () => {
    if (inverted) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setData(await listExpenses.execute(from, to, { invoiceName, supplierId, reportedToDian, countsInTill }));
    } catch (caught) {
      setData(null);
      setError(expenseErrorKey(caught, 'accountingLoadFailed'));
    } finally {
      setLoading(false);
    }
  }, [countsInTill, from, inverted, invoiceName, listExpenses, reportedToDian, supplierId, to]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
