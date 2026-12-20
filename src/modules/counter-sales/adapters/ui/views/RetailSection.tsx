import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { COUNTER_CLOSE_PATH, counterTodayPath } from '@/modules/counter-sales/adapters/ui/counterPaths';
import type { CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';
import { CounterTitleIcon } from '@/modules/counter-sales/adapters/ui/views/CounterTitleIcon';
import { useLocale } from '@/shared/i18n/useLocale';
import { StatusMessage } from '@/shared/ui/StatusMessage';

export function RetailSection({ children, saleType }: { children?: ReactNode; saleType?: CounterSaleType }) {
  const { t } = useLocale();
  const title = saleType === undefined
    ? t('retailHistory')
    : t(saleType === 'WHOLESALE' ? 'counterWholesaleTodayTitle' : 'retailTodayTitle');
  return (
    <section className="stack">
      <div className="retail-head">
        <h1 className="counter-title">
          <CounterTitleIcon saleType={saleType} />
          {title}
        </h1>
        <div className="retail-head-tools">
          {saleType === undefined ? null : <div id="retail-today-action" className="retail-head-action" />}
          <div className="retail-tabs" role="tablist">
            <NavLink to={counterTodayPath('RETAIL')} end>
              {t('counterRetail')}
            </NavLink>
            <NavLink to={counterTodayPath('WHOLESALE')} end>
              {t('counterWholesale')}
            </NavLink>
            <NavLink to={COUNTER_CLOSE_PATH}>{t('retailHistory')}</NavLink>
          </div>
        </div>
      </div>
      {children ?? <StatusMessage tone="info">{t('retailPending')}</StatusMessage>}
    </section>
  );
}
