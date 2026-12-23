import { ChevronDown } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RecordClosingCashUseCase } from '@/modules/accounting/application/use-cases/recordClosingCash.useCase';
import type { RecordClosingTillUseCase } from '@/modules/accounting/application/use-cases/recordClosingTill.useCase';
import { useClosingCash } from '@/modules/accounting/adapters/ui/hooks/useClosingCash';
import { cashComplete, cashError, showsCashStatus } from '@/modules/accounting/domain/cashError';
import { methodTotal } from '@/modules/accounting/domain/monthRange';
import type { AccountingClosing, AccountingClosingDay } from '@/modules/accounting/domain/models/accounting';
import { formatCurrency, formatPesosAmount, formatPesosInput, parsePesosInput } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenToast } from '@/shared/ui/ScreenToast';

export function ClosingRow({
  closing,
  open,
  layout,
  onToggle,
  recordCash,
  recordTill,
  onSaved
}: {
  closing: AccountingClosing;
  open: boolean;
  layout: 'card' | 'table';
  onToggle: () => void;
  recordCash: RecordClosingCashUseCase;
  recordTill: RecordClosingTillUseCase;
  onSaved: () => Promise<void>;
}) {
  const { t } = useLocale();
  const cash = useClosingCash(recordCash, recordTill);
  const recorded = closing.cash;
  const blocked = closing.cashStatus === 'BLOCKED';
  const tracked = closing.cashStatus !== 'NOT_TRACKED';
  const editable = tracked && !blocked && (closing.cashStatus === 'PENDING' || closing.cashEditable);
  const grouped = closing.days.length > 1;
  const cashSold = methodTotal(closing.byMethod, 'CASH');
  const nequi = methodTotal(closing.byMethod, 'NEQUI');
  const opening = recorded?.openingBalance ?? closing.suggestedOpening ?? 0;
  const [counted, setCounted] = useState(recorded ? formatPesosAmount(recorded.countedCash) : '');
  const [saved, setSaved] = useState(recorded ? formatPesosAmount(recorded.savedCash) : '');
  const [till, setTill] = useState(closing.tillBalance == null ? '' : formatPesosAmount(closing.tillBalance));
  const [toast, setToast] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    setCounted(closing.cash ? formatPesosAmount(closing.cash.countedCash) : '');
    setSaved(closing.cash ? formatPesosAmount(closing.cash.savedCash) : '');
    setTill(closing.tillBalance == null ? '' : formatPesosAmount(closing.tillBalance));
  }, [closing.id, closing.cash, closing.cashStatus, closing.tillBalance]);

  const countedValue = parsePesosInput(counted);
  const savedValue = parsePesosInput(saved);
  const tillValue = parsePesosInput(till);
  const complete = tracked
    ? cashComplete(countedValue, savedValue, tillValue) && (savedValue ?? 0) <= (countedValue ?? 0)
    : tillValue !== null && tillValue >= 0;
  const liveError =
    tracked && countedValue !== null && savedValue !== null && countedValue >= 0 && savedValue >= 0 && savedValue <= countedValue
      ? cashError(opening, cashSold, closing.expensesTotal, savedValue, countedValue)
      : null;

  async function saveOnBlur() {
    if (cash.saving) {
      return;
    }
    if (tillValue !== null && tillValue < 0) {
      setToast({ tone: 'error', message: t('INVALID_CASH_AMOUNT') });
      return;
    }
    const cashReady = editable && countedValue !== null && savedValue !== null && tillValue !== null;
    if (cashReady && (countedValue < 0 || savedValue < 0 || savedValue > countedValue)) {
      setToast({ tone: 'error', message: t('INVALID_CASH_AMOUNT') });
      return;
    }
    const cashChanged =
      cashReady && !(recorded && recorded.countedCash === countedValue && recorded.savedCash === savedValue);
    const tillChanged = tillValue !== null && closing.tillBalance !== tillValue;
    if (!cashChanged && !tillChanged) {
      return;
    }

    if (cashChanged && countedValue !== null && savedValue !== null) {
      const ok = await cash.save(closing.id, {
        openingBalance: opening,
        countedCash: countedValue,
        savedCash: savedValue,
        ...(tillValue !== null ? { tillBalance: tillValue } : {})
      });
      if (ok) {
        setToast({ tone: 'success', message: t('accountingCashSaved') });
        await onSaved();
        return;
      }
      setToast({ tone: 'error', message: t(cash.error ?? 'accountingLoadFailed') });
      return;
    }
    if (tillChanged && tillValue !== null) {
      const ok = await cash.saveTill(closing.id, { tillBalance: tillValue });
      if (ok) {
        setToast({ tone: 'success', message: t('accountingTillSaved') });
        await onSaved();
        return;
      }
      setToast({ tone: 'error', message: t(cash.error ?? 'accountingLoadFailed') });
    }
  }

  const countedField = cashField({
    label: t('accountingCounted'),
    value: counted,
    editable,
    disabled: cash.saving,
    onChange: setCounted,
    onCommit: () => void saveOnBlur()
  });
  const savedField = cashField({
    label: t('accountingSaved'),
    value: saved,
    editable,
    disabled: cash.saving,
    onChange: setSaved,
    onCommit: () => void saveOnBlur()
  });
  const tillField = cashField({
    label: t('accountingBalance'),
    value: till,
    editable: true,
    disabled: cash.saving,
    onChange: setTill,
    onCommit: () => void saveOnBlur()
  });
  const errorText = liveError === null ? '—' : formatCurrency(liveError);
  const statusTracked = showsCashStatus(closing.lastDate);
  const statusText = !statusTracked ? '—' : complete ? t('accountingComplete') : t('accountingIncomplete');

  const notice = toast ? (
    <ScreenToast
      tone={toast.tone}
      title={toast.tone === 'success' ? t('toastOk') : t('toastError')}
      message={toast.message}
      onDone={() => setToast(null)}
    />
  ) : cash.error ? (
    <ScreenToast tone="error" title={t('toastError')} message={t(cash.error)} onDone={() => cash.clearError()} />
  ) : null;

  if (layout === 'table') {
    return (
      <>
        <tr
          className={`closing-table-row is-${closing.cashStatus.toLowerCase()}${statusTracked ? (complete ? ' is-complete' : ' is-incomplete') : ''}`}
        >
          <td>
            {grouped ? (
              <button className="closing-toggle" type="button" aria-expanded={open} onClick={onToggle}>
                <ChevronDown aria-hidden="true" strokeWidth={1.8} />
                <span>{closingLabel(closing)}</span>
              </button>
            ) : (
              <span className="closing-date">{closingLabel(closing)}</span>
            )}
          </td>
          <td>{formatCurrency(closing.sold)}</td>
          <td>{formatCurrency(cashSold)}</td>
          <td>{formatCurrency(nequi)}</td>
          <td>{formatCurrency(closing.expensesTotal)}</td>
          <td>{countedField}</td>
          <td>{savedField}</td>
          <td>{tillField}</td>
          <td className={liveError !== null && liveError !== 0 ? 'is-short' : undefined}>{errorText}</td>
          <td>
            <span className={`closing-status ${!statusTracked ? '' : complete ? 'is-complete' : 'is-incomplete'}`}>
              {statusText}
            </span>
            {blocked ? <small className="closing-blocked">{t('accountingBlocked')}</small> : null}
          </td>
        </tr>
        {grouped && open
          ? closing.days.map(day => <DayTableRow key={day.date} day={day} status={closing.cashStatus} />)
          : null}
        {notice}
      </>
    );
  }

  return (
    <article className={`closing-row is-${closing.cashStatus.toLowerCase()}`}>
      {grouped ? (
        <button className="closing-toggle" type="button" aria-expanded={open} onClick={onToggle}>
          <span>{closingLabel(closing)}</span>
          <span>{formatCurrency(closing.sold)}</span>
        </button>
      ) : (
        <div className="closing-toggle">
          <span>{closingLabel(closing)}</span>
          <span>{formatCurrency(closing.sold)}</span>
        </div>
      )}
      <dl className="closing-figures">
        <div>
          <dt>{t('accountingSold')}</dt>
          <dd>{formatCurrency(closing.sold)}</dd>
        </div>
        <div>
          <dt>{t('accountingCashSoldDay')}</dt>
          <dd>{formatCurrency(cashSold)}</dd>
        </div>
        <div>
          <dt>{t('accountingNequi')}</dt>
          <dd>{formatCurrency(nequi)}</dd>
        </div>
        <div>
          <dt>{t('accountingExpenses')}</dt>
          <dd>{formatCurrency(closing.expensesTotal)}</dd>
        </div>
        <div>
          <dt>{t('accountingCounted')}</dt>
          <dd>{countedField}</dd>
        </div>
        <div>
          <dt>{t('accountingSaved')}</dt>
          <dd>{savedField}</dd>
        </div>
        <div>
          <dt>{t('accountingBalance')}</dt>
          <dd>{tillField}</dd>
        </div>
        <div>
          <dt>{t('accountingDifference')}</dt>
          <dd className={liveError !== null && liveError !== 0 ? 'is-short' : undefined}>{errorText}</dd>
        </div>
        <div>
          <dt>{t('accountingCashColumn')}</dt>
          <dd>{statusText}</dd>
        </div>
      </dl>
      {blocked ? <p className="closing-blocked">{t('accountingBlocked')}</p> : null}
      {grouped && open
        ? closing.days.map(day => (
            <div className="closing-day" key={day.date}>
              <b>{formatDay(day.date)}</b>
              <ClosingFigures
                sold={day.sold}
                cashSold={methodTotal(day.byMethod, 'CASH')}
                nequi={methodTotal(day.byMethod, 'NEQUI')}
                expenses={day.expensesTotal}
              />
            </div>
          ))
        : null}
      {notice}
    </article>
  );
}

