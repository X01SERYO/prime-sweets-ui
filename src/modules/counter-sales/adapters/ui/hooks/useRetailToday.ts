import { useCallback, useEffect, useRef, useState } from 'react';
import type { AddRetailItemUseCase } from '@/modules/counter-sales/application/use-cases/addRetailItem.useCase';
import type { GetTodayRetailDayUseCase } from '@/modules/counter-sales/application/use-cases/getTodayRetailDay.useCase';
import type { RemoveRetailItemUseCase } from '@/modules/counter-sales/application/use-cases/removeRetailItem.useCase';
import type { SetRetailItemQuantityUseCase } from '@/modules/counter-sales/application/use-cases/setRetailItemQuantity.useCase';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import type { CounterSaleType, RemovedPayment, RetailDayModel } from '@/modules/counter-sales/domain/models/retailDay';
import { retailErrorKey } from '@/modules/counter-sales/adapters/ui/hooks/retailErrorKey';
import type { MessageKey } from '@/shared/i18n/messages';

export function useRetailToday(
  getToday: GetTodayRetailDayUseCase,
  addItem: AddRetailItemUseCase,
  setQuantity: SetRetailItemQuantityUseCase,
  removeItem: RemoveRetailItemUseCase,
  saleType: CounterSaleType,
  businessDate?: string | null
) {
  const [day, setDay] = useState<RetailDayModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<MessageKey | null>(null);
  const [actionError, setActionError] = useState<MessageKey | null>(null);
  const [notice, setNotice] = useState<MessageKey | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const shownDate = useRef<string | null>(null);

  const apply = useCallback((next: RetailDayModel) => {
    if (shownDate.current && next.businessDate !== shownDate.current) {
      setNotice('newDayStarted');
    }
    shownDate.current = next.businessDate;
    setDay(next);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      apply(await getToday.execute(businessDate ?? undefined));
    } catch {
      setError('retailLoadFailed');
    } finally {
      setLoading(false);
    }
  }, [apply, businessDate, getToday]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void load();
    }, 0);
    function onVisible() {
      if (document.visibilityState === 'visible') {
        void load();
      }
    }
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearTimeout(handle);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  async function change(productId: string, action: () => Promise<RetailDayModel | { day: RetailDayModel; removed: RemovedPayment }>) {
    setPendingId(productId);
    setActionError(null);
    try {
      const result = await action();
      const next = 'day' in result ? result.day : result;
      apply(next);
      setHighlightId(productId);
      setRecentIds(current => [productId, ...current.filter(id => id !== productId)]);
      return 'removed' in result ? result.removed : null;
    } catch (caught) {
      if (caught instanceof RetailInvalidError && caught.code === 'BUSINESS_DAY_CLOSED') {
        setActionError('retailClosed');
        await load();
      } else {
        setActionError(retailErrorKey(caught));
      }
      return false;
    } finally {
      setPendingId(null);
    }
  }

  return {
    day,
    loading,
    error,
    actionError,
    dismissActionError: () => setActionError(null),
    notice,
    dismissNotice: () => setNotice(null),
    pendingId,
    highlightId,
    recentIds,
    reload: load,
    add: (productId: string, quantity: number) =>
      change(productId, () => addItem.execute(productId, quantity, saleType, businessDate ?? undefined)).then(result => result !== false),
    setQuantity: (productId: string, quantity: number) =>
      change(productId, () => setQuantity.execute(productId, quantity, saleType, businessDate ?? undefined)),
    remove: (productId: string) => change(productId, () => removeItem.execute(productId, saleType, businessDate ?? undefined)),
    replace: apply
  };
}
