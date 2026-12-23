import { X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenToast } from '@/shared/ui/ScreenToast';

export function CreateSupplierDialog({
  busy,
  error,
  onClose,
  onCreate
}: {
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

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

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next = name.trim();
    if (!next) {
      setFormError(t('expenseSupplierNameRequired'));
      return;
    }
    setFormError(null);
    await onCreate(next);
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal supplier-create-modal"
      aria-label={t('newSupplier')}
      onCancel={event => {
        event.preventDefault();
        if (!busy) {
          onClose();
        }
      }}
      onClick={event => {
        if (event.target === event.currentTarget && !name.trim() && !busy) {
          onClose();
        }
      }}
    >
      <form className="supplier-create-form" onSubmit={event => void onSubmit(event)}>
        <div className="modal-toolbar">
          <h2>{t('newSupplier')}</h2>
          <button className="supplier-create-close" type="button" aria-label={t('close')} disabled={busy} onClick={onClose}>
            <X aria-hidden="true" strokeWidth={2} />
          </button>
        </div>
        <label htmlFor="supplier-name">
          {t('supplierName')}
          <input
            id="supplier-name"
            value={name}
            placeholder={t('supplierNamePlaceholder')}
            maxLength={120}
            autoFocus
            disabled={busy}
            onChange={event => setName(event.target.value.toLocaleUpperCase('es-CO'))}
          />
        </label>
        <button className="btn supplier-create-save" type="submit" disabled={busy}>
          {t('createSupplier')}
        </button>
      </form>
      {formError ? <ScreenToast tone="error" title={t('toastError')} message={formError} onDone={() => setFormError(null)} /> : null}
      {error ? <ScreenToast tone="error" title={t('toastError')} message={error} onDone={() => undefined} /> : null}
    </dialog>
  );
}
