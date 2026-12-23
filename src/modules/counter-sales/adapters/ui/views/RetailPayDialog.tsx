import { Banknote, Smartphone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ListPaymentMethodsUseCase } from '@/modules/sales/application/use-cases/listPaymentMethods.useCase';
import type { PaymentMethodModel } from '@/modules/sales/application/ports/paymentMethod.port';
import { canCharge, fillMissing, fromCents, missing, paid, single, toCents, toPayload, type SplitRow } from '@/modules/counter-sales/domain/paymentSplit';
import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';

export function RetailPayDialog({
  listPaymentMethods,
  total,
  busy,
  onConfirm,
  onClose
}: {
  listPaymentMethods: ListPaymentMethodsUseCase;
  total: number;
  busy: boolean;
  onConfirm: (payments: { paymentMethodId: string; amount: number; name: string }[]) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [methods, setMethods] = useState<PaymentMethodModel[]>([]);
  const [splitting, setSplitting] = useState(false);
  const [rows, setRows] = useState<SplitRow[]>([]);
  const [drafts, setDrafts] = useState<string[]>([]);

  useEffect(() => {
    dialogRef.current?.showModal();
    void listPaymentMethods.execute().then(found => {
      setMethods(found);
      setRows(found.slice(0, 2).map(method => ({ paymentMethodId: method.id, amountCents: 0 })));
      setDrafts(found.slice(0, 2).map(() => ''));
    });
  }, [listPaymentMethods]);

  function charge(next: SplitRow[]) {
    if (!canCharge(total, next)) {
      return;
    }
    onConfirm(
      toPayload(next).map(payment => ({
        ...payment,
        name: methods.find(method => method.id === payment.paymentMethodId)?.name ?? payment.paymentMethodId
      }))
    );
  }

  function setAmount(index: number, value: string) {
    const digits = value.replace(/[^\d.,]/g, '');
    setDrafts(current => current.map((item, currentIndex) => (currentIndex === index ? digits : item)));
    const parsed = Number(digits.replace(',', '.'));
    const amountCents = Number.isFinite(parsed) && parsed > 0 ? toCents(parsed) : 0;
    setRows(current => current.map((row, currentIndex) => (currentIndex === index ? { ...row, amountCents } : row)));
  }

  const falta = missing(total, rows);

  return (
    <dialog ref={dialogRef} className="modal retail-set-modal" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <div className="modal-toolbar">
        <h2>{t('retailPaymentMethod')}</h2>
        <button className="modal-x" type="button" aria-label={t('close')} disabled={busy} onClick={onClose}>
          <X aria-hidden="true" strokeWidth={1.8} />
        </button>
      </div>
      {splitting ? (
        <div className="retail-split">
          {rows.map((row, index) => (
            <label key={`${row.paymentMethodId}-${index}`}>
              <select
                value={row.paymentMethodId}
                disabled={busy}
                onChange={event =>
                  setRows(current => current.map((item, currentIndex) => (currentIndex === index ? { ...item, paymentMethodId: event.target.value } : item)))
                }
              >
                {methods.map(method => (
                  <option key={method.id} value={method.id}>
                    {method.name}
                  </option>
                ))}
              </select>
              <input
                value={drafts[index] ?? ''}
                inputMode="decimal"
                disabled={busy}
                aria-label={t('retailSplitAmount')}
                onChange={event => setAmount(index, event.target.value)}
              />
              <button
                className="btn btn-secondary"
                type="button"
                disabled={busy}
                onClick={() => {
                  const next = fillMissing(total, rows, index);
                  setRows(next);
                  setDrafts(current => current.map((item, currentIndex) => (currentIndex === index ? String(fromCents(next[index].amountCents)) : item)));
                }}
              >
                {t('retailSplitFill')}
              </button>
            </label>
          ))}
          <p className="retail-split-status">
            <span>
              {t('retailSplitPaid')} {formatCurrency(fromCents(paid(rows)))}
            </span>
            <span>
              {t('retailSplitMissing')} {formatCurrency(fromCents(Math.max(0, falta)))}
            </span>
          </p>
          <div className="modal-actions modal-actions-end">
            <button className="btn btn-secondary" type="button" disabled={busy} onClick={() => setSplitting(false)}>
              {t('retailSetCancel')}
            </button>
            <button className="btn" type="button" disabled={busy || !canCharge(total, rows)} onClick={() => charge(rows)}>
              {t('retailSellSetConfirm')}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="retail-pay-methods" role="radiogroup" aria-label={t('retailPaymentMethod')}>
            {methods.map(method => (
              <button key={method.id} type="button" disabled={busy} onClick={() => charge(single(total, method.id))}>
                {method.code === 'NEQUI' ? <Smartphone aria-hidden="true" strokeWidth={1.8} /> : <Banknote aria-hidden="true" strokeWidth={1.8} />}
                {method.name}
              </button>
            ))}
          </div>
          <button className="btn btn-secondary" type="button" disabled={busy || methods.length < 2} onClick={() => setSplitting(true)}>
            {t('retailSplitPayment')}
          </button>
        </>
      )}
    </dialog>
  );
}

export function RetailPrintDialog({
  busy,
  onPrint,
  onSkip
}: {
  busy: boolean;
  onPrint: () => void;
  onSkip: () => void;
}) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  return (
    <dialog ref={dialogRef} className="modal retail-set-modal" onCancel={event => { event.preventDefault(); if (!busy) onSkip(); }}>
      <div className="modal-toolbar">
        <h2>{t('retailPrintInvoice')}</h2>
      </div>
      <p>{t('retailPrintQuestion')}</p>
      <div className="modal-actions modal-actions-end">
        <button className="btn btn-secondary" type="button" disabled={busy} onClick={onSkip}>
          {t('retailPrintNo')}
        </button>
        <button className="btn" type="button" disabled={busy} onClick={onPrint}>
          {t('retailPrintYes')}
        </button>
      </div>
    </dialog>
  );
}
