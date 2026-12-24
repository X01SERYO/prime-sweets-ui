import assert from 'node:assert/strict';
import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, test } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router';
import { AppShellNav } from '@/app/AppShell';
import { toCounterAccounting, toRouteAccounting } from '@/modules/accounting/adapters/infrastructure/accountingMapper';
import { CounterAccountingView } from '@/modules/accounting/adapters/ui/views/CounterAccountingView';
import { RouteAccountingView } from '@/modules/accounting/adapters/ui/views/RouteAccountingView';
import { GetCounterAccountingUseCase } from '@/modules/accounting/application/use-cases/getCounterAccounting.useCase';
import { GetRouteAccountingUseCase } from '@/modules/accounting/application/use-cases/getRouteAccounting.useCase';
import { RecordClosingCashUseCase } from '@/modules/accounting/application/use-cases/recordClosingCash.useCase';
import { RecordClosingTillUseCase } from '@/modules/accounting/application/use-cases/recordClosingTill.useCase';
import type { AccountingPort } from '@/modules/accounting/application/ports/accounting.port';
import type { ClosingCashPort } from '@/modules/accounting/application/ports/closingCash.port';
import type { CashDraft, CounterAccounting, RouteAccounting, TillDraft } from '@/modules/accounting/domain/models/accounting';
import { cashAvailable, cashComplete, cashError, derivedTill, showsCashStatus } from '@/modules/accounting/domain/cashError';
import { currentMonthRange } from '@/modules/accounting/domain/monthRange';
import { CounterExpensesView } from '@/modules/counter-sales/adapters/ui/views/CounterExpensesView';
import { AddCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/addCounterExpense.useCase';
import { DeleteCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/deleteCounterExpense.useCase';
import { ListCounterExpensesUseCase } from '@/modules/counter-sales/application/use-cases/listCounterExpenses.useCase';
import { UpdateCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/updateCounterExpense.useCase';
import type { CounterExpensePort } from '@/modules/counter-sales/application/ports/counterExpense.port';
import type { CounterExpense, CounterExpenseDraft, CounterExpenseFilter, CounterExpenseList } from '@/modules/counter-sales/domain/models/counterExpense';
import { CreateSupplierUseCase, ListSuppliersUseCase } from '@/modules/purchasing/application/use-cases/purchasing.useCases';
import type { PurchasingPort } from '@/modules/purchasing/application/ports/purchasing.port';
import { ExpenseInvalidError } from '@/modules/counter-sales/domain/errors/expenseInvalid.error';
import { businessToday } from '@/modules/sales/domain/deliveryDays';
import { LocaleProvider } from '@/shared/i18n/locale';

afterEach(() => cleanup());

function installDialog() {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
  HTMLElement.prototype.showPopover = () => undefined;
  HTMLElement.prototype.hidePopover = () => undefined;
}

const cash = { code: 'CASH', name: 'Efectivo', total: 8000 };
const nequi = { code: 'NEQUI', name: 'Nequi', total: 2000 };

const routeData: RouteAccounting = {
  from: '2026-12-01',
  to: '2026-12-22',
  totals: { sold: 9129375.6, profit: 1200 },
  days: [
    { date: '2026-12-22', sold: 5000, profit: 700 },
    { date: '2026-12-01', sold: 4000, profit: 500 }
  ]
};

function closing(partial: Partial<CounterAccounting['closings'][number]> & Pick<CounterAccounting['closings'][number], 'id' | 'cashStatus'>): CounterAccounting['closings'][number] {
  return {
    firstDate: '2026-12-20',
    lastDate: '2026-12-21',
    closedAt: '2026-12-21T20:00:00.000Z',
    closedByName: 'Ada',
    sold: 10000,
    profit: 1500,
    byMethod: [cash, nequi],
    days: [
      { date: '2026-12-21', sold: 6000, profit: 900, byMethod: [cash, nequi], expensesTotal: 2500 },
      { date: '2026-12-20', sold: 4000, profit: 600, byMethod: [{ code: 'CASH', name: 'Efectivo', total: 4000 }], expensesTotal: 0 }
    ],
    expenses: [{ id: 'e1', date: '2026-12-21', amount: 3000, invoiceName: 'GAS', supplier: 'Aseo', reportedToDian: false, countsInTill: false }],
    expensesTotal: 2500,
    cashEditable: partial.cashStatus === 'PENDING',
    suggestedOpening: partial.cashStatus === 'PENDING' ? 50000 : null,
    tillBalance: partial.cashStatus === 'NOT_TRACKED' ? 481600 : null,
    cash: partial.cashStatus === 'RECORDED'
      ? { openingBalance: 50000, countedCash: 218000, savedCash: 100000, difference: -98000, balance: 118000 }
      : null,
    ...partial
  };
}

class MemoryAccounting implements AccountingPort {
  routeCalls: string[][] = [];
  counterCalls: string[][] = [];
  routeData = routeData;
  counterData: CounterAccounting = {
    from: '2026-12-01',
    to: '2026-12-22',
    totals: { sold: 10000, profit: 1500, expenses: 2500, byMethod: [cash, nequi] },
    cashToRecord: closing({ id: 'pending', cashStatus: 'PENDING' }),
    closings: [
      closing({ id: 'pending', cashStatus: 'PENDING' }),
      closing({
        id: 'blocked',
        cashStatus: 'BLOCKED',
        firstDate: '2026-12-18',
        lastDate: '2026-12-18',
        days: [{ date: '2026-12-18', sold: 10000, profit: 1500, byMethod: [cash, nequi], expensesTotal: 2500 }]
      }),
      closing({
        id: 'recorded',
        cashStatus: 'RECORDED',
        firstDate: '2026-12-10',
        lastDate: '2026-12-10',
        days: [{ date: '2026-12-10', sold: 10000, profit: 1500, byMethod: [cash, nequi], expensesTotal: 2500 }]
      }),
      closing({
        id: 'old',
        cashStatus: 'NOT_TRACKED',
        firstDate: '2026-11-20',
        lastDate: '2026-11-20',
        days: [{ date: '2026-11-20', sold: 10000, profit: 1500, byMethod: [cash, nequi], expensesTotal: 2500 }]
      })
    ]
  };

  async route(from: string, to: string): Promise<RouteAccounting> {
    this.routeCalls.push([from, to]);
    return { ...this.routeData, from, to };
  }

  async counter(from: string, to: string): Promise<CounterAccounting> {
    this.counterCalls.push([from, to]);
    return { ...this.counterData, from, to };
  }
}

class MemoryCash implements ClosingCashPort {
  saved: { id: string; cash: CashDraft }[] = [];
  tills: { id: string; till: TillDraft }[] = [];
  async record(closingId: string, cashDraft: CashDraft) {
    this.saved.push({ id: closingId, cash: cashDraft });
    return { openingBalance: cashDraft.openingBalance, countedCash: cashDraft.countedCash, savedCash: cashDraft.savedCash, difference: -98000, balance: 118000 };
  }
  async saveTill(closingId: string, till: TillDraft) {
    this.tills.push({ id: closingId, till });
    return till;
  }
}

class MemoryExpenses implements CounterExpensePort {
  listed: { from: string; to: string; filter: CounterExpenseFilter }[] = [];
  added: CounterExpenseDraft[] = [];
  updated: { id: string; expense: CounterExpenseDraft }[] = [];
  removed: string[] = [];
  failClosed = false;
  items: CounterExpense[] = [
    { id: 'x1', date: '2026-12-22', amount: 4000, invoiceName: 'CONSUMIDOR FINAL', supplierId: 'sup-1', supplier: 'Papelería', reportedToDian: true, countsInTill: true, editable: true },
    { id: 'x2', date: '2026-12-21', amount: 9000, invoiceName: 'LUZ OMAIRA ARIAS GOMEZ', supplierId: 'sup-2', supplier: 'MERCADO', reportedToDian: false, countsInTill: false, editable: true }
  ];

  async list(from: string, to: string, filter: CounterExpenseFilter = {}): Promise<CounterExpenseList> {
    this.listed.push({ from, to, filter });
    const items = this.items.filter(item =>
      (filter.invoiceName == null || item.invoiceName === filter.invoiceName) &&
      (filter.supplierId == null || item.supplierId === filter.supplierId) &&
      (filter.reportedToDian == null || item.reportedToDian === filter.reportedToDian) &&
      (filter.countsInTill == null || item.countsInTill === filter.countsInTill)
    );
    return { items, total: items.filter(item => item.countsInTill).reduce((sum, item) => sum + item.amount, 0) };
  }

  async add(expense: CounterExpenseDraft): Promise<CounterExpense> {
    if (this.failClosed) throw new ExpenseInvalidError('BUSINESS_DAY_CLOSED');
    this.added.push(expense);
    return { id: 'new', ...expense, supplier: expense.supplierId === 'sup-2' ? 'MERCADO' : 'Papelería', editable: true };
  }

  async update(id: string, expense: CounterExpenseDraft): Promise<CounterExpense> {
    this.updated.push({ id, expense });
    return { id, ...expense, supplier: expense.supplierId === 'sup-2' ? 'MERCADO' : 'Papelería', editable: true };
  }

  async remove(id: string): Promise<void> {
    this.removed.push(id);
  }
}

function renderAt(path: string, node: ReactNode) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LocaleProvider>{node}</LocaleProvider>
    </MemoryRouter>
  );
}

function PathProbe() {
  const { pathname } = useLocation();
  return <p>{pathname}</p>;
}

function stubSideNav() {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('48rem'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false
    }) as MediaQueryList;
}

