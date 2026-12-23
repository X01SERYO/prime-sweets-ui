import { Calculator, ClipboardCheck, Package, Receipt, ShoppingBag } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink, useSearchParams } from 'react-router';
import { COUNTER_ACCOUNTING_PATH, COUNTER_CLOSE_PATH, COUNTER_EXPENSES_PATH, counterDateOfSearch, counterTodayPath } from '@/modules/counter-sales/adapters/ui/counterPaths';
import type { CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';
import { CounterTitleIcon } from '@/modules/counter-sales/adapters/ui/views/CounterTitleIcon';
import { useLocale } from '@/shared/i18n/useLocale';
import { StatusMessage } from '@/shared/ui/StatusMessage';

export function RetailSection({
  children,
  saleType,
  page
}: {
  children?: ReactNode;
  saleType?: CounterSaleType;
  page?: 'close' | 'expenses' | 'accounting';
}) {
  const { t } = useLocale();
  const [params] = useSearchParams();
  const date = saleType === undefined ? null : counterDateOfSearch(params.toString());
  const title =
    page === 'expenses'
      ? t('expensesSection')
      : page === 'accounting'
        ? t('accountingSection')
        : saleType === undefined
          ? t('retailHistory')
          : t(saleType === 'WHOLESALE' ? 'counterWholesaleTodayTitle' : 'retailTodayTitle');
  return (
    <section className="stack">
      <div className="retail-head">
        <h1 className="counter-title">
          <CounterTitleIcon saleType={saleType} page={page} />
          {title}
        </h1>
        <div className="retail-head-tools">
          {saleType === undefined ? null : <div id="retail-today-action" className="retail-head-action" />}
          <div className="retail-tabs" role="tablist">
            <NavLink to={counterTodayPath('RETAIL', date)} end>
              <ShoppingBag aria-hidden="true" strokeWidth={1.8} />
              {t('counterRetail')}
            </NavLink>
            <NavLink to={counterTodayPath('WHOLESALE', date)} end>
              <Package aria-hidden="true" strokeWidth={1.8} />
              {t('counterWholesale')}
            </NavLink>
            <NavLink to={COUNTER_EXPENSES_PATH}>
              <Receipt aria-hidden="true" strokeWidth={1.8} />
              {t('expensesSection')}
            </NavLink>
            <NavLink to={COUNTER_CLOSE_PATH}>
              <ClipboardCheck aria-hidden="true" strokeWidth={1.8} />
              {t('retailHistory')}
            </NavLink>
            <NavLink to={COUNTER_ACCOUNTING_PATH}>
              <Calculator aria-hidden="true" strokeWidth={1.8} />
              {t('accountingSection')}
            </NavLink>
          </div>
        </div>
      </div>
      {children ?? <StatusMessage tone="info">{t('retailPending')}</StatusMessage>}
    </section>
  );
}
