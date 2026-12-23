import { useCallback, useEffect, useState } from 'react';
import { accountingErrorKey } from '@/modules/accounting/adapters/ui/hooks/accountingErrorKey';
import type { GetCounterAccountingUseCase } from '@/modules/accounting/application/use-cases/getCounterAccounting.useCase';
import type { CounterAccounting } from '@/modules/accounting/domain/models/accounting';
import type { MessageKey } from '@/shared/i18n/messages';

export function useCounterAccounting(getCounter: GetCounterAccountingUseCase, from: string, to: string, inverted: boolean) {
  const [data, setData] = useState<CounterAccounting | null>(null);
  const [loading, setLoading] = useState(!inverted);
  const [error, setError] = useState<MessageKey | null>(null);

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
      setData(await getCounter.execute(from, to));
    } catch (caught) {
      setData(null);
      setError(accountingErrorKey(caught, 'accountingLoadFailed'));
    } finally {
      setLoading(false);
    }
  }, [from, getCounter, inverted, to]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, loading, error, reload };
}
