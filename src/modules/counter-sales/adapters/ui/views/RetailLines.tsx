import { AlertTriangle, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { RetailDayItem } from '@/modules/counter-sales/domain/models/retailDay';
import type { CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';
import { isCounterQuantity, parseCounterQuantity, sanitizeCounterQuantityInput } from '@/modules/counter-sales/domain/quantity';
import { replaceFractionInput } from '@/shared/domain/fraction';
import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';

export function RetailLines({
  items,
  pendingId,
  highlightId,
  onQuantity,
  onDelete,
  saleType = 'RETAIL'
}: {
  items: RetailDayItem[];
  pendingId: string | null;
  highlightId: string | null;
  onQuantity: (productId: string, quantity: number) => Promise<boolean>;
  onDelete: (productId: string) => Promise<boolean>;
  saleType?: CounterSaleType;
}) {
  const { t } = useLocale();
  return (
    <div className="retail-lines">
      <div className="retail-line retail-line-head">
        <span>{t('retailCode')}</span>
        <span>{t('retailProduct')}</span>
        <span className="retail-center">{t('retailQuantity')}</span>
        <span className="num">{t('retailUnitShort')}</span>
        <span className="num">{t('retailLineTotal')}</span>
        <span />
      </div>
      {items.map(item => (
        <RetailRow
          key={item.productId}
          item={item}
          pending={pendingId === item.productId}
          highlighted={highlightId === item.productId}
          onQuantity={onQuantity}
          onDelete={onDelete}
          minQuantity={saleType === 'WHOLESALE' ? 0.001 : 1}
          saleType={saleType}
        />
      ))}
    </div>
  );
}

function RetailRow({
  item,
  pending,
  highlighted,
  onQuantity,
  onDelete,
  minQuantity,
  saleType
}: {
  item: RetailDayItem;
  pending: boolean;
  highlighted: boolean;
  onQuantity: (productId: string, quantity: number) => Promise<boolean>;
  onDelete: (productId: string) => Promise<boolean>;
  minQuantity: number;
  saleType: CounterSaleType;
}) {
  const { t } = useLocale();
  const [draft, setDraft] = useState(String(item.quantity));

  useEffect(() => {
    setDraft(String(item.quantity));
  }, [item.quantity]);

  async function commit(value: string) {
    const parsed = parseCounterQuantity(value, saleType);
    if (parsed === null || parsed < minQuantity) {
      setDraft(String(item.quantity));
      return;
    }
    if (parsed === item.quantity) {
      return;
    }
    const ok = await onQuantity(item.productId, parsed);
    if (!ok) {
      setDraft(String(item.quantity));
    }
  }

  return (
    <div className={highlighted ? 'retail-line is-highlighted' : 'retail-line'} data-pending={pending ? 'true' : undefined}>
      <span className="retail-code">{item.productCode}</span>
      <span className="retail-name">
        {item.productName}
        {!item.hasCost ? (
          <span className="retail-warn" tabIndex={0}>
            <AlertTriangle aria-hidden="true" strokeWidth={1.8} />
            <span className="retail-warn-text" role="tooltip">
              {t('retailNoCost')}
            </span>
          </span>
        ) : null}
      </span>
      <RetailQuantity value={draft} saved={String(item.quantity)} disabled={pending} minimum={minQuantity} saleType={saleType} onChange={setDraft} onCommit={value => void commit(value)} />
      <span className="num retail-unit">{formatCurrency(item.unitPrice)}</span>
      <span className="num retail-tot">
        <b>{formatCurrency(item.totalPrice)}</b>
      </span>
      <button type="button" className="retail-delete" aria-label={t('retailDelete')} disabled={pending} onClick={() => void onDelete(item.productId)}>
        <Trash2 aria-hidden="true" strokeWidth={1.8} />
      </button>
    </div>
  );
}

function RetailQuantity({
  value,
  saved,
  disabled,
  minimum,
  saleType,
  onChange,
  onCommit
}: {
  value: string;
  saved: string;
  disabled?: boolean;
  minimum: number;
  saleType: CounterSaleType;
  onChange: (value: string) => void;
  onCommit: (value: string) => void;
}) {
  const { t } = useLocale();
  const current = parseCounterQuantity(value, saleType);
  const sent = useRef(saved);

  useEffect(() => {
    sent.current = saved;
  }, [saved]);

  function commitOnce(next: string) {
    const shown = saleType === 'WHOLESALE' ? replaceFractionInput(next, quantity => String(quantity)) : next;
    if (shown !== next) {
      onChange(shown);
    }
    if (sent.current === shown) {
      return;
    }
    sent.current = shown;
    onCommit(shown);
  }

  function step(delta: number) {
    const base = current ?? minimum;
    const next = base + delta;
    if (next <= 0 || next < minimum || !isCounterQuantity(next, saleType)) {
      return;
    }
    const text = String(next);
    onChange(text);
    commitOnce(text);
  }

  return (
    <div
      className="retail-stepper"
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          commitOnce(value);
        }
      }}
    >
      <button className="btn btn-secondary" type="button" aria-label={t('decreaseQuantity')} disabled={disabled || (current ?? minimum) - 1 < minimum || (current ?? minimum) - 1 <= 0} onClick={() => step(-1)}>
        −
      </button>
      <input
        value={value}
        disabled={disabled}
        inputMode={saleType === 'WHOLESALE' ? 'text' : 'numeric'}
        aria-label={t('retailQuantity')}
        onChange={event => onChange(sanitizeCounterQuantityInput(event.target.value, saleType))}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            event.currentTarget.blur();
          }
        }}
      />
      <button className="btn btn-secondary" type="button" aria-label={t('increaseQuantity')} disabled={disabled} onClick={() => step(1)}>
        +
      </button>
    </div>
  );
}
