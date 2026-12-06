import { Banknote, Smartphone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ListPaymentMethodsUseCase } from '@/modules/sales/application/use-cases/listPaymentMethods.useCase';
import type { PaymentMethodModel } from '@/modules/sales/application/ports/paymentMethod.port';
import { useLocale } from '@/shared/i18n/useLocale';

export function RetailPayDialog({
  listPaymentMethods,
  busy,
  onConfirm,
  onClose
}: {
  listPaymentMethods: ListPaymentMethodsUseCase;
  busy: boolean;
  onConfirm: (paymentMethodId: string) => void;
  onClose: () => void;
}) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [methods, setMethods] = useState<PaymentMethodModel[]>([]);

  useEffect(() => {
    dialogRef.current?.showModal();
    void listPaymentMethods.execute().then(setMethods);
  }, [listPaymentMethods]);

  return (
    <dialog ref={dialogRef} className="modal retail-set-modal" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}>
      <div className="modal-toolbar">
        <h2>{t('retailPaymentMethod')}</h2>
        <button className="modal-x" type="button" aria-label={t('close')} disabled={busy} onClick={onClose}>
          <X aria-hidden="true" strokeWidth={1.8} />
        </button>
      </div>
      <div className="retail-pay-methods" role="radiogroup" aria-label={t('retailPaymentMethod')}>
        {methods.map(method => (
          <button
            key={method.id}
            type="button"
            disabled={busy}
            onClick={() => onConfirm(method.id)}
          >
            {method.code === 'NEQUI' ? <Smartphone aria-hidden="true" strokeWidth={1.8} /> : <Banknote aria-hidden="true" strokeWidth={1.8} />}
            {method.name}
          </button>
        ))}
      </div>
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
