import { useEffect } from 'react';
import { useSearchParams } from 'react-router';
import { currentMonthRange, isInvertedRange } from '@/modules/accounting/domain/monthRange';
import { businessToday } from '@/modules/sales/domain/deliveryDays';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function useAccountingRange() {
  const [params, setParams] = useSearchParams();
  const fallback = currentMonthRange(businessToday());
  const fromParam = params.get('from') ?? '';
  const toParam = params.get('to') ?? '';
  const from = DATE.test(fromParam) ? fromParam : fallback.from;
  const to = DATE.test(toParam) ? toParam : fallback.to;
  const inverted = isInvertedRange(from, to);

  useEffect(() => {
    if (fromParam === from && toParam === to) {
      return;
    }
    setParams({ from, to }, { replace: true });
  }, [from, fromParam, setParams, to, toParam]);

  function setRange(next: { from: string; to: string }) {
    setParams({ from: next.from, to: next.to });
  }

  return { from, to, inverted, setRange };
}
