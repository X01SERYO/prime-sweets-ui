import assert from 'node:assert/strict';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, test } from 'vitest';
import { MemoryRouter } from 'react-router';
import { HttpRetailDay } from '@/modules/counter-sales/adapters/infrastructure/httpRetailDay';
import { HttpRetailProductSearch } from '@/modules/counter-sales/adapters/infrastructure/httpRetailProductSearch';
import { toRetailDay, toRetailDayPage, toRetailProductOption } from '@/modules/counter-sales/adapters/infrastructure/retailDayMapper';
import { counterGroupOfPath, counterSalePath, counterTodayPath } from '@/modules/counter-sales/adapters/ui/counterPaths';
import { retailErrorKey } from '@/modules/counter-sales/adapters/ui/hooks/retailErrorKey';
import { RetailHistoryView } from '@/modules/counter-sales/adapters/ui/views/RetailHistoryView';
import { RetailTodayView } from '@/modules/counter-sales/adapters/ui/views/RetailTodayView';
import type { RetailDayPort } from '@/modules/counter-sales/application/ports/retailDay.port';
import { AddRetailItemUseCase } from '@/modules/counter-sales/application/use-cases/addRetailItem.useCase';
import { GetTodayRetailDayUseCase } from '@/modules/counter-sales/application/use-cases/getTodayRetailDay.useCase';
import { ListRetailDaysUseCase } from '@/modules/counter-sales/application/use-cases/listRetailDays.useCase';
import { RemoveRetailItemUseCase } from '@/modules/counter-sales/application/use-cases/removeRetailItem.useCase';
import { ReviewRetailDaysUseCase } from '@/modules/counter-sales/application/use-cases/reviewRetailDays.useCase';
import { SearchRetailProductsUseCase } from '@/modules/counter-sales/application/use-cases/searchRetailProducts.useCase';
import { SetRetailItemQuantityUseCase } from '@/modules/counter-sales/application/use-cases/setRetailItemQuantity.useCase';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import type { RetailDayModel, RetailDayPage } from '@/modules/counter-sales/domain/models/retailDay';
import { parseCounterQuantity, parseRetailQuantity } from '@/modules/counter-sales/domain/quantity';
import { ListPaymentMethodsUseCase } from '@/modules/sales/application/use-cases/listPaymentMethods.useCase';
import { LocaleProvider } from '@/shared/i18n/locale';
import { HttpRequestError, type HttpClient } from '@/shared/infrastructure/http/httpClient';

const paymentMethods = new ListPaymentMethodsUseCase({
  list: async () => [
    { id: 'cash', code: 'CASH', name: 'Efectivo' },
    { id: 'nequi', code: 'NEQUI', name: 'Nequi' }
  ]
});

const cash = { paymentMethodId: 'cash', code: 'CASH', name: 'Efectivo', total: 1000 };

const apiDay = {
  businessDate: '2026-11-14',
  editable: true,
  status: 'UNREVIEWED',
  reviewedAt: null,
  reviewedByName: null,
  totals: {
    retail: { byMethod: [cash], total: 1000, profit: 200 },
    wholesale: { byMethod: [], total: 0, profit: 0 },
    byMethod: [cash],
    total: 1000,
    profit: 200
  },
  products: {
    retail: [
      {
        productId: 'p1',
        productCode: 'A1',
        brandName: 'ACME',
        productName: 'SODA',
        unitPrice: 500,
        quantity: 2,
        totalPrice: 1000,
        profit: 200,
        hasCost: false
      }
    ],
    wholesale: []
  }
};

const day: RetailDayModel = toRetailDay(apiDay);

const apiPage = {
  items: [
    {
      businessDate: '2026-11-14',
      status: 'UNREVIEWED',
      total: 1000,
      profit: 200,
      byMethod: [cash],
      reviewedAt: null,
      reviewedByName: null
    }
  ],
  total: 1,
  page: 1,
  pageSize: 10
};

const page: RetailDayPage = toRetailDayPage(apiPage);

