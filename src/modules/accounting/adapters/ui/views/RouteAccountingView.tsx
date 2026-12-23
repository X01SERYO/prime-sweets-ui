import type { GetRouteAccountingUseCase } from '@/modules/accounting/application/use-cases/getRouteAccounting.useCase';
import { useAccountingRange } from '@/modules/accounting/adapters/ui/hooks/useAccountingRange';
import { useRouteAccounting } from '@/modules/accounting/adapters/ui/hooks/useRouteAccounting';
import { AccountingRangePicker } from '@/modules/accounting/adapters/ui/views/AccountingRangePicker';
import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenTitle } from '@/shared/ui/BackButton';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import { Calculator } from 'lucide-react';
import './accounting.css';

export function RouteAccountingView({ getRoute }: { getRoute: GetRouteAccountingUseCase }) {
  const { t, locale } = useLocale();
  const range = useAccountingRange();
  const { data, loading, error } = useRouteAccounting(getRoute, range.from, range.to, range.inverted);

  return (
    <section className="stack accounting-page">
      <ScreenTitle icon={Calculator}>{t('accountingSection')}</ScreenTitle>
      <section className="accounting-board">
        <AccountingRangePicker from={range.from} to={range.to} inverted={range.inverted} onChange={range.setRange} />
        {loading ? <StatusMessage tone="info">{t('loading')}</StatusMessage> : null}
        {error ? <ScreenToast tone="error" title={t('toastError')} message={t(error)} onDone={() => undefined} /> : null}
        {data ? (
          <>
            <div className="accounting-totals">
              <div className="is-sold">
                <span>{t('accountingSold')}</span>
                <b>{formatCurrency(data.totals.sold)}</b>
              </div>
              <div className="is-profit">
                <span>{t('accountingProfit')}</span>
                <b>{formatCurrency(data.totals.profit)}</b>
              </div>
            </div>
            {data.days.length === 0 ? (
              <StatusMessage tone="info">{t('accountingEmptyRoute')}</StatusMessage>
            ) : (
              <div className="accounting-table-wrap">
                <table className="accounting-table">
                  <thead>
                    <tr>
                      <th>{t('accountingDate')}</th>
                      <th>{t('accountingSoldDay')}</th>
                      <th>{t('accountingProfit')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.days.map(day => (
                      <tr key={day.date}>
                        <td>{formatDay(day.date, locale)}</td>
                        <td>{formatCurrency(day.sold)}</td>
                        <td>{formatCurrency(day.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null}
      </section>
    </section>
  );
}

function formatDay(value: string, locale: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(year, (month ?? 1) - 1, day));
}