test('each sale menu has its own accounting link and the general item is gone', () => {
  renderAt('/route/accounting', <AppShellNav />);
  const accounting = screen.getAllByRole('link', { name: 'Contabilidad' });
  assert.equal(accounting.length, 1);
  assert.equal(accounting[0].getAttribute('aria-current'), 'page');
  assert.equal(screen.queryByText('Módulo no disponible'), null);
  cleanup();

  renderAt('/point-of-sale/accounting', <AppShellNav />);
  assert.equal(screen.getByRole('link', { name: 'Egresos' }).getAttribute('href'), '/point-of-sale/expenses');
  const counterAccounting = screen.getByRole('link', { name: 'Contabilidad' });
  assert.equal(counterAccounting.getAttribute('aria-current'), 'page');
});

test('side nav chevron only toggles and the section button always opens the default page', () => {
  stubSideNav();
  renderAt(
    '/point-of-sale/retail',
    <>
      <AppShellNav />
      <PathProbe />
    </>
  );

  fireEvent.click(screen.getByRole('button', { name: 'Expandir Ruta' }));
  assert.equal(screen.getByText('/point-of-sale/retail').textContent, '/point-of-sale/retail');
  assert.equal(screen.getByRole('link', { name: 'Nueva venta' }).getAttribute('href'), '/sales');

  fireEvent.click(screen.getByRole('button', { name: 'Contraer Ruta' }));
  assert.equal(screen.queryByRole('link', { name: 'Nueva venta' }), null);
  assert.equal(screen.getByText('/point-of-sale/retail').textContent, '/point-of-sale/retail');

  fireEvent.click(screen.getByRole('link', { name: 'Ruta' }));
  assert.equal(screen.getByText('/').textContent, '/');
  assert.equal(screen.getByRole('link', { name: 'Nueva venta' }).getAttribute('href'), '/sales');

  fireEvent.click(screen.getByRole('button', { name: 'Contraer Ruta' }));
  fireEvent.click(screen.getByRole('link', { name: 'Ruta' }));
  assert.equal(screen.getByText('/').textContent, '/');
  assert.ok(screen.getByRole('link', { name: 'Nueva venta' }));

  fireEvent.click(screen.getByRole('link', { name: 'Punto de venta' }));
  assert.equal(screen.getByText('/point-of-sale/retail').textContent, '/point-of-sale/retail');
  assert.equal(screen.getByRole('link', { name: 'Detal' }).getAttribute('href'), '/point-of-sale/retail');
});

