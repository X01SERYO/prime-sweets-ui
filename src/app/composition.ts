import { HttpProductSearch } from '@/modules/catalog/adapters/infrastructure/httpProductSearch';
import { HttpCustomerCommand } from '@/modules/customers/adapters/infrastructure/httpCustomerCommand';
import { HttpCustomerQuery } from '@/modules/customers/adapters/infrastructure/httpCustomerQuery';
import { CreateCustomerUseCase } from '@/modules/customers/application/use-cases/createCustomer.useCase';
import { UpdateCustomerUseCase } from '@/modules/customers/application/use-cases/updateCustomer.useCase';
import { GetCustomerUseCase } from '@/modules/customers/application/use-cases/getCustomer.useCase';
import { SearchCustomersUseCase } from '@/modules/customers/application/use-cases/searchCustomers.useCase';
import { HttpCatalogProduct } from '@/modules/catalog/adapters/infrastructure/httpCatalogProduct';
import { SearchCatalogProductsUseCase } from '@/modules/catalog/application/use-cases/searchCatalogProducts.useCase';
import { PrintPriceListUseCase } from '@/modules/catalog/application/use-cases/printPriceList.useCase';
import { BrowserPriceListPrint } from '@/modules/catalog/adapters/infrastructure/browserPriceListPrint';
import { SearchProductsUseCase } from '@/modules/catalog/application/use-cases/searchProducts.useCase';
import { HttpBrand } from '@/modules/catalog/adapters/infrastructure/httpBrand';
import { CreateBrandUseCase } from '@/modules/catalog/application/use-cases/createBrand.useCase';
import { CreateCatalogProductUseCase } from '@/modules/catalog/application/use-cases/createCatalogProduct.useCase';
import { ListBrandsUseCase } from '@/modules/catalog/application/use-cases/listBrands.useCase';
import { UpdateCatalogProductUseCase } from '@/modules/catalog/application/use-cases/updateCatalogProduct.useCase';
import { BrowserSessionStore } from '@/modules/identity/adapters/infrastructure/browserSessionStore';
import { HttpAuth } from '@/modules/identity/adapters/infrastructure/httpAuth';
import { LoginUseCase } from '@/modules/identity/application/use-cases/login.useCase';
import { LogoutUseCase } from '@/modules/identity/application/use-cases/logout.useCase';
import type { SessionStorePort } from '@/modules/identity/application/ports/sessionStore.port';
import { HttpSale } from '@/modules/sales/adapters/infrastructure/httpSale';
import { AddSaleItemUseCase } from '@/modules/sales/application/use-cases/addSaleItem.useCase';
import { ConfirmSaleUseCase } from '@/modules/sales/application/use-cases/confirmSale.useCase';
import { ReopenSaleUseCase } from '@/modules/sales/application/use-cases/reopenSale.useCase';
import { CreateDraftSaleUseCase } from '@/modules/sales/application/use-cases/createDraftSale.useCase';
import { SetSaleDeliveryDateUseCase } from '@/modules/sales/application/use-cases/setSaleDeliveryDate.useCase';
import { AssignSaleCustomerUseCase } from '@/modules/sales/application/use-cases/assignSaleCustomer.useCase';
import { GetSaleUseCase } from '@/modules/sales/application/use-cases/getSale.useCase';
import { ListSalesByDeliveryDateUseCase } from '@/modules/sales/application/use-cases/listSalesByDeliveryDate.useCase';
import { ListDraftSalesUseCase } from '@/modules/sales/application/use-cases/listDraftSales.useCase';
import { RemoveSaleItemUseCase } from '@/modules/sales/application/use-cases/removeSaleItem.useCase';
import { UpdateSaleItemNameUseCase } from '@/modules/sales/application/use-cases/updateSaleItemName.useCase';
import { UpdateSaleItemQuantityUseCase } from '@/modules/sales/application/use-cases/updateSaleItemQuantity.useCase';
import { DeleteSaleUseCase } from '@/modules/sales/application/use-cases/deleteSale.useCase';
import { VoidSaleUseCase } from '@/modules/sales/application/use-cases/voidSale.useCase';
import { BrowserInvoiceImage } from '@/modules/fulfillment-output/adapters/infrastructure/browserInvoiceImage';
import { BrowserInvoicePrint } from '@/modules/fulfillment-output/adapters/infrastructure/browserInvoicePrint';
import { HttpInvoiceQuery } from '@/modules/fulfillment-output/adapters/infrastructure/httpInvoiceQuery';
import { HttpLoadSheetQuery } from '@/modules/fulfillment-output/adapters/infrastructure/httpLoadSheetQuery';
import { GenerateInvoiceUseCase } from '@/modules/fulfillment-output/application/use-cases/generateInvoice.useCase';
import { ListInvoicesUseCase } from '@/modules/fulfillment-output/application/use-cases/listInvoices.useCase';
import { ListLoadSheetUseCase } from '@/modules/fulfillment-output/application/use-cases/listLoadSheet.useCase';
import { PrintInvoicesUseCase } from '@/modules/fulfillment-output/application/use-cases/printInvoices.useCase';
import { ShareInvoiceImageUseCase } from '@/modules/fulfillment-output/application/use-cases/shareInvoiceImage.useCase';
import { HttpRetailDay } from '@/modules/counter-sales/adapters/infrastructure/httpRetailDay';
import { HttpPaymentMethod } from '@/modules/sales/adapters/infrastructure/httpPaymentMethod';
import { ListPaymentMethodsUseCase } from '@/modules/sales/application/use-cases/listPaymentMethods.useCase';
import { SellRetailSetUseCase } from '@/modules/counter-sales/application/use-cases/sellRetailSet.useCase';
import { HttpRetailProductSearch } from '@/modules/counter-sales/adapters/infrastructure/httpRetailProductSearch';
import { AddRetailItemUseCase } from '@/modules/counter-sales/application/use-cases/addRetailItem.useCase';
import { GetTodayRetailDayUseCase } from '@/modules/counter-sales/application/use-cases/getTodayRetailDay.useCase';
import { ListRetailDaysUseCase } from '@/modules/counter-sales/application/use-cases/listRetailDays.useCase';
import { RemoveRetailItemUseCase } from '@/modules/counter-sales/application/use-cases/removeRetailItem.useCase';
import { ReviewRetailDaysUseCase } from '@/modules/counter-sales/application/use-cases/reviewRetailDays.useCase';
import { SearchRetailProductsUseCase } from '@/modules/counter-sales/application/use-cases/searchRetailProducts.useCase';
import { SetRetailItemQuantityUseCase } from '@/modules/counter-sales/application/use-cases/setRetailItemQuantity.useCase';
import { HttpAccounting } from '@/modules/accounting/adapters/infrastructure/httpAccounting';
import { HttpClosingCash } from '@/modules/accounting/adapters/infrastructure/httpClosingCash';
import { GetCounterAccountingUseCase } from '@/modules/accounting/application/use-cases/getCounterAccounting.useCase';
import { GetRouteAccountingUseCase } from '@/modules/accounting/application/use-cases/getRouteAccounting.useCase';
import { RecordClosingCashUseCase } from '@/modules/accounting/application/use-cases/recordClosingCash.useCase';
import { RecordClosingTillUseCase } from '@/modules/accounting/application/use-cases/recordClosingTill.useCase';

