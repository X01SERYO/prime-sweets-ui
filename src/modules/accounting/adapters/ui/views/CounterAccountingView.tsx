import { Info } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { GetCounterAccountingUseCase } from '@/modules/accounting/application/use-cases/getCounterAccounting.useCase';
import type { RecordClosingCashUseCase } from '@/modules/accounting/application/use-cases/recordClosingCash.useCase';
import type { RecordClosingTillUseCase } from '@/modules/accounting/application/use-cases/recordClosingTill.useCase';
import { useAccountingRange } from '@/modules/accounting/adapters/ui/hooks/useAccountingRange';
import { useCounterAccounting } from '@/modules/accounting/adapters/ui/hooks/useCounterAccounting';
import { AccountingRangePicker } from '@/modules/accounting/adapters/ui/views/AccountingRangePicker';
import { ClosingRow } from '@/modules/accounting/adapters/ui/views/ClosingRow';
import { methodTotal } from '@/modules/accounting/domain/monthRange';
import { COUNTER_CLOSE_PATH } from '@/modules/counter-sales/adapters/ui/counterPaths';
import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import './accounting.css';

const WIDE_QUERY = '(min-width: 64rem)';

export function CounterAccountingView({
  getCounter,
  recordCash,
  recordTill
}: {
  getCounter: GetCounterAccountingUseCase;
  recordCash: RecordClosingCashUseCase;
  recordTill: RecordClosingTillUseCase;
}) {
  const { t } = useLocale();
  const range = useAccountingRange();
  const { data, loading, error, reload } = useCounterAccounting(getCounter, range.from, range.to, range.inverted);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const wide = useWideAccounting();
  const pendingCash = data?.cashToRecord ?? null;
  const pendingOutsideRange = Boolean(pendingCash && !data?.closings.some(closing => closing.id === pendingCash.id));
  const rows = pendingCash && pendingOutsideRange ? [pendingCash, ...(data?.closings ?? [])] : (data?.closings ?? []);

  function toggle(id: string) {
    setOpenIds(current => (current.includes(id) ? current.filter(item => item !== id) : [...current, id]));
  }

  return (
    <section className="stack accounting-page">
      <section className="accounting-board">
        <AccountingRangePicker from={range.from} to={range.to} inverted={range.inverted} onChange={range.setRange} />
        {loading ? <StatusMessage tone="info">{t('loading')}</StatusMessage> : null}
        {error ? <ScreenToast tone="error" title={t('toastError')} message={t(error)} onDone={() => undefined} /> : null}
        {data ? (
          <>
            <div className="accounting-totals">
              <div className="is-sold"><span>{t('accountingSold')}</span><b>{formatCurrency(data.totals.sold)}</b></div>
              <div className="is-cash"><span>{t('accountingCashSold')}</span><b>{formatCurrency(methodTotal(data.totals.byMethod, 'CASH'))}</b></div>
              <div className="is-profit"><span>{t('accountingProfit')}</span><b>{formatCurrency(data.totals.profit)}</b></div>
              <div className="is-expenses"><span>{t('accountingExpenses')}</span><b>{formatCurrency(data.totals.expenses)}</b></div>
            </div>
            {rows.length === 0 ? (
              <StatusMessage tone="info">
                {t('accountingEmptyCounter')}{' '}
                <Link to={COUNTER_CLOSE_PATH}>{t('accountingGoClose')}</Link>
              </StatusMessage>
            ) : wide ? (
              <div className="accounting-table-wrap">
                <table className="accounting-table closing-table">
                  <thead>
                    <tr>
                      <th>{t('accountingDate')}</th>
                      <th>{t('accountingSoldDay')}</th>
                      <th>{t('accountingCashSold')}</th>
                      <th>{t('accountingProfit')}</th>
                      <th>{t('accountingExpenses')}</th>
                      <th>{t('accountingCounted')}</th>
                      <th>{t('accountingSaved')}</th>
                      <th>
                        <FormulaHead label={t('accountingDifference')} help={t('accountingErrorHelp')} />
                      </th>
                      <th>
                        <FormulaHead label={t('accountingBalance')} help={t('accountingBalanceHelp')} />
                      </th>
                      <th>{t('accountingCashColumn')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(closing => (
                      <ClosingRow
                        key={closing.id}
                        closing={closing}
                        open={openIds.includes(closing.id)}
                        layout="table"
                        onToggle={() => toggle(closing.id)}
                        recordCash={recordCash}
                        recordTill={recordTill}
                        onSaved={reload}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="closing-list">
                {rows.map(closing => (
                  <ClosingRow
                    key={closing.id}
                    closing={closing}
                    open={openIds.includes(closing.id)}
                    layout="card"
                    onToggle={() => toggle(closing.id)}
                    recordCash={recordCash}
                    recordTill={recordTill}
                    onSaved={reload}
                  />
                ))}
              </div>
            )}
          </>
        ) : null}
      </section>
    </section>
  );
}

function useWideAccounting() {
  const [wide, setWide] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia(WIDE_QUERY).matches);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia(WIDE_QUERY);
    const update = () => setWide(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return wide;
}

function FormulaHead({ label, help }: { label: string; help: string }) {
  return (
    <span className="closing-formula-head">
      {label}
      <button className="closing-formula-tip" type="button" aria-label={help}>
        <Info aria-hidden="true" strokeWidth={1.8} />
        <span className="closing-formula-bubble" aria-hidden="true">
          {help}
        </span>
      </button>
    </span>
  );
}