function http(result: unknown, fail = false): HttpClient {
  const run = async () => {
    if (fail) {
      throw new HttpRequestError(409, 'closed', 'BUSINESS_DAY_CLOSED');
    }
    return result;
  };
  return { get: run, post: run, put: run, patch: run, delete: run, url: path => path };
}

class MemoryRetail implements RetailDayPort {
  async getToday() {
    return day;
  }
  async getDay() {
    return day;
  }
  async addItem() {
    return day;
  }
  async setQuantity() {
    return { day, removed: { byMethod: [], total: 0 } };
  }
  async removeItem() {
    return {
      day: { ...day, items: [], groups: { ...day.groups, RETAIL: { byMethod: [], total: 0, profit: 0 } } },
      removed: { byMethod: [{ code: 'CASH', name: 'Efectivo', amount: 1000 }], total: 1000 }
    };
  }
  async list() {
    return page;
  }
  async review() {}
  async record() {
    return { day, invoice: null, payments: [] };
  }
}

afterEach(() => cleanup());

test('retail quantity, mapping, and http reject bad values and map a day', async () => {
  assert.equal(parseRetailQuantity('2'), 2);
  assert.equal(parseRetailQuantity('0'), null);
  assert.equal(parseRetailQuantity('1.5'), null);
  assert.equal(parseCounterQuantity('1,25', 'WHOLESALE'), 1.25);
  assert.equal(parseCounterQuantity('1.5', 'RETAIL'), null);
  assert.equal(parseCounterQuantity('0', 'WHOLESALE'), null);
  assert.equal(toRetailDay(apiDay).items[0].hasCost, false);
  assert.equal(
    toRetailDay({
      ...apiDay,
      products: { retail: [], wholesale: [{ ...apiDay.products.retail[0], quantity: 0.5 }] }
    }).items[0].quantity,
    0.5
  );
  assert.throws(() => toRetailDay(null), RetailInvalidError);
  assert.throws(() => toRetailDay({ ...apiDay, products: { retail: [{}], wholesale: [] } }), RetailInvalidError);
  assert.equal(toRetailDayPage(apiPage).total, 1);
  assert.throws(() => toRetailDayPage({ items: [] }), RetailInvalidError);
  assert.equal(toRetailProductOption({ id: 'p1', code: 'A1', retailPrice: 10, retailCost: 0 }).hasCost, false);
  assert.throws(() => toRetailProductOption(null), RetailInvalidError);

  const client = new HttpRetailDay(http({ success: true, data: apiDay }));
  assert.equal((await client.getToday()).businessDate, '2026-11-14');
  assert.equal((await client.addItem('p1', 1)).totalAmount, 1000);
  const changed = new HttpRetailDay(
    http({ success: true, data: { day: apiDay, removed: { byMethod: [], total: 0 } } })
  );
  assert.equal((await changed.setQuantity('p1', 2)).day.items[0].quantity, 2);
  assert.equal((await changed.removeItem('p1')).day.businessDate, '2026-11-14');
  const listed = new HttpRetailDay(http({ success: true, data: apiPage }));
  assert.equal((await listed.list('UNREVIEWED', 1, 10)).items.length, 1);
  await listed.review(['2026-11-14']);
  await assert.rejects(() => new HttpRetailDay(http(null, true)).getToday(), RetailInvalidError);
  await assert.rejects(() => new HttpRetailDay(http({ success: false })).addItem('p1', 1), RetailInvalidError);
  const search = new HttpRetailProductSearch(http({ success: true, data: [{ id: 'p1', code: 'A1', retailPrice: 10, retailCost: 4 }] }));
  assert.equal((await search.search('sod'))[0].hasCost, true);
  await assert.rejects(() => new HttpRetailProductSearch(http({ success: false })).search('sod'), RetailInvalidError);

  const memory = new MemoryRetail();
  assert.equal(await new GetTodayRetailDayUseCase(memory).execute(), day);
  await assert.rejects(() => new AddRetailItemUseCase(memory).execute('', 1), RetailInvalidError);
  await assert.rejects(() => new SetRetailItemQuantityUseCase(memory).execute('p1', 0), RetailInvalidError);
  await assert.rejects(() => new RemoveRetailItemUseCase(memory).execute(' '), RetailInvalidError);
  await assert.rejects(() => new ReviewRetailDaysUseCase(memory).execute([]), RetailInvalidError);
  assert.equal((await new SearchRetailProductsUseCase({ search: async () => [] }).execute('a')).length, 0);
  assert.equal(retailErrorKey(new RetailInvalidError('PRODUCT_WITHOUT_PRICE')), 'retailNoPrice');
  assert.equal(retailErrorKey(new Error('x')), 'retailSaveFailed');
});

