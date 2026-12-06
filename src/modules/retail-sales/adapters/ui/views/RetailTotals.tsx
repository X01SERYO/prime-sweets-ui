import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';

export function RetailTotals({ sold, cash, nequi, profit, products, units }: { sold: number; cash: number; nequi: number; profit: number; products: number; units: number }) {
  const { t } = useLocale();
  const [splitOpen, setSplitOpen] = useState(false);
  return (
    <p className={splitOpen ? 'retail-totals-bar is-split-open' : 'retail-totals-bar'}>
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
        <button className="retail-total is-sold retail-sold-toggle" type="button" aria-expanded={splitOpen} onClick={() => setSplitOpen(open => !open)}>
          <ChevronRight className="retail-sold-chevron" aria-hidden="true" strokeWidth={2.4} />
          <span className="retail-sold-label">
            <small>{t('retailSoldToday')}</small>
            <strong>{formatCurrency(sold)}</strong>
          </span>
        </button>
      </span>
    </p>
  );
}
