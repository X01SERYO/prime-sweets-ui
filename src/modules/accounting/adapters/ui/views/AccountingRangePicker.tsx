import { useEffect, useState } from 'react';
import { DateRangePicker } from '@/shared/ui/DateRangePicker';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import { useLocale } from '@/shared/i18n/useLocale';

export function AccountingRangePicker({
  from,
  to,
  inverted,
  onChange
}: {
  from: string;
  to: string;
  inverted: boolean;
  onChange: (next: { from: string; to: string }) => void;
}) {
  const { t } = useLocale();
  const [notice, setNotice] = useState(inverted);

  useEffect(() => {
    setNotice(inverted);
  }, [from, to, inverted]);

  return (
    <div className="accounting-range range-filters">
      <DateRangePicker from={from} to={to} onChange={onChange} />
      {notice ? <ScreenToast tone="error" title={t('toastError')} message={t('accountingRangeInvalid')} onDone={() => setNotice(false)} /> : null}
    </div>
  );
}
