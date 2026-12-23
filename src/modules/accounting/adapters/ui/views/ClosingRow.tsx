import { ChevronDown, Eye, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { RecordClosingCashUseCase } from '@/modules/accounting/application/use-cases/recordClosingCash.useCase';
import { useClosingCash } from '@/modules/accounting/adapters/ui/hooks/useClosingCash';
import { ClosingCashDialog } from '@/modules/accounting/adapters/ui/views/ClosingCashDialog';
import { methodTotal } from '@/modules/accounting/domain/monthRange';
import type { AccountingClosing, AccountingClosingDay } from '@/modules/accounting/domain/models/accounting';
import { formatCurrency, formatPesosAmount, parsePesosInput } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';

export function ClosingRow({
  closing,
  open,
  layout,
  onToggle,
  recordCash,
  onSaved,
  cashRequested = false,
  onCashRequest
}: {
  closing: AccountingClosing;
  open: boolean;
  layout: 'card' | 'table';
  onToggle: () => void;
  recordCash: RecordClosingCashUseCase;
  onSaved: () => Promise<void>;
  cashRequested?: boolean;
  onCashRequest?: (id: string | null) => void;
}) {
  const { t, locale } = useLocale();
  const cash = useClosingCash(recordCash);
  const [opening, setOpening] = useState(closing.suggestedOpening == null ? '' : formatPesosAmount(closing.suggestedOpening));
  const [counted, setCounted] = useState('');
  const [saved, setSaved] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const grouped = closing.days.length > 1;

  useEffect(() => {
    setOpening(
      closing.cash
        ? formatPesosAmount(closing.cash.openingBalance)
        : closing.suggestedOpening == null
          ? ''
          : formatPesosAmount(closing.suggestedOpening)
    );
    setCounted(closing.cash && closing.cashEditable ? formatPesosAmount(closing.cash.countedCash) : '');
    setSaved(closing.cash && closing.cashEditable ? formatPesosAmount(closing.cash.savedCash) : '');
    setFormError(null);
  }, [closing.id, closing.suggestedOpening, closing.cashStatus, closing.cash, closing.cashEditable]);

  useEffect(() => {
    if (cashRequested) {
      setCashOpen(true);
    }
  }, [cashRequested]);

  const cashSold = methodTotal(closing.byMethod, 'CASH');
  const nequi = methodTotal(closing.byMethod, 'NEQUI');
  const recorded = closing.cash;
  const blocked = closing.cashStatus === 'BLOCKED';
  const tracked = closing.cashStatus !== 'NOT_TRACKED';
  const correcting = Boolean(recorded) && closing.cashEditable;

  async function confirmSave() {
    const draft = cashDraft(opening, counted, saved);
    if (!draft) {
      setFormError(t('accountingCashIncomplete'));
      setConfirming(false);
      return;
    }
    const ok = await cash.save(closing.id, draft);
    if (ok) {
      setConfirming(false);
      setCashOpen(false);
      await onSaved();
    }
  }

  const cashButton = tracked || blocked ? (
    <button
      className={`btn closing-cash-open${recorded ? ' is-view' : ' is-record'}`}
      type="button"
      onClick={() => {
        setCashOpen(true);
        onCashRequest?.(closing.id);
      }}
    >
      {recorded && !correcting ? <Eye aria-hidden="true" strokeWidth={1.8} /> : <Wallet aria-hidden="true" strokeWidth={1.8} />}
      <span>{correcting ? t('accountingCorrectCash') : recorded ? t('accountingViewCash') : t('accountingRecordCash')}</span>
    </button>
  ) : null;

  const cashDialog = cashOpen ? (
    <ClosingCashDialog
      closing={closing}
      opening={opening}
      counted={counted}
      saved={saved}
      busy={cash.saving || confirming}
      error={formError ?? (cash.error && !confirming ? t(cash.error) : null)}
      onOpening={value => {
        setOpening(value);
        setFormError(null);
      }}
      onCounted={value => {
        setCounted(value);
        setFormError(null);
      }}
      onSaved={value => {
        setSaved(value);
        setFormError(null);
      }}
      onClose={() => {
        if (!cash.saving && !confirming) {
          setCashOpen(false);
          setFormError(null);
          cash.clearError();
          onCashRequest?.(null);
        }
      }}
      onSave={() => {
        if (!cashDraft(opening, counted, saved)) {
          setFormError(t('accountingCashIncomplete'));
          return;
        }
        setConfirming(true);
      }}
    />
  ) : null;

  const confirm = confirming ? (
    <ConfirmDialog
      title={t('accountingSaveCash')}
      message={t('accountingConfirmCash')}
      confirmLabel={t('confirmAction')}
      cancelLabel={t('cancelAction')}
      busy={cash.saving}
      error={cash.error ? t(cash.error) : null}
      onConfirm={() => void confirmSave()}
      onCancel={() => {
        if (!cash.saving) {
          setConfirming(false);
          cash.clearError();
        }
      }}
    />
  ) : null;

  if (layout === 'table') {
    return (
      <>
        <tr className={`closing-table-row is-${closing.cashStatus.toLowerCase()}`}>
          <td>
            {grouped ? (
              <button className="closing-toggle" type="button" aria-expanded={open} onClick={onToggle}>
                <ChevronDown aria-hidden="true" strokeWidth={1.8} />
                <span>{closingLabel(closing, locale)}</span>
              </button>
            ) : (
              <span className="closing-date">{closingLabel(closing, locale)}</span>
            )}
          </td>
          <td>{formatCurrency(closing.sold)}</td>
          <td>{formatCurrency(cashSold)}</td>
          <td>{formatCurrency(nequi)}</td>
          <td>{formatCurrency(closing.expensesTotal)}</td>
          <td>{formatCurrency(closing.profit)}</td>
          <td>{cashButton ?? <span className="closing-cash-empty">—</span>}</td>
        </tr>
        {grouped && open
          ? closing.days.map(day => <DayTableRow key={day.date} day={day} status={closing.cashStatus} />)
          : null}
        {cashDialog}
        {confirm}
      </>
    );
  }

  return (
    <article className={`closing-row is-${closing.cashStatus.toLowerCase()}`}>
      {grouped ? (
        <button className="closing-toggle" type="button" aria-expanded={open} onClick={onToggle}>
          <span>{closingLabel(closing, locale)}</span>
          <span>{formatCurrency(closing.sold)}</span>
        </button>
      ) : (
        <div className="closing-toggle">
          <span>{closingLabel(closing, locale)}</span>
          <span>{formatCurrency(closing.sold)}</span>
        </div>
      )}
      <ClosingFigures
        sold={closing.sold}
        cashSold={cashSold}
        nequi={nequi}
        expenses={closing.expensesTotal}
        profit={closing.profit}
      />
      {grouped && open
        ? closing.days.map(day => (
            <div className="closing-day" key={day.date}>
              <b>{formatDay(day.date)}</b>
              <ClosingFigures
                sold={day.sold}
                cashSold={methodTotal(day.byMethod, 'CASH')}
                nequi={methodTotal(day.byMethod, 'NEQUI')}
                expenses={day.expensesTotal}
                profit={day.profit}
              />
            </div>
          ))
        : null}
      {cashButton}
      {cashDialog}
      {confirm}
    </article>
  );
}

function DayTableRow({
  day,
  status
}: {
  day: AccountingClosingDay;
  status: AccountingClosing['cashStatus'];
}) {
  return (
    <tr className={`closing-day-row is-${status.toLowerCase()}`}>
      <td>{formatDay(day.date)}</td>
      <td>{formatCurrency(day.sold)}</td>
      <td>{formatCurrency(methodTotal(day.byMethod, 'CASH'))}</td>
      <td>{formatCurrency(methodTotal(day.byMethod, 'NEQUI'))}</td>
      <td>{formatCurrency(day.expensesTotal)}</td>
      <td>{formatCurrency(day.profit)}</td>
      <td><span className="closing-cash-empty">—</span></td>
    </tr>
  );
}

function ClosingFigures({
  sold,
  cashSold,
  nequi,
  expenses,
  profit
}: {
  sold: number;
  cashSold: number;
  nequi: number;
  expenses: number;
  profit: number;
}) {
  const { t } = useLocale();
  return (
    <dl className="closing-figures">
      <div><dt>{t('accountingSold')}</dt><dd>{formatCurrency(sold)}</dd></div>
      <div><dt>{t('accountingCashSoldDay')}</dt><dd>{formatCurrency(cashSold)}</dd></div>
      <div><dt>{t('accountingNequi')}</dt><dd>{formatCurrency(nequi)}</dd></div>
      <div><dt>{t('accountingExpenses')}</dt><dd>{formatCurrency(expenses)}</dd></div>
      <div><dt>{t('accountingProfit')}</dt><dd>{formatCurrency(profit)}</dd></div>
    </dl>
  );
}

function cashDraft(opening: string, counted: string, saved: string) {
  const openingBalance = parsePesosInput(opening);
  const countedCash = parsePesosInput(counted);
  const savedCash = parsePesosInput(saved);
  if (openingBalance === null || countedCash === null || savedCash === null || openingBalance < 0 || countedCash < 0 || savedCash < 0) {
    return null;
  }
  return { openingBalance, countedCash, savedCash };
}

function closingLabel(closing: AccountingClosing, locale: string): string {
  const format = new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-CO', { day: 'numeric', month: 'short' });
  const first = parseDay(closing.firstDate);
  const last = parseDay(closing.lastDate);
  if (closing.firstDate === closing.lastDate) return formatDay(closing.firstDate);
  return `${format.format(first)} – ${format.format(last)}`;
}

function formatDay(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}-${month}-${year}`;
}

function parseDay(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day);
}
