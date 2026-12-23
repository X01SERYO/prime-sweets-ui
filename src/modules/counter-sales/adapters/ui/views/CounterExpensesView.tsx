import { Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AddCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/addCounterExpense.useCase';
import type { DeleteCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/deleteCounterExpense.useCase';
import type { ListCounterExpensesUseCase } from '@/modules/counter-sales/application/use-cases/listCounterExpenses.useCase';
import type { UpdateCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/updateCounterExpense.useCase';
import { useAccountingRange } from '@/modules/accounting/adapters/ui/hooks/useAccountingRange';
import { AccountingRangePicker } from '@/modules/accounting/adapters/ui/views/AccountingRangePicker';
import { CounterExpenseFormDialog } from '@/modules/counter-sales/adapters/ui/views/CounterExpenseFormDialog';
import { ExpenseSupplierPicker } from '@/modules/counter-sales/adapters/ui/views/ExpenseSupplierPicker';
import { useAddCounterExpense } from '@/modules/counter-sales/adapters/ui/hooks/useAddCounterExpense';
import { useCounterExpenses } from '@/modules/counter-sales/adapters/ui/hooks/useCounterExpenses';
import { useDeleteCounterExpense } from '@/modules/counter-sales/adapters/ui/hooks/useDeleteCounterExpense';
import { useUpdateCounterExpense } from '@/modules/counter-sales/adapters/ui/hooks/useUpdateCounterExpense';
import { EXPENSE_INVOICE_NAMES } from '@/modules/counter-sales/domain/expenseInvoiceNames';
import type { CounterExpense, CounterExpenseDraft, CounterExpenseFilter } from '@/modules/counter-sales/domain/models/counterExpense';
import type { CreateSupplierUseCase, ListSuppliersUseCase } from '@/modules/purchasing/application/use-cases/purchasing.useCases';
import type { SupplierListItem } from '@/modules/purchasing/domain/models/supplier';
import { businessToday } from '@/modules/sales/domain/deliveryDays';
import { formatCurrency } from '@/shared/domain/money';
import { useLocale } from '@/shared/i18n/useLocale';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { ScreenToast } from '@/shared/ui/ScreenToast';
import { StatusMessage } from '@/shared/ui/StatusMessage';
import '@/modules/accounting/adapters/ui/views/accounting.css';

type ExpenseForm = { mode: 'create' } | { mode: 'edit'; expense: CounterExpense };

export function CounterExpensesView({
  listExpenses,
  addExpense,
  updateExpense,
  deleteExpense,
  listSuppliers,
  createSupplier
}: {
  listExpenses: ListCounterExpensesUseCase;
  addExpense: AddCounterExpenseUseCase;
  updateExpense: UpdateCounterExpenseUseCase;
  deleteExpense: DeleteCounterExpenseUseCase;
  listSuppliers: ListSuppliersUseCase;
  createSupplier: CreateSupplierUseCase;
}) {
  const { t, locale } = useLocale();
  const today = businessToday();
  const range = useAccountingRange();
  const [invoiceName, setInvoiceName] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [reportedToDian, setReportedToDian] = useState('');
  const [countsInTill, setCountsInTill] = useState('');
  const filter: CounterExpenseFilter = {
    invoiceName: invoiceName || undefined,
    supplierId: supplierId || undefined,
    reportedToDian: flagValue(reportedToDian),
    countsInTill: flagValue(countsInTill)
  };
  const list = useCounterExpenses(listExpenses, range.from, range.to, range.inverted, filter);
  const add = useAddCounterExpense(addExpense);
  const update = useUpdateCounterExpense(updateExpense);
  const remove = useDeleteCounterExpense(deleteExpense);
  const [suppliers, setSuppliers] = useState<SupplierListItem[]>([]);
  const [supplierError, setSupplierError] = useState(false);
  const [form, setForm] = useState<ExpenseForm | null>(null);
  const [pendingDraft, setPendingDraft] = useState<CounterExpenseDraft | null>(null);
  const [confirming, setConfirming] = useState<'save' | 'delete' | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CounterExpense | null>(null);
  const [saved, setSaved] = useState<'created' | 'updated' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const busy = add.saving || update.saving || remove.saving;
  const formErrorKey = form?.mode === 'edit' ? update.error : add.error;

  useEffect(() => {
    void listSuppliers.execute().then(setSuppliers).catch(() => setSupplierError(true));
  }, [listSuppliers]);

  function openCreate() {
    setSaved(null);
    setForm({ mode: 'create' });
    add.clearError();
    update.clearError();
  }

  function openEdit(item: CounterExpense) {
    if (!item.editable) return;
    setSaved(null);
    setForm({ mode: 'edit', expense: item });
    add.clearError();
    update.clearError();
  }

  function openDelete(item: CounterExpense) {
    if (!item.editable) return;
    setPendingDelete(item);
    setConfirming('delete');
    remove.clearError();
  }

  function closeForm() {
    if (busy) return;
    setForm(null);
    setPendingDraft(null);
    setConfirming(current => (current === 'save' ? null : current));
    add.clearError();
    update.clearError();
  }

  function requestSave(draft: CounterExpenseDraft) {
    setPendingDraft(draft);
    setConfirming('save');
  }

  async function confirmSave() {
    if (!pendingDraft || !form) return;
    const ok = form.mode === 'edit' ? await update.save(form.expense.id, pendingDraft) : await add.save(pendingDraft);
    if (ok) {
      setConfirming(null);
      setPendingDraft(null);
      setForm(null);
      setSaved(form.mode === 'edit' ? 'updated' : 'created');
      await list.reload();
    }
  }

  async function addSupplier(name: string): Promise<SupplierListItem> {
    const created = await createSupplier.execute(name);
    const next = await listSuppliers.execute();
    setSuppliers(next);
    return { id: created.id, name: created.name, productCount: 0, latestOrderId: null };
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const ok = await remove.remove(pendingDelete.id);
    if (ok) {
      if (form?.mode === 'edit' && form.expense.id === pendingDelete.id) {
        setForm(null);
      }
      setConfirming(null);
      setPendingDelete(null);
      setSaved(null);
      setToast(t('expenseDeleted'));
      await list.reload();
    }
  }

  return (
    <section className="stack accounting-page">
      {saved === 'created' ? <ScreenToast tone="success" title={t('toastOk')} message={t('expenseSaved')} onDone={() => setSaved(null)} /> : null}
      {saved === 'updated' ? <ScreenToast tone="success" title={t('toastOk')} message={t('expenseUpdated')} onDone={() => setSaved(null)} /> : null}
      {toast ? <ScreenToast tone="success" title={t('toastOk')} message={toast} onDone={() => setToast(null)} /> : null}
      {supplierError ? <ScreenToast tone="error" title={t('toastError')} message={t('expenseSuppliersFailed')} onDone={() => setSupplierError(false)} /> : null}
      <section className="expense-board">
        <div className="expense-board-head">
          <AccountingRangePicker from={range.from} to={range.to} inverted={range.inverted} onChange={range.setRange} />
          <button className="btn expense-create" type="button" onClick={openCreate}>{t('expenseCreate')}</button>
        </div>
        <div className="expense-filters">
          <div className="expense-filter-grid">
            <label>
              {t('expenseFilterInvoice')}
              <select value={invoiceName} onChange={event => setInvoiceName(event.target.value)}>
                <option value="">{t('expenseFilterAll')}</option>
                {EXPENSE_INVOICE_NAMES.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
            <label>
              {t('expenseSupplier')}
              <ExpenseSupplierPicker
                suppliers={suppliers}
                supplierId={supplierId}
                emptyLabel={t('expenseFilterAll')}
                onSelect={id => setSupplierId(id)}
              />
            </label>
            <label>
              {t('expenseDianColumn')}
              <select value={reportedToDian} onChange={event => setReportedToDian(event.target.value)}>
                <option value="">{t('expenseFilterAll')}</option>
                <option value="true">{t('expenseYes')}</option>
                <option value="false">{t('expenseNo')}</option>
              </select>
            </label>
            <label>
              {t('expenseCountsColumn')}
              <select value={countsInTill} onChange={event => setCountsInTill(event.target.value)}>
                <option value="">{t('expenseFilterAll')}</option>
                <option value="true">{t('expenseYes')}</option>
                <option value="false">{t('expenseNo')}</option>
              </select>
            </label>
          </div>
        </div>
        {list.loading ? <StatusMessage tone="info">{t('loading')}</StatusMessage> : null}
        {list.error ? <ScreenToast tone="error" title={t('toastError')} message={t(list.error)} onDone={() => undefined} /> : null}
        {list.data ? (
          list.data.items.length === 0 ? (
            <StatusMessage tone="info">{t('expenseEmpty')}</StatusMessage>
          ) : (
            <>
            <ul className="expense-cards">
              {list.data.items.map(item => (
                <li className="expense-card" key={item.id}>
                  <div className="expense-card-head">
                    <b>{formatDay(item.date, locale)}</b>
                    <strong>{formatCurrency(item.amount)}</strong>
                  </div>
                  <p>{item.invoiceName}</p>
                  <p>{t('expenseSupplier')}: {item.supplier}</p>
                  <div className="expense-card-flags">
                    <span>{t('expenseDian')}</span>
                    <Mark yes={item.reportedToDian} yesLabel={t('expenseYes')} noLabel={t('expenseNo')} />
                    <span>{t('expenseCountsShort')}</span>
                    <Mark yes={item.countsInTill} yesLabel={t('expenseYes')} noLabel={t('expenseNo')} />
                  </div>
                  <ExpenseActions
                    editable={item.editable}
                    editLabel={t('expenseEdit')}
                    deleteLabel={t('expenseDelete')}
                    closedLabel={t('expenseClosed')}
                    onEdit={() => openEdit(item)}
                    onDelete={() => openDelete(item)}
                  />
                </li>
              ))}
            </ul>
            <div className="accounting-table-wrap expense-table-wrap">
              <table className="accounting-table expense-table">
                <thead>
                  <tr>
                    <th>{t('expenseDate')}</th>
                    <th>{t('expenseInvoiceName')}</th>
                    <th>{t('expenseSupplier')}</th>
                    <th>{t('expenseAmount')}</th>
                    <th className="expense-flag-col">{t('expenseDianColumn')}</th>
                    <th className="expense-flag-col">{t('expenseCountsColumn')}</th>
                    <th className="expense-actions-col">{t('expenseActions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.items.map(item => (
                    <tr key={item.id}>
                      <td>{formatDay(item.date, locale)}</td>
                      <td>{item.invoiceName}</td>
                      <td>{item.supplier}</td>
                      <td>{formatCurrency(item.amount)}</td>
                      <td className="expense-flag-col">
                        <Mark yes={item.reportedToDian} yesLabel={t('expenseYes')} noLabel={t('expenseNo')} />
                      </td>
                      <td className="expense-flag-col">
                        <Mark yes={item.countsInTill} yesLabel={t('expenseYes')} noLabel={t('expenseNo')} />
                      </td>
                      <td className="expense-actions-col">
                        <ExpenseActions
                          editable={item.editable}
                          editLabel={t('expenseEdit')}
                          deleteLabel={t('expenseDelete')}
                          closedLabel={t('expenseClosed')}
                          onEdit={() => openEdit(item)}
                          onDelete={() => openDelete(item)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )
        ) : null}
      </section>
      {form ? (
        <CounterExpenseFormDialog
          key={form.mode === 'edit' ? form.expense.id : 'create'}
          expense={form.mode === 'edit' ? form.expense : null}
          suppliers={suppliers}
          today={today}
          busy={busy || confirming === 'save'}
          error={formErrorKey && confirming !== 'save' ? t(formErrorKey) : null}
          onClose={closeForm}
          onSubmit={requestSave}
          onCreateSupplier={addSupplier}
        />
      ) : null}
      {confirming === 'save' ? (
        <ConfirmDialog
          title={form?.mode === 'edit' ? t('expenseUpdate') : t('expenseSave')}
          message={form?.mode === 'edit' ? t('expenseConfirmUpdate') : t('expenseConfirm')}
          confirmLabel={t('confirmAction')}
          cancelLabel={t('cancelAction')}
          busy={busy}
          error={formErrorKey ? t(formErrorKey) : null}
          onConfirm={() => void confirmSave()}
          onCancel={() => {
            if (!busy) {
              setConfirming(null);
              add.clearError();
              update.clearError();
            }
          }}
        />
      ) : null}
      {confirming === 'delete' ? (
        <ConfirmDialog
          title={t('expenseDelete')}
          message={t('expenseConfirmDelete')}
          confirmLabel={t('confirmAction')}
          cancelLabel={t('cancelAction')}
          busy={busy}
          error={remove.error ? t(remove.error) : null}
          onConfirm={() => void confirmDelete()}
          onCancel={() => {
            if (!busy) {
              setConfirming(null);
              setPendingDelete(null);
              remove.clearError();
            }
          }}
        />
      ) : null}
    </section>
  );
}

function ExpenseActions({
  editable,
  editLabel,
  deleteLabel,
  closedLabel,
  onEdit,
  onDelete
}: {
  editable: boolean;
  editLabel: string;
  deleteLabel: string;
  closedLabel: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="expense-row-actions">
      <button
        className="btn icon-btn icon-edit"
        type="button"
        aria-label={editLabel}
        title={editable ? editLabel : closedLabel}
        disabled={!editable}
        onClick={onEdit}
      >
        <Pencil aria-hidden="true" strokeWidth={1.8} />
      </button>
      <button
        className="btn icon-btn icon-void"
        type="button"
        aria-label={deleteLabel}
        title={editable ? deleteLabel : closedLabel}
        disabled={!editable}
        onClick={onDelete}
      >
        <Trash2 aria-hidden="true" strokeWidth={1.8} />
      </button>
    </div>
  );
}

function Mark({ yes, yesLabel, noLabel }: { yes: boolean; yesLabel: string; noLabel: string }) {
  return <span className={yes ? 'expense-flag is-yes' : 'expense-flag is-no'}>{yes ? yesLabel : noLabel}</span>;
}

function flagValue(value: string): boolean | undefined {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function formatDay(value: string, locale: string): string {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-US' : 'es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(new Date(year, (month ?? 1) - 1, day));
}