test('route accounting uses the month range, skips an inverted range, and keeps API figures', async () => {
  const memory = new MemoryAccounting();
  const getRoute = new GetRouteAccountingUseCase(memory);
  const today = businessToday();
  const month = currentMonthRange(today);
  renderAt('/route/accounting', <RouteAccountingView getRoute={getRoute} />);
  await screen.findByText(/9\.129\.376|9.129.376/);
  assert.deepEqual(memory.routeCalls[0], [month.from, month.to]);
  const rows = screen.getAllByRole('row');
  assert.match(rows[1].textContent ?? '', /22/);
  assert.match(rows[2].textContent ?? '', /1/);
  const fromInput = screen.getByLabelText('Fecha de inicio');
  fireEvent.input(fromInput, { target: { value: '2026-11-01' } });
  assert.equal(memory.routeCalls.length, 1);
  fireEvent.change(fromInput, { target: { value: '2026-12-10' } });
  await waitFor(() => assert.equal(memory.routeCalls.at(-1)?.[0], '2026-12-10'));
  cleanup();

  const inverted = new MemoryAccounting();
  renderAt('/route/accounting?from=2026-12-22&to=2026-12-01', <RouteAccountingView getRoute={new GetRouteAccountingUseCase(inverted)} />);
  await screen.findByText(/fecha de inicio no puede ser posterior/i);
  assert.equal(inverted.routeCalls.length, 0);
});

