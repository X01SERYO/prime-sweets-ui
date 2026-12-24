import { Plus, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EXPENSE_INVOICE_NAMES, isExpenseInvoiceName } from '@/modules/counter-sales/domain/expenseInvoiceNames';
import type { CounterExpense, CounterExpenseDraft } from '@/modules/counter-sales/domain/models/counterExpense';
import { ExpenseSupplierPicker } from '@/modules/counter-sales/adapters/ui/views/ExpenseSupplierPicker';
import { CreateSupplierDialog } from '@/modules/purchasing/adapters/ui/views/CreateSupplierDialog';
import { PurchaseInvalidError } from '@/modules/purchasing/domain/errors/purchaseInvalid.error';
import type { SupplierListItem } from '@/modules/purchasing/domain/models/supplier';
import { formatPesosAmount, formatPesosInput, parsePesosInput } from '@/shared/domain/money';
import type { MessageKey } from '@/shared/i18n/messages';
import { useLocale } from '@/shared/i18n/useLocale';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import { StatusMessage } from '@/shared/ui/StatusMessage';

export function CounterExpenseFormDialog({
  expense,
  suppliers,
  today,
  busy,
  error,
  onClose,
  onSubmit,
  onCreateSupplier
}: {
  expense: CounterExpense | null;
  suppliers: SupplierListItem[];
  today: string;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (draft: CounterExpenseDraft) => void;
  onCreateSupplier: (name: string) => Promise<SupplierListItem>;
}) {
  const { t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const editing = expense !== null;
  const [amount, setAmount] = useState(expense ? formatPesosAmount(expense.amount) : '');
  const [invoiceName, setInvoiceName] = useState(expense?.invoiceName ?? '');
  const [supplierId, setSupplierId] = useState(expense?.supplierId ?? '');
  const [date, setDate] = useState(expense?.date ?? today);
  const [reportedToDian, setReportedToDian] = useState(expense?.reportedToDian ?? false);
  const [countsInTill, setCountsInTill] = useState(expense?.countsInTill ?? true);
  const [formError, setFormError] = useState(false);
  const [creating, setCreating] = useState(false);
  const [creatingBusy, setCreatingBusy] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [created, setCreated] = useState(false);
  const options = expense && !suppliers.some(item => item.id === expense.supplierId)
    ? [{ id: expense.supplierId, name: expense.supplier, productCount: 0, latestOrderId: null }, ...suppliers]
    : suppliers;
  const locked = busy || creatingBusy;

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

  function draft(): CounterExpenseDraft | null {
    const value = parsePesosInput(amount);
    if (value === null || value <= 0 || !isExpenseInvoiceName(invoiceName) || date > today || supplierId === '') {
      return null;
    }
    return {
      date,
      amount: value,
      invoiceName,
      supplierId,
      reportedToDian,
      countsInTill
    };
  }

  function onFormSubmit(event: FormEvent) {
    event.preventDefault();
    const payload = draft();
    if (!payload) {
      setFormError(true);
      return;
    }
    setFormError(false);
    onSubmit(payload);
  }

  async function createSupplier(name: string) {
    setCreatingBusy(true);
    setCreateError(null);
    try {
      const supplier = await onCreateSupplier(name);
      setSupplierId(supplier.id);
      setCreating(false);
      setCreated(true);
    } catch (caught) {
      setCreateError(
        caught instanceof PurchaseInvalidError
          ? t(caught.code as MessageKey) || caught.code
          : t('expenseSupplierCreateFailed')
      );
    } finally {
      setCreatingBusy(false);
    }
  }

  return (
    <>
      <dialog
        ref={dialogRef}
      className="modal expense-form-modal"
      aria-label={editing ? t('expenseEditTitle') : t('expenseCreate')}
      onCancel={event => {
          event.preventDefault();
          if (!locked && !creating) {
            onClose();
          }
        }}
      >
        <form className="expense-form" onSubmit={onFormSubmit}>
          <div className="modal-toolbar">
            <h2>{editing ? t('expenseEditTitle') : t('expenseCreate')}</h2>
            <button className="modal-x" type="button" aria-label={t('close')} disabled={locked} onClick={onClose}>
              <X aria-hidden="true" strokeWidth={1.8} />
            </button>
          </div>
          <div className="expense-form-grid">
            <label>
              {t('expenseAmount')}
              <input className="money-input" inputMode="decimal" autoComplete="off" value={amount} disabled={locked} onChange={event => setAmount(formatPesosInput(event.target.value))} />
            </label>
            <label>
              {t('expenseDate')}
              <input type="date" max={today} value={date} disabled={locked} onChange={event => setDate(event.target.value)} />
            </label>
            <div className="expense-supplier-field">
              <label>
                {t('expenseSupplier')}
                <ExpenseSupplierPicker
                  suppliers={options}
                  supplierId={supplierId}
                  disabled={locked}
                  onSelect={id => setSupplierId(id)}
                />
              </label>
              <button
                className="btn icon-btn expense-supplier-add"
                type="button"
                aria-label={t('expenseSupplierAdd')}
                title={t('expenseSupplierAdd')}
                disabled={locked}
                onClick={() => {
                  setCreating(true);
                  setCreateError(null);
                }}
              >
                <Plus aria-hidden="true" strokeWidth={2.2} />
              </button>
            </div>
            <label className="expense-field-invoice">
              {t('expenseInvoiceName')}
              <select value={invoiceName} disabled={locked} onChange={event => setInvoiceName(event.target.value)}>
                <option value="">{t('expenseInvoiceChoose')}</option>
                {EXPENSE_INVOICE_NAMES.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
          </div>
          {options.length === 0 ? <StatusMessage tone="info">{t('expenseSupplierMissing')}</StatusMessage> : null}
          <div className="expense-form-footer">
            <label className="expense-check">
              <input type="checkbox" checked={reportedToDian} disabled={locked} onChange={event => setReportedToDian(event.target.checked)} />
              {t('expenseDian')}
            </label>
            <label className="expense-check">
              <input type="checkbox" checked={countsInTill} disabled={locked} onChange={event => setCountsInTill(event.target.checked)} />
              {t('expenseCounts')}
            </label>
          </div>
          {formError ? <ScreenToast tone="error" title={t('toastError')} message={t('expenseInvalid')} onDone={() => setFormError(false)} /> : null}
          {created ? <ScreenToast tone="success" title={t('toastOk')} message={t('expenseSupplierCreated')} onDone={() => setCreated(false)} /> : null}
          {error ? <ScreenToast tone="error" title={t('toastError')} message={error} onDone={() => undefined} /> : null}
          <div className="expense-form-actions">
            <button className="btn btn-secondary" type="button" disabled={locked} onClick={onClose}>{t('cancelAction')}</button>
            <button className="btn" type="submit" disabled={locked}>{editing ? t('expenseUpdate') : t('expenseSave')}</button>
          </div>
        </form>
      </dialog>
      {creating ? (
        <CreateSupplierDialog
          busy={creatingBusy}
          error={createError}
          onClose={() => {
            if (!creatingBusy) {
              setCreating(false);
              setCreateError(null);
            }
          }}
          onCreate={createSupplier}
        />
      ) : null}
    </>
  );
}
