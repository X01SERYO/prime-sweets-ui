import type { AddRetailItemUseCase } from '@/modules/counter-sales/application/use-cases/addRetailItem.useCase';
import type { GetTodayRetailDayUseCase } from '@/modules/counter-sales/application/use-cases/getTodayRetailDay.useCase';
import type { RemoveRetailItemUseCase } from '@/modules/counter-sales/application/use-cases/removeRetailItem.useCase';
import type { SearchRetailProductsUseCase } from '@/modules/counter-sales/application/use-cases/searchRetailProducts.useCase';
import type { SetRetailItemQuantityUseCase } from '@/modules/counter-sales/application/use-cases/setRetailItemQuantity.useCase';
import { useRetailToday } from '@/modules/counter-sales/adapters/ui/hooks/useRetailToday';
import { removedToast } from '@/modules/counter-sales/adapters/ui/removedToast';
import { RetailLines } from '@/modules/counter-sales/adapters/ui/views/RetailLines';
import type { CounterSaleType, RetailDayItem } from '@/modules/counter-sales/domain/models/retailDay';
import type { ListPaymentMethodsUseCase } from '@/modules/sales/application/use-cases/listPaymentMethods.useCase';
import type { PaymentMethodModel } from '@/modules/sales/application/ports/paymentMethod.port';
import { RetailProductPicker } from '@/modules/counter-sales/adapters/ui/views/RetailProductPicker';
import { RetailTotals } from '@/modules/counter-sales/adapters/ui/views/RetailTotals';
import { NewSaleMenu } from '@/modules/counter-sales/adapters/ui/views/NewSaleMenu';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router';
import { counterDateOfSearch } from '@/modules/counter-sales/adapters/ui/counterPaths';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import './retail.css';

export function RetailTodayView({
  getToday,
  searchProducts,
  addItem,
  setQuantity,
  removeItem,
  listPaymentMethods,
  saleType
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
  const [params] = useSearchParams();
  const businessDate = counterDateOfSearch(params.toString());
  const today = useRetailToday(getToday, addItem, setQuantity, removeItem, saleType, businessDate);
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [methods, setMethods] = useState<PaymentMethodModel[]>([]);
  const day = today.day;

  useEffect(() => {
    setActionSlot(document.getElementById('retail-today-action'));
    void listPaymentMethods.execute().then(setMethods);
  }, [listPaymentMethods]);
  const closed = day !== null && !day.editable;
  const items = day ? day.items.filter(item => item.saleType === saleType) : [];
  const group = day?.groups[saleType];
  const totals = (group?.byMethod.length ? group.byMethod : methods.map(method => ({
    paymentMethodId: method.id,
    code: method.code,
    name: method.name,
    total: 0
  })));

  async function showRemoved(result: Awaited<ReturnType<typeof today.remove>>) {
    if (result !== false && result !== null && result.byMethod.length > 0) {
      const message = removedToast(result, locale === 'en' ? 'en' : 'es');
      if (message) {
        setToast(message);
      }
    }
    return result !== false;
  }

  return (
    <div className="retail-today">
      {today.loading && !day ? <StatusMessage tone="info">{t('retailLoading')}</StatusMessage> : null}
      {today.error ? <StatusMessage tone="error">{t(today.error)}</StatusMessage> : null}
      {today.notice ? (
        <StatusMessage tone="info">{t(today.notice)}</StatusMessage>
      ) : null}
      {today.actionError ? <ScreenToast tone="error" title={t('toastError')} message={t(today.actionError)} onDone={today.dismissActionError} /> : null}
      {toast ? <ScreenToast tone="info" message={toast} onDone={() => setToast(null)} /> : null}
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
              {day.status === 'REVIEWED' ? <p className="retail-closed-note">{t('retailLastClosingOpen')}</p> : null}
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
              onQuantity={async (productId, quantity) => showRemoved(await today.setQuantity(productId, quantity))}
              onDelete={async productId => showRemoved(await today.remove(productId))}
            />
          ) : null}
          <RetailTotals
            sold={group?.total ?? 0}
            methods={totals}
            profit={group?.profit ?? 0}
            products={new Set(items.map(item => item.productId)).size}
            units={items.reduce((sum, item) => sum + item.quantity, 0)}
          />
        </>
      ) : null}
    </div>
  );
}

function byProductCode(left: RetailDayItem, right: RetailDayItem): number {
  return left.productCode.localeCompare(right.productCode, 'es', { numeric: true });
}

function orderedRetailLines(items: RetailDayItem[], recentIds: string[]): RetailDayItem[] {
  const recent = new Set(recentIds);
  const stable = items.filter(item => !recent.has(item.productId)).sort(byProductCode);
  const touched = recentIds
    .map(id => items.find(item => item.productId === id))
    .filter((item): item is RetailDayItem => item !== undefined);
  return [...touched, ...stable];
}