test('counter closings start collapsed and each cash status renders as specified', async () => {
  installDialog();
  const memory = new MemoryAccounting();
  const cashPort = new MemoryCash();
  renderAt(
    '/point-of-sale/accounting',
    <CounterAccountingView getCounter={new GetCounterAccountingUseCase(memory)} recordCash={new RecordClosingCashUseCase(cashPort)} recordTill={new RecordClosingTillUseCase(cashPort)} />
  );
  await screen.findAllByText('Total vendido');
  await screen.findAllByLabelText('Efectivo contado');
  assert.equal(screen.getAllByText('Error')[0]?.getAttribute('title'), null);
  assert.ok(screen.getAllByText('Egresos').length > 0);
  assert.ok(screen.getByText('18-12-2026'));
  assert.equal(screen.queryByText('21-12-2026'), null);
  assert.equal(screen.queryByLabelText('Saldo en caja'), null);
  assert.ok(screen.getAllByText(/481\.600/).length > 0);
  assert.equal(screen.queryByRole('button', { name: 'Confirmar' }), null);
  assert.equal(cashPort.tills.length, 0);
  assert.equal(cashPort.saved.length, 0);
  const toggles = screen.getAllByRole('button', { expanded: false });
  assert.equal(toggles.length, 1);
  fireEvent.click(toggles[0]);
  await screen.findByText('21-12-2026');
  assert.equal(document.querySelector('.closing-days-table'), null);
  assert.equal(screen.queryByText('GAS'), null);
  assert.equal(screen.queryByText('Ganancia', { selector: 'th' }), null);
  assert.ok(screen.getByText('Registra primero el cierre anterior'));
  const countedInputs = screen.getAllByLabelText('Efectivo contado') as HTMLInputElement[];
  const savedInputs = screen.getAllByLabelText('Lo que guarda') as HTMLInputElement[];
  assert.equal(countedInputs[0].value, '');
  assert.equal(savedInputs[0].value, '');
  assert.equal(countedInputs[0].disabled, false);
  fireEvent.change(countedInputs[0], { target: { value: '218000' } });
  fireEvent.change(savedInputs[0], { target: { value: '100000' } });
  assert.ok(screen.getAllByText(/\+.*262\.500/).length > 0);
  assert.ok(screen.getAllByText('Completo').length > 0);
  fireEvent.blur(savedInputs[0]);
  assert.equal(screen.queryByRole('button', { name: 'Confirmar' }), null);
  await waitFor(() => assert.equal(cashPort.saved.length, 1));
  assert.deepEqual(cashPort.saved[0], {
    id: 'pending',
    cash: { openingBalance: 50000, countedCash: 218000, savedCash: 100000, tillBalance: -44500 }
  });
  await waitFor(() => assert.ok(memory.counterCalls.length >= 2));
});

function renderExpenses(memory: MemoryExpenses) {
  const items = [
    { id: 'sup-1', name: 'Papelería', productCount: 0, latestOrderId: null },
    { id: 'sup-2', name: 'MERCADO', productCount: 0, latestOrderId: null }
  ];
  const suppliers = {
    listSuppliers: async () => items,
    createSupplier: async (name: string) => {
      const created = { id: 'sup-3', name };
      items.push({ id: created.id, name: created.name, productCount: 0, latestOrderId: null });
      return created;
    }
  } as PurchasingPort;
  return renderAt(
    '/point-of-sale/expenses',
    <CounterExpensesView
      listExpenses={new ListCounterExpensesUseCase(memory)}
      addExpense={new AddCounterExpenseUseCase(memory)}
      updateExpense={new UpdateCounterExpenseUseCase(memory)}
      deleteExpense={new DeleteCounterExpenseUseCase(memory)}
      listSuppliers={new ListSuppliersUseCase(suppliers)}
      createSupplier={new CreateSupplierUseCase(suppliers)}
    />
  );
}

