import type { AddRetailItemUseCase } from '@/modules/retail-sales/application/use-cases/addRetailItem.useCase';
import type { GetTodayRetailDayUseCase } from '@/modules/retail-sales/application/use-cases/getTodayRetailDay.useCase';
import type { RemoveRetailItemUseCase } from '@/modules/retail-sales/application/use-cases/removeRetailItem.useCase';
import type { SearchRetailProductsUseCase } from '@/modules/retail-sales/application/use-cases/searchRetailProducts.useCase';
import type { SetRetailItemQuantityUseCase } from '@/modules/retail-sales/application/use-cases/setRetailItemQuantity.useCase';
import { useRetailToday } from '@/modules/retail-sales/adapters/ui/hooks/useRetailToday';
import { RetailLines } from '@/modules/retail-sales/adapters/ui/views/RetailLines';
import type { CounterSaleType, RetailDayItem } from '@/modules/retail-sales/domain/models/retailDay';
import type { ListPaymentMethodsUseCase } from '@/modules/sales/application/use-cases/listPaymentMethods.useCase';
import type { PaymentMethodModel } from '@/modules/sales/application/ports/paymentMethod.port';
import { RetailProductPicker } from '@/modules/retail-sales/adapters/ui/views/RetailProductPicker';
import { RetailTotals } from '@/modules/retail-sales/adapters/ui/views/RetailTotals';
import { NewSaleMenu } from '@/modules/retail-sales/adapters/ui/views/NewSaleMenu';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '@/shared/i18n/useLocale';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import './retail.css';

export function RetailTodayView({
  getToday,
  searchProducts,
  addItem,
  setQuantity,
  removeItem,
  listPaymentMethods,
  saleType,
}: {
  getToday: GetTodayRetailDayUseCase;
  searchProducts: SearchRetailProductsUseCase;
  addItem: AddRetailItemUseCase;
  setQuantity: SetRetailItemQuantityUseCase;
  removeItem: RemoveRetailItemUseCase;
  listPaymentMethods: ListPaymentMethodsUseCase;
  saleType: CounterSaleType;
}) {
  const { t, locale } = useLocale();
  const today = useRetailToday(getToday, addItem, setQuantity, removeItem, saleType);
  const [methods, setMethods] = useState<PaymentMethodModel[]>([]);
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const day = today.day;

  useEffect(() => {
    setActionSlot(document.getElementById('retail-today-action'));
    void listPaymentMethods.execute().then(setMethods);
  }, [listPaymentMethods]);
  const cashMethodId = methods.find(method => method.code === 'CASH')?.id;
  const nequiMethodId = methods.find(method => method.code === 'NEQUI')?.id;
  const closed = day !== null && !day.editable;
  const items = day ? day.items.filter(item => item.saleType === saleType) : [];
  const group = day?.groups[saleType];

  return (
    <div className="retail-today">
      {today.loading && !day ? <StatusMessage tone="info">{t('retailLoading')}</StatusMessage> : null}
      {today.error ? <StatusMessage tone="error">{t(today.error)}</StatusMessage> : null}
      {today.notice ? (
        <StatusMessage tone="info">{t(today.notice)}</StatusMessage>
      ) : null}
      {day ? (
        <>
          {closed ? (
            <div className="retail-closed-note">
              <p>{t('retailClosed')}</p>
              {day.reviewedByName || day.reviewedAt ? (
                <p className="retail-review-meta">
                  {day.reviewedByName ? (
                    <span>
                      <small>{t('retailReviewedBy')}</small>
                      <strong>{day.reviewedByName}</strong>
                    </span>
                  ) : null}
                  {day.reviewedAt ? (
                    <span>
                      <small>{t('retailReviewedAt')}</small>
                      <strong>{new Date(day.reviewedAt).toLocaleString(locale === 'en' ? 'en' : 'es-CO')}</strong>
                    </span>
                  ) : null}
                </p>
              ) : null}
            </div>
          ) : (
            <>
              {actionSlot
                ? createPortal(
                    <NewSaleMenu current={saleType} />,
                    actionSlot
                  )
                : null}
              <RetailProductPicker searchProducts={searchProducts} items={items} onAdd={today.add} saleType={saleType} />
            </>
          )}
          {items.length === 0 ? (
            <div className="retail-empty">
              <h3>{t('retailEmptyTitle')}</h3>
              <p>{t('retailEmptyHint')}</p>
            </div>
          ) : null}
          {items.length > 0 && !closed ? (
            <RetailLines
              items={orderedRetailLines(items, today.recentIds)}
              pendingId={today.pendingId}
              highlightId={today.highlightId}
              saleType={saleType}
              minQuantity={productId => {
                const reserved = nequiQuantity(items, productId, nequiMethodId);
                return saleType === 'WHOLESALE' ? reserved : Math.max(1, reserved);
              }}
              onQuantity={async (productId, quantity) => {
                if (!cashMethodId) {
                  return false;
                }
                const lines = items.filter(item => item.productId === productId);
                const nequi = nequiQuantity(lines, productId, nequiMethodId);
                const cash = quantity - nequi;
                if (cash < 0) {
                  return false;
                }
                if (cash === 0) {
                  return lines.some(item => item.paymentMethodId !== nequiMethodId)
                    ? today.remove(productId, cashMethodId)
                    : false;
                }
                return lines.some(item => item.paymentMethodId !== nequiMethodId)
                  ? today.setQuantity(productId, cash, cashMethodId)
                  : today.add(productId, cash);
              }}
              onDelete={productId => today.remove(productId)}
            />
          ) : null}
          <RetailTotals
            sold={group?.total ?? 0}
            cash={cashMethodId ? group?.byMethod[cashMethodId] ?? 0 : 0}
            nequi={nequiMethodId ? group?.byMethod[nequiMethodId] ?? 0 : 0}
            profit={group?.profit ?? 0}
            products={new Set(items.map(item => item.productId)).size}
            units={items.reduce((sum, item) => sum + item.quantity, 0)}
          />
        </>
      ) : null}
    </div>
  );
}

function nequiQuantity(items: RetailDayItem[], productId: string, nequiMethodId?: string): number {
  if (!nequiMethodId) {
    return 0;
  }
  return items
    .filter(item => item.productId === productId && item.paymentMethodId === nequiMethodId)
    .reduce((sum, item) => sum + item.quantity, 0);
}

function mergedRetailLines(items: RetailDayItem[]): RetailDayItem[] {
  const rows = new Map<string, RetailDayItem>();
  for (const item of items) {
    const current = rows.get(item.productId);
    if (!current) {
      rows.set(item.productId, { ...item });
      continue;
    }
    rows.set(item.productId, {
      ...current,
      quantity: current.quantity + item.quantity,
      totalPrice: current.totalPrice + item.totalPrice,
      profit: current.profit + item.profit,
      hasCost: current.hasCost && item.hasCost
    });
  }
  return [...rows.values()];
}

function byProductCode(left: RetailDayItem, right: RetailDayItem): number {
  return left.productCode.localeCompare(right.productCode, 'es', { numeric: true });
}

function orderedRetailLines(items: RetailDayItem[], recentIds: string[]): RetailDayItem[] {
  const merged = mergedRetailLines(items);
  const recent = new Set(recentIds);
  const stable = merged.filter(item => !recent.has(item.productId)).sort(byProductCode);
  const touched = recentIds
    .map(id => merged.find(item => item.productId === id))
    .filter((item): item is RetailDayItem => item !== undefined);
  return [...touched, ...stable];
}