import { HttpCounterExpense } from '@/modules/counter-sales/adapters/infrastructure/httpCounterExpense';
import { AddCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/addCounterExpense.useCase';
import { DeleteCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/deleteCounterExpense.useCase';
import { ListCounterExpensesUseCase } from '@/modules/counter-sales/application/use-cases/listCounterExpenses.useCase';
import { UpdateCounterExpenseUseCase } from '@/modules/counter-sales/application/use-cases/updateCounterExpense.useCase';
import { HttpPurchasing } from '@/modules/purchasing/adapters/infrastructure/httpPurchasing';
import {
  CreatePurchaseOrderUseCase,
  CreateSupplierUseCase,
  GetPurchaseOrderUseCase,
  GetSupplierUseCase,
  ListPurchaseOrdersUseCase,
  ListSuppliersUseCase,
  RenameSupplierUseCase,
  SetSupplierProductsUseCase,
  UpdatePurchaseOrderUseCase
} from '@/modules/purchasing/application/use-cases/purchasing.useCases';
import { env } from '@/shared/config/env';
import { createHttpClient, type HttpClient } from '@/shared/infrastructure/http/httpClient';

export interface AppContainer {
  http: HttpClient;
  apiBaseUrl: string;
  sessionStore: SessionStorePort;
  login: LoginUseCase;
  logout: LogoutUseCase;
  searchProducts: SearchProductsUseCase;
  searchCatalogProducts: SearchCatalogProductsUseCase;
  printPriceList: PrintPriceListUseCase;
  updateCatalogProduct: UpdateCatalogProductUseCase;
  createCatalogProduct: CreateCatalogProductUseCase;
  listBrands: ListBrandsUseCase;
  createBrand: CreateBrandUseCase;
  searchCustomers: SearchCustomersUseCase;
  getCustomer: GetCustomerUseCase;
  createCustomer: CreateCustomerUseCase;
  updateCustomer: UpdateCustomerUseCase;
  listDraftSales: ListDraftSalesUseCase;
  getSale: GetSaleUseCase;
  listDeliverySales: ListSalesByDeliveryDateUseCase;
  createDraftSale: CreateDraftSaleUseCase;
  setSaleDeliveryDate: SetSaleDeliveryDateUseCase;
  assignSaleCustomer: AssignSaleCustomerUseCase;
  addSaleItem: AddSaleItemUseCase;
  updateSaleItemQuantity: UpdateSaleItemQuantityUseCase;
  updateSaleItemName: UpdateSaleItemNameUseCase;
  removeSaleItem: RemoveSaleItemUseCase;
  confirmSale: ConfirmSaleUseCase;
  reopenSale: ReopenSaleUseCase;
  voidSale: VoidSaleUseCase;
  deleteSale: DeleteSaleUseCase;
  listLoadSheet: ListLoadSheetUseCase;
  listInvoices: ListInvoicesUseCase;
  generateInvoice: GenerateInvoiceUseCase;
  printInvoices: PrintInvoicesUseCase;
  shareInvoice: ShareInvoiceImageUseCase;
  getTodayRetailDay: GetTodayRetailDayUseCase;
  searchRetailProducts: SearchRetailProductsUseCase;
  addRetailItem: AddRetailItemUseCase;
  setRetailItemQuantity: SetRetailItemQuantityUseCase;
  removeRetailItem: RemoveRetailItemUseCase;
  sellRetailSet: SellRetailSetUseCase;
  listPaymentMethods: ListPaymentMethodsUseCase;
  listRetailDays: ListRetailDaysUseCase;
  reviewRetailDays: ReviewRetailDaysUseCase;
  listCounterExpenses: ListCounterExpensesUseCase;
  addCounterExpense: AddCounterExpenseUseCase;
  updateCounterExpense: UpdateCounterExpenseUseCase;
  deleteCounterExpense: DeleteCounterExpenseUseCase;
  getRouteAccounting: GetRouteAccountingUseCase;
  getCounterAccounting: GetCounterAccountingUseCase;
  recordClosingCash: RecordClosingCashUseCase;
  recordClosingTill: RecordClosingTillUseCase;
  listSuppliers: ListSuppliersUseCase;
  createSupplier: CreateSupplierUseCase;
  renameSupplier: RenameSupplierUseCase;
  getSupplier: GetSupplierUseCase;
  setSupplierProducts: SetSupplierProductsUseCase;
  createPurchaseOrder: CreatePurchaseOrderUseCase;
  updatePurchaseOrder: UpdatePurchaseOrderUseCase;
  listPurchaseOrders: ListPurchaseOrdersUseCase;
  getPurchaseOrder: GetPurchaseOrderUseCase;
}

export function createAppContainer(): AppContainer {
  const sessionStore = new BrowserSessionStore();
  const http = createHttpClient(
    env.apiBaseUrl,
    () => sessionStore.read()?.token ?? null,
    () => sessionStore.clear()
  );
  const auth = new HttpAuth(http);
  const purchasing = new HttpPurchasing(http);
  const accounting = new HttpAccounting(http);
  const expenses = new HttpCounterExpense(http);
  return {
    apiBaseUrl: env.apiBaseUrl,
    http,
    sessionStore,
    login: new LoginUseCase(auth, sessionStore),
    logout: new LogoutUseCase(auth, sessionStore),
    searchProducts: new SearchProductsUseCase(new HttpProductSearch(http)),
    searchCatalogProducts: new SearchCatalogProductsUseCase(new HttpCatalogProduct(http)),
    printPriceList: new PrintPriceListUseCase(new HttpCatalogProduct(http), new BrowserPriceListPrint()),
    updateCatalogProduct: new UpdateCatalogProductUseCase(new HttpCatalogProduct(http)),
    createCatalogProduct: new CreateCatalogProductUseCase(new HttpCatalogProduct(http)),
    listBrands: new ListBrandsUseCase(new HttpBrand(http)),
    createBrand: new CreateBrandUseCase(new HttpBrand(http)),
    searchCustomers: new SearchCustomersUseCase(new HttpCustomerQuery(http)),
    getCustomer: new GetCustomerUseCase(new HttpCustomerQuery(http)),
    createCustomer: new CreateCustomerUseCase(new HttpCustomerCommand(http)),
    updateCustomer: new UpdateCustomerUseCase(new HttpCustomerCommand(http)),
    listDraftSales: new ListDraftSalesUseCase(new HttpSale(http)),
    getSale: new GetSaleUseCase(new HttpSale(http)),
    listDeliverySales: new ListSalesByDeliveryDateUseCase(new HttpSale(http), new HttpCustomerQuery(http)),
    createDraftSale: new CreateDraftSaleUseCase(new HttpSale(http)),
    setSaleDeliveryDate: new SetSaleDeliveryDateUseCase(new HttpSale(http)),
    assignSaleCustomer: new AssignSaleCustomerUseCase(new HttpSale(http)),
    addSaleItem: new AddSaleItemUseCase(new HttpSale(http)),
    updateSaleItemQuantity: new UpdateSaleItemQuantityUseCase(new HttpSale(http)),
    updateSaleItemName: new UpdateSaleItemNameUseCase(new HttpSale(http)),
    removeSaleItem: new RemoveSaleItemUseCase(new HttpSale(http)),
    confirmSale: new ConfirmSaleUseCase(new HttpSale(http)),
    reopenSale: new ReopenSaleUseCase(new HttpSale(http)),
    voidSale: new VoidSaleUseCase(new HttpSale(http)),
    deleteSale: new DeleteSaleUseCase(new HttpSale(http)),
    listLoadSheet: new ListLoadSheetUseCase(new HttpLoadSheetQuery(http)),
    listInvoices: new ListInvoicesUseCase(new HttpInvoiceQuery(http)),
    generateInvoice: new GenerateInvoiceUseCase(new HttpInvoiceQuery(http)),
    printInvoices: new PrintInvoicesUseCase(new GenerateInvoiceUseCase(new HttpInvoiceQuery(http)), new BrowserInvoicePrint()),
    shareInvoice: new ShareInvoiceImageUseCase(new GenerateInvoiceUseCase(new HttpInvoiceQuery(http)), new BrowserInvoiceImage()),
    getTodayRetailDay: new GetTodayRetailDayUseCase(new HttpRetailDay(http)),
    searchRetailProducts: new SearchRetailProductsUseCase(new HttpRetailProductSearch(http)),
    addRetailItem: new AddRetailItemUseCase(new HttpRetailDay(http)),
    setRetailItemQuantity: new SetRetailItemQuantityUseCase(new HttpRetailDay(http)),
    removeRetailItem: new RemoveRetailItemUseCase(new HttpRetailDay(http)),
    sellRetailSet: new SellRetailSetUseCase(new HttpRetailDay(http)),
    listPaymentMethods: new ListPaymentMethodsUseCase(new HttpPaymentMethod(http)),
    listRetailDays: new ListRetailDaysUseCase(new HttpRetailDay(http)),
    reviewRetailDays: new ReviewRetailDaysUseCase(new HttpRetailDay(http)),
    listCounterExpenses: new ListCounterExpensesUseCase(expenses),
    addCounterExpense: new AddCounterExpenseUseCase(expenses),
    updateCounterExpense: new UpdateCounterExpenseUseCase(expenses),
    deleteCounterExpense: new DeleteCounterExpenseUseCase(expenses),
    getRouteAccounting: new GetRouteAccountingUseCase(accounting),
    getCounterAccounting: new GetCounterAccountingUseCase(accounting),
    recordClosingCash: new RecordClosingCashUseCase(new HttpClosingCash(http)),
    recordClosingTill: new RecordClosingTillUseCase(new HttpClosingCash(http)),
    listSuppliers: new ListSuppliersUseCase(purchasing),
    createSupplier: new CreateSupplierUseCase(purchasing),
    renameSupplier: new RenameSupplierUseCase(purchasing),
    getSupplier: new GetSupplierUseCase(purchasing),
    setSupplierProducts: new SetSupplierProductsUseCase(purchasing),
    createPurchaseOrder: new CreatePurchaseOrderUseCase(purchasing),
    updatePurchaseOrder: new UpdatePurchaseOrderUseCase(purchasing),
    listPurchaseOrders: new ListPurchaseOrdersUseCase(purchasing),
    getPurchaseOrder: new GetPurchaseOrderUseCase(purchasing)
  };
}
