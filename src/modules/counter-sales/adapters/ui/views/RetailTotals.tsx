import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import type { MethodTotal } from '@/modules/counter-sales/domain/models/retailDay';
import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';

export function RetailTotals({
  sold,
  methods,
  profit,
  products,
  units
}: {
  sold: number;
  methods: MethodTotal[];
  profit: number;
  products: number;
  units: number;
}) {
  const { t } = useLocale();
  const [splitOpen, setSplitOpen] = useState(false);
  const shown = methods.length > 0 ? methods : [];
  return (
    <p className={splitOpen ? 'retail-totals-bar is-split-open' : 'retail-totals-bar'}>
      <span className="retail-totals-info">{products ? t('retailSaleSummary').replace('{products}', String(products)).replace('{units}', String(units)) : t('retailNoneYet')}</span>
      <span className="retail-total is-profit">
        <small>{t('retailProfitToday')}</small>
        <strong>{formatCurrency(profit)}</strong>
      </span>
      <span className="retail-method-split">
        {shown.map((method, index) => (
          <span key={method.paymentMethodId} className="retail-method-chunk">
            {index > 0 ? <span className="retail-split-op" aria-hidden="true">+</span> : null}
            <span className={method.code === 'NEQUI' ? 'retail-total is-nequi' : 'retail-total is-cash'}>
              <small>{method.name}</small>
              <strong>{formatCurrency(method.total)}</strong>
            </span>
          </span>
        ))}
        {shown.length > 0 ? <span className="retail-split-op" aria-hidden="true">=</span> : null}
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