test('today retail screen adds, changes, and removes a product', async () => {
  HTMLElement.prototype.showPopover = () => undefined;
  HTMLElement.prototype.hidePopover = () => undefined;
  const memory = new MemoryRetail();
  render(
    <MemoryRouter>
    <LocaleProvider>
      <RetailTodayView
        saleType="RETAIL"
        getToday={new GetTodayRetailDayUseCase(memory)}
        searchProducts={new SearchRetailProductsUseCase({
          search: async query => {
            if (query === 'bad') {
              throw new RetailInvalidError();
            }
            if (query === 'sin') {
              return [{ id: 'p3', code: 'C3', brandName: 'JET', name: 'SIN', retailPrice: null, hasCost: false, wholesalePrice: null, hasWholesaleCost: false }];
            }
            if (query === 'vac') {
              return [];
            }
            return [{ id: 'p2', code: 'B2', brandName: 'JET', name: 'CHOC', retailPrice: 1500, hasCost: true, wholesalePrice: 1200, hasWholesaleCost: true }];
          }
        })}
        addItem={new AddRetailItemUseCase(memory)}
        setQuantity={new SetRetailItemQuantityUseCase(memory)}
        removeItem={new RemoveRetailItemUseCase(memory)}
        listPaymentMethods={paymentMethods}
      />
    </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText('SODA');
  const search = screen.getByRole('combobox');
  fireEvent.change(search, { target: { value: 'ab' } });
  fireEvent.submit(search.closest('form')!);
  await screen.findByText(/al menos 3/);
  fireEvent.change(search, { target: { value: 'bad' } });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  await screen.findByText(/no se pudo cargar la venta de hoy/i);
  fireEvent.change(search, { target: { value: 'vac' } });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  await screen.findByText(/ningún producto/i);
  fireEvent.change(search, { target: { value: 'sin' } });
  fireEvent.keyDown(search, { key: 'Enter' });
  fireEvent.click(await screen.findByRole('button', { name: /SIN/ }));
  fireEvent.change(search, { target: { value: 'cho' } });
  fireEvent.keyDown(search, { key: 'ArrowDown' });
  fireEvent.keyDown(search, { key: 'ArrowUp' });
  fireEvent.keyDown(search, { key: 'Escape' });
  fireEvent.keyDown(search, { key: 'Enter' });
  fireEvent.click(await screen.findByRole('button', { name: /CHOC/ }));
  await screen.findByText('SODA');
  const quantities = screen.getAllByLabelText('Cantidad');
  fireEvent.change(quantities[0], { target: { value: 'x' } });
  fireEvent.blur(quantities[0]);
  fireEvent.change(quantities[0], { target: { value: '4' } });
  fireEvent.keyDown(quantities[0], { key: 'Enter' });
  fireEvent.click(screen.getAllByRole('button', { name: 'Disminuir cantidad' })[0]);
  await screen.findByText('SODA');
  fireEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
  await screen.findByText(/Se quitó/);
  await screen.findByText(/Aún no vendes nada hoy/);
});

test('retail screens show a closed day and a failed load', async () => {
  const closed: RetailDayModel = {
    ...day,
    editable: false,
    status: 'REVIEWED',
    reviewedAt: '2026-11-14T12:00:00Z',
    reviewedByName: 'Ana'
  };
  const closedPort = new MemoryRetail();
  closedPort.getToday = async () => closed;
  render(
    <MemoryRouter>
    <LocaleProvider>
      <RetailTodayView
        saleType="RETAIL"
        getToday={new GetTodayRetailDayUseCase(closedPort)}
        searchProducts={new SearchRetailProductsUseCase({ search: async () => [] })}
        addItem={new AddRetailItemUseCase(closedPort)}
        setQuantity={new SetRetailItemQuantityUseCase(closedPort)}
        removeItem={new RemoveRetailItemUseCase(closedPort)}
        listPaymentMethods={paymentMethods}
      />
    </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText('Revisado por');
  await screen.findByText('Ana');
  cleanup();

  const failing = new MemoryRetail();
  failing.getToday = async () => {
    throw new RetailInvalidError('BUSINESS_DAY_CLOSED');
  };
  failing.list = async () => {
    throw new RetailInvalidError('BUSINESS_DAY_ALREADY_REVIEWED');
  };
  render(
    <MemoryRouter>
    <LocaleProvider>
      <RetailTodayView
        saleType="RETAIL"
        getToday={new GetTodayRetailDayUseCase(failing)}
        searchProducts={new SearchRetailProductsUseCase({ search: async () => [] })}
        addItem={new AddRetailItemUseCase(failing)}
        setQuantity={new SetRetailItemQuantityUseCase(failing)}
        removeItem={new RemoveRetailItemUseCase(failing)}
        listPaymentMethods={paymentMethods}
      />
    </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText(/no se pudo cargar la venta de hoy/i);
  cleanup();

  render(
    <MemoryRouter>
      <LocaleProvider>
        <RetailHistoryView listDays={new ListRetailDaysUseCase(failing)} reviewDays={new ReviewRetailDaysUseCase(failing)} />
      </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText(/no se pudo cargar los días/i);
});

test('retail history selects a day and confirms the review', async () => {
  HTMLElement.prototype.showPopover = () => undefined;
  HTMLElement.prototype.hidePopover = () => undefined;
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
  const memory = new MemoryRetail();
  render(
    <MemoryRouter>
      <LocaleProvider>
        <RetailHistoryView listDays={new ListRetailDaysUseCase(memory)} reviewDays={new ReviewRetailDaysUseCase(memory)} />
      </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText(/sin revisar/i);
  fireEvent.click(screen.getByRole('checkbox', { name: /seleccionar página/i }));
  fireEvent.click(screen.getByRole('button', { name: /confirmar \(1\)/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar revisión' }));
  await screen.findByText(/días revisados/);
  fireEvent.click(screen.getByRole('tab', { name: 'Revisado' }));
  fireEvent.change(screen.getByLabelText('Por página'), { target: { value: '20' } });
});

test('close history hides a day with nothing sold', async () => {
  const memory = new MemoryRetail();
  memory.list = async () => ({
    items: [
      {
        businessDate: '2026-11-19',
        status: 'UNREVIEWED',
        totalAmount: 0,
        totalProfit: 0,
        cashAmount: 0,
        nequiAmount: 0,
        byMethod: [],
        reviewedAt: null,
        reviewedByName: null
      },
      ...page.items
    ],
    total: 2,
    page: 1,
    pageSize: 10
  });
  render(
    <MemoryRouter>
      <LocaleProvider>
        <RetailHistoryView listDays={new ListRetailDaysUseCase(memory)} reviewDays={new ReviewRetailDaysUseCase(memory)} />
      </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText('sáb, 14 de nov');
  assert.equal(screen.queryByText(/19 de nov/), null);
  assert.equal(document.querySelectorAll('.retail-history-list li').length, 1);
});

test('reviewed history shows the day totals and keeps the reviewer quiet', async () => {
  const memory = new MemoryRetail();
  memory.list = async status =>
    status === 'REVIEWED'
      ? {
          items: [
            {
              businessDate: '2026-12-12',
              status: 'REVIEWED',
              totalAmount: 331400,
              totalProfit: 51502,
              cashAmount: 215350,
              nequiAmount: 116050,
              byMethod: [
                { paymentMethodId: 'nequi', code: 'NEQUI', name: 'Nequi', total: 116050 },
                { paymentMethodId: 'cash', code: 'CASH', name: 'Efectivo', total: 215350 }
              ],
              reviewedAt: '2026-12-12T20:59:00.000Z',
              reviewedByName: 'Ana'
            }
          ],
          total: 1,
          page: 1,
          pageSize: 10
        }
      : page;
  render(
    <MemoryRouter initialEntries={['/point-of-sale/close?status=REVIEWED']}>
      <LocaleProvider>
        <RetailHistoryView listDays={new ListRetailDaysUseCase(memory)} reviewDays={new ReviewRetailDaysUseCase(memory)} />
      </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText('$ 331.400');
  assert.ok(screen.getByText('$ 51.502'));
  assert.ok(screen.getByText('$ 215.350'));
  assert.ok(screen.getByText('$ 116.050'));
  assert.deepEqual(
    [...document.querySelectorAll('.retail-history-metric small')].map(node => node.textContent),
    ['Vendido', 'Ganancia', 'Efectivo', 'Nequi']
  );
  assert.ok(screen.getByText('Ana'));
  assert.equal(screen.queryByText('Revisado por'), null);
  assert.equal(document.querySelector('.retail-review-who')?.textContent, 'Ana');
});

test('retail review reports a day that was already reviewed', async () => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  const memory = new MemoryRetail();
  memory.review = async () => {
    throw new RetailInvalidError('BUSINESS_DAY_ALREADY_REVIEWED');
  };
  render(
    <MemoryRouter>
      <LocaleProvider>
        <RetailHistoryView listDays={new ListRetailDaysUseCase(memory)} reviewDays={new ReviewRetailDaysUseCase(memory)} />
      </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText(/seleccionar página/i);
  fireEvent.click(screen.getByRole('checkbox', { name: /seleccionar página/i }));
  fireEvent.click(screen.getByRole('button', { name: /confirmar \(1\)/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar revisión' }));
  await screen.findByText(/ya estaba revisado/i);
});

test('wholesale screen lists only its group and the counter routes match the menu', async () => {
  assert.equal(counterTodayPath('RETAIL'), '/point-of-sale/retail');
  assert.equal(counterTodayPath('WHOLESALE'), '/point-of-sale/wholesale');
  assert.equal(counterSalePath('WHOLESALE'), '/point-of-sale/wholesale/sale');
  assert.equal(counterGroupOfPath('/point-of-sale/wholesale/sale'), 'WHOLESALE');
  assert.equal(counterGroupOfPath('/point-of-sale/close'), null);

  const mixed: RetailDayModel = {
    ...day,
    items: [
      day.items[0],
      { ...day.items[0], productId: 'p9', productCode: 'W9', productName: 'CAJA', saleType: 'WHOLESALE', unitPrice: 800 }
    ],
    groups: {
      RETAIL: day.groups.RETAIL,
      WHOLESALE: { byMethod: [{ paymentMethodId: 'cash', code: 'CASH', name: 'Efectivo', total: 800 }], total: 800, profit: 100 }
    }
  };
  const memory = new MemoryRetail();
  memory.getToday = async () => mixed;
  render(
    <MemoryRouter>
      <LocaleProvider>
        <RetailTodayView
          saleType="WHOLESALE"
          getToday={new GetTodayRetailDayUseCase(memory)}
          searchProducts={new SearchRetailProductsUseCase({ search: async () => [] })}
          addItem={new AddRetailItemUseCase(memory)}
          setQuantity={new SetRetailItemQuantityUseCase(memory)}
          removeItem={new RemoveRetailItemUseCase(memory)}
          listPaymentMethods={paymentMethods}
        />
      </LocaleProvider>
    </MemoryRouter>
  );
  await screen.findByText('CAJA');
  assert.equal(screen.queryByText('SODA'), null);
});
