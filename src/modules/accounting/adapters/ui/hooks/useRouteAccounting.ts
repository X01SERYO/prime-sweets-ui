import { useCallback, useEffect, useState } from 'react';
import { accountingErrorKey } from '@/modules/accounting/adapters/ui/hooks/accountingErrorKey';
import type { GetRouteAccountingUseCase } from '@/modules/accounting/application/use-cases/getRouteAccounting.useCase';
import type { RouteAccounting } from '@/modules/accounting/domain/models/accounting';
import type { MessageKey } from '@/shared/i18n/messages';

export function useRouteAccounting(getRoute: GetRouteAccountingUseCase, from: string, to: string, inverted: boolean) {
  const [data, setData] = useState<RouteAccounting | null>(null);
  const [loading, setLoading] = useState(!inverted);
  const [error, setError] = useState<MessageKey | null>(null);

  const load = useCallback(async () => {
    if (inverted) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setData(await getRoute.execute(from, to));
    } catch (caught) {
      setData(null);
      setError(accountingErrorKey(caught, 'accountingLoadFailed'));
    } finally {
      setLoading(false);
    }
  }, [from, getRoute, inverted, to]);

  useEffect(() => {
    void load();
  }, [load]);

  return { data, loading, error };
}
