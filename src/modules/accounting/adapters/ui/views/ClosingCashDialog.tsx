import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { AccountingClosing } from '@/modules/accounting/domain/models/accounting';
import { formatCurrency, formatPesosInput } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenToast } from '@/shared/ui/ScreenToast';

export function ClosingCashDialog({
  closing,
  opening,
  counted,
  saved,
  busy,
  error,
  onOpening,
  onCounted,
  onSaved,
  onClose,
  onSave
}: {
  closing: AccountingClosing;
  opening: string;
  counted: string;
  saved: string;
  busy: boolean;
  error: string | null;
  onOpening: (value: string) => void;
  onCounted: (value: string) => void;
  onSaved: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const recorded = closing.cash;
  const pending = closing.cashStatus === 'PENDING' || closing.cashEditable;
  const blocked = closing.cashStatus === 'BLOCKED';
  const correcting = Boolean(recorded) && closing.cashEditable;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) {
      return;
    }
    dialog.showModal();
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      className="modal closing-cash-modal"
      onCancel={event => {
        event.preventDefault();
        if (!busy) {
          onClose();
        }
      }}
    >
      <form
        className="closing-cash-form"
        onSubmit={event => {
          event.preventDefault();
          if (pending) {
            onSave();
          }
        }}
      >
        <div className="modal-toolbar">
          <h2>{correcting ? t('accountingCorrectCash') : recorded ? t('accountingViewCash') : t('accountingRecordCash')}</h2>
          <button className="modal-x" type="button" aria-label={t('close')} disabled={busy} onClick={onClose}>
            <X aria-hidden="true" strokeWidth={1.8} />
          </button>
        </div>
        {blocked ? <ScreenToast tone="warning" title={t('toastError')} message={t('accountingBlocked')} onDone={() => undefined} /> : null}
        <p className="closing-cash-when">{cashWhen(closing)}</p>
        <label>
          {t('accountingOpening')}
          {recorded && !correcting ? (
            <b>{formatCurrency(recorded.openingBalance)}</b>
          ) : (
            <input
              className="money-input"
              inputMode="decimal"
              autoComplete="off"
              value={opening}
              disabled={!pending || busy}
              onChange={event => onOpening(formatPesosInput(event.target.value))}
            />
          )}
        </label>
        <label>
          {t('accountingCounted')}
          {recorded && !correcting ? (
            <b>{formatCurrency(recorded.countedCash)}</b>
          ) : (
            <input
              className="money-input"
              inputMode="decimal"
              autoComplete="off"
              value={counted}
              disabled={!pending || busy}
              onChange={event => onCounted(formatPesosInput(event.target.value))}
              aria-describedby={`counted-help-${closing.id}`}
            />
          )}
          {recorded && !correcting ? null : <small id={`counted-help-${closing.id}`}>{t('accountingCountedHelp')}</small>}
        </label>
        <label>
          {t('accountingSaved')}
          {recorded && !correcting ? (
            <b>{formatCurrency(recorded.savedCash)}</b>
          ) : (
            <input
              className="money-input"
              inputMode="decimal"
              autoComplete="off"
              value={saved}
              disabled={!pending || busy}
              onChange={event => onSaved(formatPesosInput(event.target.value))}
            />
          )}
        </label>
        <div className="closing-cash-summary">
          <div>
            <span>{t('accountingExpenses')}</span>
            <b>{formatCurrency(closing.expensesTotal)}</b>
          </div>
          <div>
            <span>{t('accountingDifference')}</span>
            <b className={recorded && recorded.difference < 0 ? 'is-short' : undefined}>
              {recorded ? formatCurrency(recorded.difference) : t('accountingPending')}
            </b>
          </div>
          <div>
            <span>{t('accountingBalance')}</span>
            <b>{recorded ? formatCurrency(recorded.balance) : t('accountingPending')}</b>
          </div>
        </div>
        {error ? <ScreenToast tone="error" title={t('toastError')} message={error} onDone={() => undefined} /> : null}
        <div className="closing-cash-actions">
          <button className="btn btn-secondary" type="button" disabled={busy} onClick={onClose}>
            {pending ? t('cancelAction') : t('close')}
          </button>
          {pending ? (
            <button className="btn" type="submit" disabled={busy}>
              {t('accountingSaveCash')}
            </button>
          ) : null}
        </div>
      </form>
    </dialog>,
    document.body
  );
}

function cashWhen(closing: AccountingClosing): string {
  if (closing.firstDate === closing.lastDate) {
    return formatCashDay(closing.firstDate);
  }
  return `${formatCashDay(closing.firstDate)} – ${formatCashDay(closing.lastDate)}`;
}

function formatCashDay(value: string): string {
  const [year, month, day] = value.split('-');
  return `${day}-${month}-${year}`;
}