function cashField({
  label,
  value,
  editable,
  disabled,
  onChange,
  onCommit
}: {
  label: string;
  value: string;
  editable: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
  onCommit: () => void;
}) {
  if (!editable) {
    return <span>{value === '' ? '—' : value}</span>;
  }
  return (
    <input
      className="money-input closing-cash-input"
      inputMode="decimal"
      autoComplete="off"
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={event => onChange(formatPesosInput(event.target.value))}
      onBlur={onCommit}
    />
  );
}

function DayTableRow({ day, status }: { day: AccountingClosingDay; status: AccountingClosing['cashStatus'] }) {
  return (
    <tr className={`closing-day-row is-${status.toLowerCase()}`}>
      <td>{formatDay(day.date)}</td>
      <td>{formatCurrency(day.sold)}</td>
      <td>{formatCurrency(methodTotal(day.byMethod, 'CASH'))}</td>
      <td>{formatCurrency(methodTotal(day.byMethod, 'NEQUI'))}</td>
      <td>{formatCurrency(day.expensesTotal)}</td>
      <td>
        <span className="closing-cash-empty">—</span>
      </td>
      <td>
        <span className="closing-cash-empty">—</span>
      </td>
      <td>
        <span className="closing-cash-empty">—</span>
      </td>
      <td>
        <span className="closing-cash-empty">—</span>
      </td>
      <td>
        <span className="closing-cash-empty">—</span>
      </td>
    </tr>
  );
}

function ClosingFigures({
  sold,
  cashSold,
  nequi,
  expenses
}: {
  sold: number;
  cashSold: number;
  nequi: number;
  expenses: number;
}) {
  const { t } = useLocale();
  return (
    <dl className="closing-figures">
      <div>
        <dt>{t('accountingSold')}</dt>
        <dd>{formatCurrency(sold)}</dd>
      </div>
      <div>
        <dt>{t('accountingCashSoldDay')}</dt>
        <dd>{formatCurrency(cashSold)}</dd>
      </div>
      <div>
        <dt>{t('accountingNequi')}</dt>
        <dd>{formatCurrency(nequi)}</dd>
      </div>
      <div>
        <dt>{t('accountingExpenses')}</dt>
        <dd>{formatCurrency(expenses)}</dd>
      </div>
    </dl>
  );
}

function closingLabel(closing: AccountingClosing): string {
  if (closing.firstDate === closing.lastDate) return formatDay(closing.firstDate);
  return `${formatDay(closing.firstDate)} – ${formatDay(closing.lastDate)}`;
}

function formatDay(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}-${month}-${year}`;
}