async function chooseSupplier(form: HTMLElement, name: string) {
  const input = within(form).getByRole('combobox', { name: 'Proveedor' });
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: name.slice(0, 1) } });
  fireEvent.mouseDown(await within(within(form).getByRole('listbox')).findByRole('button', { name }));
  fireEvent.click(within(within(form).getByRole('listbox')).getByRole('button', { name }));
}

test('expenses default the form, confirm before save, and show the listed rows', async () => {
  installDialog();
  const memory = new MemoryExpenses();
  renderExpenses(memory);
  await screen.findByRole('table');
  assert.equal(screen.queryByLabelText('Valor'), null);
  assert.ok(screen.getByLabelText('A nombre de quién'));
  assert.ok(screen.getByLabelText('Proveedor'));
  assert.ok(screen.getByLabelText('DIAN'));
  assert.ok(screen.getByLabelText('Punto de venta'));
  fireEvent.change(screen.getByLabelText('DIAN'), { target: { value: 'false' } });
  await waitFor(() => assert.equal(memory.listed.at(-1)?.filter.reportedToDian, false));
  await waitFor(() => assert.equal(within(screen.getByRole('table')).queryByText('Papelería'), null));
  assert.ok(within(screen.getByRole('table')).getByText('MERCADO'));
  fireEvent.change(screen.getByLabelText('DIAN'), { target: { value: '' } });
  await waitFor(() => assert.ok(within(screen.getByRole('table')).getByText('Papelería')));
  await waitFor(() => assert.ok(screen.getByRole('combobox', { name: 'Proveedor' })));
  fireEvent.focus(screen.getByRole('combobox', { name: 'Proveedor' }));
  fireEvent.mouseDown(await within(screen.getByRole('listbox')).findByRole('button', { name: 'MERCADO' }));
  fireEvent.click(within(screen.getByRole('listbox')).getByRole('button', { name: 'MERCADO' }));
  await waitFor(() => assert.equal(memory.listed.at(-1)?.filter.supplierId, 'sup-2'));
  fireEvent.focus(screen.getByRole('combobox', { name: 'Proveedor' }));
  fireEvent.mouseDown(within(screen.getByRole('listbox')).getByRole('button', { name: 'Todos' }));
  fireEvent.click(within(screen.getByRole('listbox')).getByRole('button', { name: 'Todos' }));
  await waitFor(() => assert.equal(memory.listed.at(-1)?.filter.supplierId, undefined));
  fireEvent.click(screen.getByRole('button', { name: 'Crear egreso' }));
  const form = screen.getByRole('dialog');
  assert.equal((within(form).getByLabelText('Fecha') as HTMLInputElement).value, businessToday());
  assert.equal((within(form).getByLabelText('Reportada a la DIAN') as HTMLInputElement).checked, false);
  assert.equal((within(form).getByLabelText('Sumar en egresos de Punto de venta') as HTMLInputElement).checked, true);
  assert.deepEqual(
    [...(within(form).getByLabelText('A nombre de quién factura') as HTMLSelectElement).options].map(option => option.value).filter(Boolean),
    ['LUZ OMAIRA ARIAS GOMEZ', 'WILBER ORLANDO SILVA ORTIZ', 'CONSUMIDOR FINAL']
  );
  fireEvent.focus(within(form).getByRole('combobox', { name: 'Proveedor' }));
  assert.deepEqual(
    within(within(form).getByRole('listbox')).getAllByRole('option').map(option => option.textContent),
    ['Papelería', 'MERCADO']
  );
  fireEvent.change(within(form).getByRole('combobox', { name: 'Proveedor' }), { target: { value: 'm' } });
  assert.deepEqual(
    within(within(form).getByRole('listbox')).getAllByRole('option').map(option => option.textContent),
    ['MERCADO']
  );
  assert.equal(screen.queryByText('Total de egresos'), null);
  assert.equal(screen.queryByText('Filtrar por fecha'), null);
  assert.ok(screen.getByRole('columnheader', { name: 'DIAN' }));
  assert.ok(screen.getByRole('columnheader', { name: 'Punto de venta' }));
  assert.equal(screen.queryByRole('columnheader', { name: 'Reportada a la DIAN' }), null);
  assert.equal(screen.queryByRole('columnheader', { name: 'Suma en Punto de venta' }), null);
  assert.ok(within(screen.getByRole('table')).getByText('Papelería'));
  assert.ok(screen.getAllByText('Sí').length >= 1);
  assert.ok(screen.getAllByText('No').length >= 1);
  assert.ok(screen.getAllByRole('button', { name: 'Editar' }).length >= 1);
  assert.ok(screen.getAllByRole('button', { name: 'Quitar' }).length >= 1);
  fireEvent.change(within(form).getByLabelText('Valor'), { target: { value: '2500' } });
  fireEvent.change(within(form).getByLabelText('A nombre de quién factura'), { target: { value: 'CONSUMIDOR FINAL' } });
  fireEvent.click(within(form).getByRole('button', { name: 'Crear proveedor' }));
  const createDialog = screen.getByRole('dialog', { name: 'Nuevo proveedor' });
  fireEvent.change(within(createDialog).getByLabelText('Nombre del proveedor'), { target: { value: 'Nuevo' } });
  fireEvent.click(within(createDialog).getByRole('button', { name: 'Crear proveedor' }));
  await screen.findByText('Proveedor creado.');
  await chooseSupplier(form, 'MERCADO');
  fireEvent.click(within(form).getByRole('button', { name: 'Guardar' }));
  assert.equal(memory.added.length, 0);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  await waitFor(() => assert.equal(memory.added.length, 1));
  assert.equal(memory.added[0].invoiceName, 'CONSUMIDOR FINAL');
  assert.equal(memory.added[0].supplierId, 'sup-2');
  fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);
  fireEvent.change(screen.getByLabelText('Valor'), { target: { value: '3100' } });
  fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  await waitFor(() => assert.equal(memory.updated.length, 1));
  assert.equal(memory.updated[0].id, 'x1');
  assert.equal(memory.updated[0].expense.amount, 3100);
  fireEvent.click(screen.getAllByRole('button', { name: 'Quitar' })[1]);
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  await waitFor(() => assert.deepEqual(memory.removed, ['x2']));
  assert.ok(screen.getByText(/Egreso quitado/));
  assert.equal(document.querySelector('.app-toast')?.textContent?.includes('Egreso quitado'), true);
  cleanup();

  const closed = new MemoryExpenses();
  closed.failClosed = true;
  renderExpenses(closed);
  await screen.findByRole('table');
  await waitFor(() => assert.ok(screen.getByRole('combobox', { name: 'Proveedor' })));
  fireEvent.click(screen.getByRole('button', { name: 'Crear egreso' }));
  const closedForm = screen.getByRole('dialog');
  fireEvent.change(within(closedForm).getByLabelText('Valor'), { target: { value: '2500' } });
  await chooseSupplier(closedForm, 'Papelería');
  fireEvent.change(within(closedForm).getByLabelText('A nombre de quién factura'), { target: { value: 'WILBER ORLANDO SILVA ORTIZ' } });
  fireEvent.click(within(closedForm).getByRole('button', { name: 'Guardar' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
  await screen.findByText('Ese día ya está cerrado.');
  cleanup();

  const locked = new MemoryExpenses();
  locked.items = [
    { id: 'x1', date: '2026-12-22', amount: 4000, invoiceName: 'CONSUMIDOR FINAL', supplierId: 'sup-1', supplier: 'Papelería', reportedToDian: true, countsInTill: true, editable: true },
    { id: 'closed', date: '2026-12-18', amount: 1500, invoiceName: 'CONSUMIDOR FINAL', supplierId: 'sup-2', supplier: 'MERCADO', reportedToDian: false, countsInTill: true, editable: false }
  ];
  renderExpenses(locked);
  await screen.findByRole('table');
  const editButtons = screen.getAllByRole('button', { name: 'Editar' }) as HTMLButtonElement[];
  const deleteButtons = screen.getAllByRole('button', { name: 'Quitar' }) as HTMLButtonElement[];
  assert.equal(editButtons.some(button => button.disabled), true);
  assert.equal(deleteButtons.some(button => button.disabled), true);
  fireEvent.click(editButtons.find(button => button.disabled)!);
  fireEvent.click(deleteButtons.find(button => button.disabled)!);
  assert.equal(screen.queryByLabelText('Valor'), null);
  assert.equal(screen.queryByText('¿Quitar este egreso?'), null);
  assert.equal(locked.updated.length, 0);
  assert.equal(locked.removed.length, 0);
});

test('cash error subtracts expenses and the amount saved from the counted cash', () => {
  assert.equal(cashError(50000, 200000, 30000, 100000, 218000), 98000);
  assert.equal(derivedTill(218000, 98000), 120000);
});

test('saved cash can use the previous till plus the counted cash', () => {
  assert.equal(cashAvailable(575990, 400500), 976490);
  assert.equal(cashComplete(400500, 426000, 575990), true);
  assert.equal(cashComplete(400500, 976491, 575990), false);
  assert.equal(cashComplete(null, null), false);
});

test('cash status starts on 21 December 2026', () => {
  assert.equal(showsCashStatus('2026-12-20'), false);
  assert.equal(showsCashStatus('2026-12-21'), true);
});

test('the error column header shows the formula with an info icon', async () => {
  window.matchMedia = (query: string) =>
    ({
      matches: query.includes('64rem'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false
    }) as MediaQueryList;
  const memory = new MemoryAccounting();
  renderAt(
    '/point-of-sale/accounting',
    <CounterAccountingView
      getCounter={new GetCounterAccountingUseCase(memory)}
      recordCash={new RecordClosingCashUseCase(new MemoryCash())}
      recordTill={new RecordClosingTillUseCase(new MemoryCash())}
    />
  );
  const header = await screen.findByRole('columnheader', { name: /^Error/ });
  assert.equal(header.getAttribute('title'), null);
  assert.equal(header.querySelector('.closing-formula-bubble')?.textContent, 'Contado − (Saldo ant. + Efectivo − Egresos − Guarda)');
  const tillHeader = screen.getByRole('columnheader', { name: /^Saldo en caja/ });
  assert.equal(tillHeader.querySelector('.closing-formula-bubble')?.textContent, 'Contado − Error (+ resta, − suma)');
  assert.ok(header.querySelector('svg'));
  assert.equal(screen.getAllByRole('cell').some(cell => cell.getAttribute('title')), false);
});

test('accounting mappers keep the API payload', () => {
  assert.equal(toRouteAccounting(routeData).totals.sold, 9129375.6);
  assert.equal(toCounterAccounting({
    from: '2026-12-01',
    to: '2026-12-22',
    totals: { sold: 1, profit: 1, expenses: 0, byMethod: [cash] },
    closings: [closing({ id: 'c1', cashStatus: 'PENDING' })],
    cashToRecord: closing({ id: 'c1', cashStatus: 'PENDING' })
  }).closings[0].suggestedOpening, 50000);
});

test('entering counter accounting opens the pending cash modal even when that closing is outside the range', async () => {
  installDialog();
  const memory = new MemoryAccounting();
  const pending = closing({ id: 'older', cashStatus: 'PENDING', firstDate: '2026-11-19', lastDate: '2026-11-19', days: [{ date: '2026-11-19', sold: 0, profit: 0, byMethod: [], expensesTotal: 0 }] });
  memory.counterData = {
    ...memory.counterData,
    cashToRecord: pending,
    closings: [closing({ id: 'blocked', cashStatus: 'BLOCKED', firstDate: '2026-11-18', lastDate: '2026-11-18', days: [{ date: '2026-11-18', sold: 0, profit: 0, byMethod: [], expensesTotal: 0 }] })]
  };
  renderAt(
    '/point-of-sale/accounting',
    <CounterAccountingView getCounter={new GetCounterAccountingUseCase(memory)} recordCash={new RecordClosingCashUseCase(new MemoryCash())} recordTill={new RecordClosingTillUseCase(new MemoryCash())} />
  );
  await screen.findAllByLabelText('Efectivo contado');
  assert.ok(screen.getAllByText('19-11-2026').length > 0);
  const counted = screen.getAllByLabelText('Efectivo contado')[0] as HTMLInputElement;
  assert.equal(counted.disabled, false);
  fireEvent.change(counted, { target: { value: '1000' } });
  fireEvent.blur(counted);
  assert.equal(screen.queryByRole('button', { name: 'Confirmar' }), null);
  assert.equal(screen.queryByText('Incompleto'), null);
  assert.equal(screen.queryByText('Completo'), null);
});
