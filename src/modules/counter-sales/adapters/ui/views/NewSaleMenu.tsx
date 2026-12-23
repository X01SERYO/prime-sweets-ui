import { ChevronDown, Package, Plus, ShoppingBag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { counterDateOfSearch, counterSalePath } from '@/modules/counter-sales/adapters/ui/counterPaths';
import type { CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';
import { useLocale } from '@/shared/i18n/useLocale';

export function NewSaleMenu({ current }: { current: CounterSaleType }) {
  const { t } = useLocale();
  const [params] = useSearchParams();
  const date = counterDateOfSearch(params.toString());
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="new-sale-menu" ref={rootRef}>
      <button className="btn" type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <Plus aria-hidden="true" strokeWidth={2.4} />
        {t('newSale')}
        <ChevronDown className="new-sale-chevron" aria-hidden="true" strokeWidth={2.4} />
      </button>
      {open ? (
        <div className="new-sale-pop" role="menu">
          <Link role="menuitem" to={counterSalePath('RETAIL', date)} aria-current={current === 'RETAIL' ? 'true' : undefined}>
            <ShoppingBag aria-hidden="true" strokeWidth={1.8} />
            {t('counterRetail')}
          </Link>
          <Link role="menuitem" to={counterSalePath('WHOLESALE', date)} aria-current={current === 'WHOLESALE' ? 'true' : undefined}>
            <Package aria-hidden="true" strokeWidth={1.8} />
            {t('counterWholesale')}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
