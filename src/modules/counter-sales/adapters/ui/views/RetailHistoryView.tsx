import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { counterTodayPath } from '@/modules/counter-sales/adapters/ui/counterPaths';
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
  const [reviewError, setReviewError] = useState<string | null>(null);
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

  const items = (pageData?.items ?? []).filter(item => item.totalAmount > 0);
  const chosen = items.filter(item => selected.includes(item.businessDate));
  const sold = chosen.reduce((sum, item) => sum + item.totalAmount, 0);
  const profit = chosen.reduce((sum, item) => sum + item.totalProfit, 0);
  const cash = chosen.reduce((sum, item) => sum + item.cashAmount, 0);
  const nequi = chosen.reduce((sum, item) => sum + item.nequiAmount, 0);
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
    setReviewError(null);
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
      setReviewError(caught instanceof RetailInvalidError && caught.code === 'BUSINESS_DAY_ALREADY_REVIEWED' ? t('retailAlreadyReviewed') : t('retailSaveFailed'));
      setPageData(await listDays.execute(status, page, pageSize).catch(() => pageData));
    } finally {
      setBusy(false);
    }
  }

  const selectionLabel = `${chosen.length} ${chosen.length === 1 ? t('retailSelectedOne') : t('retailSelectedDays')}`;

  return (
    <div className="retail-history">
      {error ? <ScreenToast tone="error" title={t('toastError')} message={error} onDone={() => undefined} /> : null}
      {reviewError ? <ScreenToast tone="error" title={t('toastError')} message={reviewError} onDone={() => setReviewError(null)} /> : null}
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
        {loading ? <StatusMessage tone="info">{t('retailHistoryLoading')}</StatusMessage> : null}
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
                  <small>{when}</small>
                  {status === 'REVIEWED' ? (
                    <span className="retail-review-block">
                      {item.reviewedAt ? (
                        <small className="retail-review-when">
                          {new Date(item.reviewedAt).toLocaleString(locale === 'en' ? 'en' : 'es-CO', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </small>
                      ) : null}
                      {item.reviewedByName ? (
                        <small className="retail-review-who" title={`${t('retailReviewedBy')} ${item.reviewedByName}`}>
                          {item.reviewedByName}
                        </small>
                      ) : null}
                    </span>
                  ) : null}
                </span>
                <DayFigures
                  sold={item.totalAmount}
                  profit={item.totalProfit}
                  cash={item.cashAmount}
                  nequi={item.nequiAmount}
                  soldLabel={t('retailSoldShort')}
                  profitLabel={t('retailProfitShort')}
                  cashLabel={t('retailCash')}
                  nequiLabel={t('retailNequi')}
                />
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
                ) : item.editable ? (
                  <Link className="retail-history-row is-reviewed" to={counterTodayPath('RETAIL', item.businessDate)}>
                    {body}
                    <span className="retail-history-edit">{t('retailEditClosing')}</span>
                  </Link>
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
          <DayFigures
            sold={sold}
            profit={profit}
            cash={cash}
            nequi={nequi}
            soldLabel={t('retailTotalSold')}
            profitLabel={t('retailTotalProfit')}
            cashLabel={t('retailCash')}
            nequiLabel={t('retailNequi')}
          />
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
            <div className="is-sold">
              <dt>{t('retailTotalSold')}</dt>
              <dd>{formatCurrency(sold)}</dd>
            </div>
            <div className="is-profit">
              <dt>{t('retailTotalProfit')}</dt>
              <dd>{formatCurrency(profit)}</dd>
            </div>
            <div className="is-cash">
              <dt>{t('retailCash')}</dt>
              <dd>{formatCurrency(cash)}</dd>
            </div>
            <div className="is-nequi">
              <dt>{t('retailNequi')}</dt>
              <dd>{formatCurrency(nequi)}</dd>
            </div>
          </dl>
        </ConfirmDialog>
      ) : null}
      {toast ? <ScreenToast tone="success" title={t('toastOk')} message={toast} onDone={() => setToast(null)} /> : null}
    </div>
  );
}

function DayFigures({
  sold,
  profit,
  cash,
  nequi,
  soldLabel,
  profitLabel,
  cashLabel,
  nequiLabel
}: {
  sold: number;
  profit: number;
  cash: number;
  nequi: number;
  soldLabel: string;
  profitLabel: string;
  cashLabel: string;
  nequiLabel: string;
}) {
  return (
    <span className="retail-history-figures">
      <span className="retail-history-metric is-sold">
        <small>{soldLabel}</small>
        <strong>{formatCurrency(sold)}</strong>
      </span>
      <span className="retail-history-metric is-profit">
        <small>{profitLabel}</small>
        <strong>{formatCurrency(profit)}</strong>
      </span>
      <span className="retail-history-metric is-cash">
        <small>{cashLabel}</small>
        <strong>{formatCurrency(cash)}</strong>
      </span>
      <span className="retail-history-metric is-nequi">
        <small>{nequiLabel}</small>
        <strong>{formatCurrency(nequi)}</strong>
      </span>
    </span>
  );
}

function formatHeading(iso: string, locale: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'en' ? 'en' : 'es-CO', { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(year, (month ?? 1) - 1, day)
  );
}
