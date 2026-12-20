import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { ListRetailDaysUseCase } from '@/modules/counter-sales/application/use-cases/listRetailDays.useCase';
import type { ReviewRetailDaysUseCase } from '@/modules/counter-sales/application/use-cases/reviewRetailDays.useCase';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import type { RetailDayPage, RetailDayStatus } from '@/modules/counter-sales/domain/models/retailDay';
import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Pager } from '@/shared/ui/Pager';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import './retail.css';

function bogotaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

function dayCount(from: string, today: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${today}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

export function RetailHistoryView({
  listDays,
  reviewDays
}: {
  listDays: ListRetailDaysUseCase;
  reviewDays: ReviewRetailDaysUseCase;
}) {
  const { t, locale } = useLocale();
  const [params, setParams] = useSearchParams();
  const status: RetailDayStatus = params.get('status') === 'REVIEWED' ? 'REVIEWED' : 'UNREVIEWED';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const pageSize = [10, 20, 30, 40, 50].includes(Number(params.get('pageSize'))) ? Number(params.get('pageSize')) : 10;
  const [pageData, setPageData] = useState<RetailDayPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [otherTotal, setOtherTotal] = useState(0);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const today = bogotaToday();

  function writeParams(next: { status?: RetailDayStatus; page?: number; pageSize?: number }) {
    const query = new URLSearchParams(params);
    query.set('status', next.status ?? status);
    query.set('page', String(next.page ?? page));
    query.set('pageSize', String(next.pageSize ?? pageSize));
    setSelected([]);
    setParams(query);
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const other: RetailDayStatus = status === 'REVIEWED' ? 'UNREVIEWED' : 'REVIEWED';
    void Promise.all([listDays.execute(status, page, pageSize), listDays.execute(other, 1, 1)]).then(
      ([found, opposite]) => {
        if (!cancelled) {
          setPageData(found);
          setOtherTotal(opposite.total);
          setLoading(false);
        }
      },
      () => {
        if (!cancelled) {
          setPageData(null);
          setOtherTotal(0);
          setError(t('retailHistoryFailed'));
          setLoading(false);
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [listDays, page, pageSize, status, t]);

  const items = pageData?.items ?? [];
  const chosen = items.filter(item => selected.includes(item.businessDate));
  const sold = chosen.reduce((sum, item) => sum + item.totalAmount, 0);
  const profit = chosen.reduce((sum, item) => sum + item.totalProfit, 0);
  const selectionMethods = chosen.reduce<RetailDayPage['items'][number]['byMethod']>((methods, item) => {
    for (const method of item.byMethod) {
      const current = methods.find(entry => entry.paymentMethodId === method.paymentMethodId);
      if (current) {
        current.total += method.total;
      } else {
        methods.push({ ...method });
      }
    }
    return methods;
  }, []);
  const allSelected = items.length > 0 && items.every(item => selected.includes(item.businessDate));
  const someSelected = items.some(item => selected.includes(item.businessDate));
  const pendingTotal = status === 'UNREVIEWED' ? (pageData?.total ?? 0) : otherTotal;
  const reviewedTotal = status === 'REVIEWED' ? (pageData?.total ?? 0) : otherTotal;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = !allSelected && someSelected;
    }
  }, [allSelected, someSelected]);

  async function closeTill() {
    setBusy(true);
    setError(null);
    try {
      await reviewDays.execute(selected);
      const count = selected.length;
      setToast(`${count} ${t('retailDaysReviewed')}`);
      setConfirming(false);
      setSelected([]);
      const nextPage = items.length === count && page > 1 ? page - 1 : page;
      writeParams({ page: nextPage });
      setPageData(await listDays.execute(status, nextPage, pageSize));
    } catch (caught) {
      setConfirming(false);
      setError(caught instanceof RetailInvalidError && caught.code === 'BUSINESS_DAY_ALREADY_REVIEWED' ? t('retailAlreadyReviewed') : t('retailSaveFailed'));
      setPageData(await listDays.execute(status, page, pageSize).catch(() => pageData));
    } finally {
      setBusy(false);
    }
  }

  const selectionLabel = `${chosen.length} ${chosen.length === 1 ? t('retailSelectedOne') : t('retailSelectedDays')}`;

  return (
    <div className="retail-history">
      {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}
      <div className="retail-past">
        <div className="retail-status-switch" role="tablist" aria-label={t('retailHistory')}>
          <button type="button" role="tab" aria-selected={status === 'UNREVIEWED'} className={status === 'UNREVIEWED' ? 'is-active' : undefined} onClick={() => writeParams({ status: 'UNREVIEWED', page: 1 })}>
            {t('retailUnreviewed')}
            <span aria-hidden="true">{pendingTotal}</span>
          </button>
          <button type="button" role="tab" aria-selected={status === 'REVIEWED'} className={status === 'REVIEWED' ? 'is-active' : undefined} onClick={() => writeParams({ status: 'REVIEWED', page: 1 })}>
            {t('retailReviewed')}
            <span aria-hidden="true">{reviewedTotal}</span>
          </button>
        </div>
        {loading ? <StatusMessage tone="info">{t('retailLoading')}</StatusMessage> : null}
        {status === 'UNREVIEWED' && !loading && !error ? (
          <div className="retail-bulkbar">
            <label className="retail-select-page">
              <input
                ref={selectAllRef}
                type="checkbox"
                checked={allSelected}
                disabled={items.length === 0}
                onChange={() => setSelected(allSelected ? [] : items.map(item => item.businessDate))}
              />
              {t('retailSelectPage')}
            </label>
          </div>
        ) : null}
        {!loading && items.length === 0 && !error ? (
          <div className="retail-empty">
            <h3>{status === 'REVIEWED' ? t('retailReviewedEmptyTitle') : t('retailHistoryEmptyTitle')}</h3>
            <p>{status === 'REVIEWED' ? t('retailReviewedEmpty') : t('retailHistoryEmpty')}</p>
          </div>
        ) : null}
        <ul className="retail-history-list">
          {items.map(item => {
            const ago = dayCount(item.businessDate, today);
            const when = ago === 0 ? t('retailDate') : ago === 1 ? t('retailAgoOne') : `${t('retailAgo')} ${ago} ${t('retailDays')}`.trim();
            const checked = selected.includes(item.businessDate);
            const body = (
              <>
                <span className="retail-history-when">
                  <strong>
                    {ago === 0 ? `${t('retailDate')} · ` : ''}
                    {formatHeading(item.businessDate, locale)}
                  </strong>
                  <small className="retail-when-profit-label">{t('retailProfitShort')}</small>
                  <small>{when}</small>
                  <strong className="retail-when-profit">{formatCurrency(item.totalProfit)}</strong>
                </span>
                {status === 'REVIEWED' ? (
                  <span className="retail-review-block">
                    {item.reviewedByName ? (
                      <span className="retail-review-meta">
                        <small>{t('retailReviewedBy')}</small>
                        <strong>{item.reviewedByName}</strong>
                      </span>
                    ) : null}
                    {item.reviewedAt ? (
                      <span className="retail-review-meta">
                        <small>{t('retailReviewedAt')}</small>
                        <strong>{new Date(item.reviewedAt).toLocaleString(locale === 'en' ? 'en' : 'es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</strong>
                      </span>
                    ) : null}
                  </span>
                ) : null}
                <span className="retail-history-figures">
                  <span className="retail-history-metric is-profit">
                    <small>{t('retailProfitShort')}</small>
                    <strong>{formatCurrency(item.totalProfit)}</strong>
                  </span>
                  <span className="retail-history-metric is-sold">
                    <small>{t('retailSoldShort')}</small>
                    <strong>{formatCurrency(item.totalAmount)}</strong>
                  </span>
                  {item.byMethod.length > 0 ? <span className="retail-split-op" aria-hidden="true">=</span> : null}
                  {item.byMethod.map((method, index) => (
                    <span key={method.paymentMethodId} className="retail-method-chunk">
                      {index > 0 ? <span className="retail-split-op" aria-hidden="true">+</span> : null}
                      <span className={method.code === 'NEQUI' ? 'retail-history-metric is-nequi' : 'retail-history-metric is-cash'}>
                        <small>{method.name}</small>
                        <strong>{formatCurrency(method.total)}</strong>
                      </span>
                    </span>
                  ))}
                </span>
              </>
            );
            return (
              <li key={item.businessDate}>
                {status === 'UNREVIEWED' ? (
                  <label className={checked ? 'is-picked' : undefined}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setSelected(current => (checked ? current.filter(date => date !== item.businessDate) : [...current, item.businessDate]))}
                    />
                    {body}
                  </label>
                ) : (
                  <div className="retail-history-row is-reviewed">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
        {pageData ? (
          <Pager
            page={pageData.page}
            pageSize={pageData.pageSize}
            total={pageData.total}
            onPage={next => writeParams({ page: next })}
            onPageSize={size => writeParams({ page: 1, pageSize: size })}
          />
        ) : null}
      </div>
      {status === 'UNREVIEWED' && chosen.length > 0 ? (
        <div className="retail-history-bar">
          <span className="retail-history-info">{selectionLabel}</span>
          <span className="retail-history-figures">
            <span className="retail-history-metric is-profit">
              <small>{t('retailTotalProfit')}</small>
              <strong>{formatCurrency(profit)}</strong>
            </span>
            <span className="retail-history-metric is-sold">
              <small>{t('retailTotalSold')}</small>
              <strong>{formatCurrency(sold)}</strong>
            </span>
            {selectionMethods.length > 0 ? <span className="retail-split-op" aria-hidden="true">=</span> : null}
            {selectionMethods.map((method, index) => (
              <span key={method.paymentMethodId} className="retail-method-chunk">
                {index > 0 ? <span className="retail-split-op" aria-hidden="true">+</span> : null}
                <span className={method.code === 'NEQUI' ? 'retail-history-metric is-nequi' : 'retail-history-metric is-cash'}>
                  <small>{method.name}</small>
                  <strong>{formatCurrency(method.total)}</strong>
                </span>
              </span>
            ))}
          </span>
          <button className="btn" type="button" onClick={() => setConfirming(true)}>
            {t('retailConfirm')} ({chosen.length})
          </button>
        </div>
      ) : null}
      {confirming ? (
        <ConfirmDialog
          title={t('retailCloseTillTitle')}
          confirmLabel={t('retailCloseTill')}
          closeLabel={t('close')}
          hideCancel
          alignEnd
          busy={busy}
          onConfirm={() => void closeTill()}
          onCancel={() => setConfirming(false)}
        >
          <dl className="review-confirm">
            <div className="is-profit">
              <dt>{t('retailTotalProfit')}</dt>
              <dd>{formatCurrency(profit)}</dd>
            </div>
            <div className="is-sold">
              <dt>{t('retailTotalSold')}</dt>
              <dd>{formatCurrency(sold)}</dd>
            </div>
          </dl>
        </ConfirmDialog>
      ) : null}
      {toast ? <ScreenToast tone="success" title={t('toastOk')} message={toast} onDone={() => setToast(null)} /> : null}
    </div>
  );
}

function formatHeading(iso: string, locale: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'es-CO', { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(year, (month ?? 1) - 1, day)
  );
}
