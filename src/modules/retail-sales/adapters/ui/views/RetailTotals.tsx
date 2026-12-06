import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';

export function RetailTotals({ sold, cash, nequi, profit, products, units }: { sold: number; cash: number; nequi: number; profit: number; products: number; units: number }) {
  const { t } = useLocale();
  return (
    <p className="retail-totals-bar">
      <span className="retail-totals-info">{products ? t('retailSaleSummary').replace('{products}', String(products)).replace('{units}', String(units)) : t('retailNoneYet')}</span>
      <span className="retail-total is-profit">
        <small>{t('retailProfitToday')}</small>
        <strong>{formatCurrency(profit)}</strong>
      </span>
      <span className="retail-method-split">
        <span className="retail-total is-cash">
          <small>{t('retailCash')}</small>
          <strong>{formatCurrency(cash)}</strong>
        </span>
        <span className="retail-split-op" aria-hidden="true">+</span>
        <span className="retail-total is-nequi">
          <small>{t('retailNequi')}</small>
          <strong>{formatCurrency(nequi)}</strong>
        </span>
        <span className="retail-split-op" aria-hidden="true">=</span>
        <span className="retail-total is-sold">
          <small>{t('retailSoldToday')}</small>
          <strong>{formatCurrency(sold)}</strong>
        </span>
      </span>
    </p>
  );
}
