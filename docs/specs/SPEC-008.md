# SPEC-008 — Split payments at Punto de venta and accounting (screens)

**Status:** Proposed
**Language:** English
**Date:** 2026-12-09
**Branch:** `feat/split-payments-sales`
**Architecture:** [ADR-007](../adrs/ADR-007.md) on top of [ADR-001](../adrs/ADR-001.md).
**Document role:** Implementation guide for [PDR-008](../pdrs/PDR-008.md).
**API contract:** Core API [SPEC-007](../../../prime-sweets-api/docs/specs/SPEC-007.md) §5.

Do not copy this into `architecture/`, `model/`, or `flows/` until the screens land.

**Rule:** screens keep every current function and rule. Only the split payment, accounting, and decimal quantities (§4.3) are added. If a step would change what the seller sees or can do, stop and update PDR-008 first.

## 0. Impact summary

| Area | Today | After |
|---|---|---|
| Module | `src/modules/retail-sales` (RetailDay model) | `src/modules/counter-sales` (BusinessDay, PaymentSplit) |
| "Nueva venta" save | `addItem` per line with one method, then `sellSet` to build the invoice | One `POST /counter-sales` with lines, payments, and `printInvoice` |
| Payment dialog | `RetailPayDialog`: pick one method | `PaymentSplitDialog`: one tap = one method (as today) or "Dividir pago" |
| Day screen | Picker, lines, stepper (min = Nequi qty computed in client), delete, totals by cash/Nequi ids | Same screen. No minimum: a product has no method. Delete removes the whole line as today, plus a toast of what was removed per method; totals by method code |
| Close | `/retail-days` | `/business-days`, same statuses and labels |
| Counter invoice | `retailInvoiceDocumentHtml(document, methodName, heading)` | Same builder, renders `payments[]`; same headings |
| Ruta sale model | `items[].wholesalePrice`, `wholesaleCost`, `captureDate` | `captureDate` becomes `businessDate`. Price fields stay. |
| Purchase order sheet | Previous quantity and quantity per product | Supplier screen adds `Inventario anterior` (read-only) and `Inventario actual` (input) per variant, summed on group rows; order detail shows `Inventario`; unused `PurchaseOrderSheetView` removed (§4.1) |
| Accounting | Disabled menu item | `src/modules/accounting`, routes `/route/accounting` and `/point-of-sale/accounting`, one option in each sale style's menu (§4.2) |
| Decimal quantities | Typed as decimals; line value is price × quantity | Also typed as fractions; line value previewed with the API's rounding (§4.3) |

## 1. Endpoint mapping (one to one)

| Old call (UI) | New call |
|---|---|
| `GET /retail-days/today` | `GET /business-days/today` |
| `POST /retail-days/today/items` from the day picker | `POST /counter-sales/items` |
| `PATCH /retail-days/today/items/:productId` | `PATCH /counter-sales/items/:productId` |
| `DELETE /retail-days/today/items/:productId` | `DELETE /counter-sales/items/:productId` (whole line, as today; returns `removed` per method) |
| `POST /retail-days/today/items` loop + `POST /retail-days/today/sets` from "Nueva venta" | `POST /counter-sales` (once; returns `{ day, invoice }`) |
| `GET /retail-days?status=` | `GET /business-days?status=` |
| `POST /retail-days/review` | `POST /business-days/review` |
| — | `GET /accounting/route?from=&to=`, `GET /accounting/counter?from=&to=` |
| — | `POST /accounting/closings/:id/cash` |
| — | `GET /counter-expenses?from=&to=`, `POST /counter-expenses`, `PATCH /counter-expenses/:id`, `DELETE /counter-expenses/:id` |

## 2. Domain models (`counter-sales/domain`)

```ts
type PriceList = 'RETAIL' | 'WHOLESALE';            // replaces CounterSaleType

interface MethodTotal { paymentMethodId: string; code: string; name: string; total: number }
interface ListTotals { byMethod: MethodTotal[]; total: number; profit: number }
interface DayProduct {
  productId: string; productCode: string; productName: string; brandName: string; unitPrice: number; hasCost: boolean;
  quantity: number;          // the product's quantity that day; it belongs to no method
  totalPrice: number; profit: number;
}
interface BusinessDay {
  businessDate: string; status: 'UNREVIEWED' | 'REVIEWED'; editable: boolean; reviewedAt: string | null; reviewedByName: string | null;
  totals: { retail: ListTotals; wholesale: ListTotals; byMethod: MethodTotal[]; total: number; profit: number };
  products: Record<PriceList, DayProduct[]>;
}
interface BusinessDaySummary { businessDate: string; status: 'UNREVIEWED' | 'REVIEWED'; total: number; profit: number; byMethod: MethodTotal[]; reviewedAt: string | null; reviewedByName: string | null }
interface CounterSaleResult { day: BusinessDay; invoice: InvoiceDocumentModel | null }
```

`paymentSplit.ts` (pure, cents):

```ts
interface SplitRow { paymentMethodId: string; amountCents: number }
single(total, paymentMethodId): SplitRow[]       // today's one-tap flow
paid(rows): number                                // cents
missing(total, rows): number                      // may be negative (over)
canCharge(total, rows): boolean                   // rows > 0, missing === 0, every amount > 0, no repeated method
fillMissing(total, rows, index): SplitRow[]
toPayload(rows): { paymentMethodId: string; amount: number }[]   // amount = cents / 100
```

Quantity helpers move from `retail-sales/domain/quantity.ts` to `counter-sales/domain/quantity.ts` unchanged, typed with `PriceList`.

## 3. Ports, adapters, use cases

| Port | Methods | Adapter |
|---|---|---|
| `CounterSalePort` | `record({ priceList, printInvoice, items, payments })`, `addItem(priceList, productId, quantity)`, `setQuantity(priceList, productId, quantity)`, `removeProduct(priceList, productId) -> { day, removed }` | `HttpCounterSale` |
| `BusinessDayPort` | `getToday()`, `get(date)`, `list(status, page, pageSize)`, `review(dates)` | `HttpBusinessDay` |
| `CounterProductSearchPort` | unchanged behavior | `HttpCounterProductSearch` (renamed from `HttpRetailProductSearch`) |
| `AccountingPort` (accounting module) | `route(from, to)`, `counter(from, to)` | `HttpAccounting` |
| `ClosingCashPort` (accounting module) | `record(closingId, cash)`, `recordTill(closingId, till)` | `HttpClosingCash` |
| `CounterExpensePort` | `list(from, to)`, `add(expense)`, `update(id, expense)`, `remove(id)` | `HttpCounterExpense` |

Use cases (one per action), each replacing today's: `RecordCounterSale` (replaces `addRetailItem` loop + `sellRetailSet`), `AddCounterItem` (`addRetailItem` from the day), `SetCounterItemQuantity` (`setRetailItemQuantity`), `RemoveCounterProduct` (`removeRetailItem`), `GetBusinessDay` (`getTodayRetailDay`), `ListBusinessDays` (`listRetailDays`), `ReviewBusinessDays` (`reviewRetailDays`), `SearchCounterProducts` (`searchRetailProducts`), and, new in `accounting`, `GetRouteAccounting`, `GetCounterAccounting`, `RecordClosingCash`, `RecordClosingTill`, and, new in `counter-sales`, `ListCounterExpenses`, `AddCounterExpense`, `UpdateCounterExpense`, `DeleteCounterExpense`. Wire them in `src/app/composition.ts`.

Error mapping (`counterErrorKey.ts`, renamed from `retailErrorKey.ts`): same messages for the replaced codes (`INVALID_SALE_QUANTITY`, `PRODUCT_WITHOUT_PRICE`, `BUSINESS_DAY_CLOSED`, `BUSINESS_DAY_ALREADY_REVIEWED`, `COUNTER_PRODUCT_NOT_FOUND`, `PAYMENT_METHOD_UNKNOWN`); new keys for `PAYMENTS_DO_NOT_MATCH_TOTAL`, `COUNTER_SALE_REQUIRES_PAYMENT`, `DUPLICATE_PAYMENT_METHOD`, `INVALID_PAYMENT_AMOUNT`. Remove the `RETAIL_*` keys.

## 4. Views and hooks

| Today | After | Notes |
|---|---|---|
| `RetailCounterSaleView` | `CounterSaleView` | Same picker, lines, and print prompt. `saveWithMethod` loop and `finish → sellSet` replaced by one `record` with `printInvoice` decided by the existing prompt flow; print the returned `invoice` with the existing iframe printer. Keep today's headings. |
| `RetailPayDialog` | `PaymentSplitDialog` | Hook `usePaymentSplit(total, methods)`. Tap a method = `single(...)` and charge (today's flow). "Dividir pago", rows, Pagado/Falta, "Completar". |
| `RetailPrintDialog` | `PrintPromptDialog` | Unchanged behavior. |
| `RetailTodayView` | `CounterDayView` | Same layout. Rows from `BusinessDay.products[list]`. Totals from `BusinessDay.totals[list]` by method name. Delete `nequiQuantity`, `mergedRetailLines`, the cash/Nequi id lookups, and the add-or-set branching. |
| `RetailLines` | `CounterLines` | Same row, stepper, and delete. No minimum: the stepper edits `quantity` (retail stays a whole number, as today). Delete calls `removeProduct` and removes the whole product line, as today; always enabled while the day is editable. Then a toast from `removed.byMethod`: `Se quitó $6.000 en efectivo y $1.000 por Nequi` (one method: `Se quitó $3.000 en efectivo`). |
| `RetailTotals` | `CounterTotals` | Same block; receives `MethodTotal[]` and renders each by `name` instead of cash/Nequi props. |
| `RetailHistoryView` | `CloseDaysView` | Same screen and labels; subtotals from `byMethod`. |
| `RetailProductPicker` | `CounterProductPicker` | Unchanged behavior in both screens. |
| `RetailSection`, `NewSaleMenu`, `CounterTitleIcon`, `counterPaths` | Kept, moved, typed with `PriceList` | |
| `useRetailToday` | `useBusinessDay(priceList)` + `useCounterItems(priceList)` (add / set / remove; keeps `recentIds`, `pendingId`, `highlightId`, `notice` as today) | One action per hook (UI rule). |
| `retailErrorKey` | `counterErrorKey` | |
| `AppShell` accounting item (disabled) | Removed. A `Contabilidad` sub-link is added last in the Ruta section and last in the Punto de venta section. `Egresos` (`/point-of-sale/expenses`) goes before `Cerrar cuentas` | `sectionOf` already maps both paths to the right section. Remove the `accountingUnavailable` key and `.app-nav-disabled` if nothing else uses it. |
| — | `RouteAccountingView`, `CounterAccountingView` | See §4.2. |

`invoiceSheet.ts`: `retailInvoiceDocumentHtml(document, payments, heading)` takes `payments: { name, amount }[]` instead of one method name and prints one line per payment (one line when there is one payment, as today). `invoiceMapper.ts` reads `payments` from the counter document.

Ruta (`sales` module): no change. The API keeps the same JSON.

## 4.1 Purchasing: stock reference (PDR-008 §6.1)

Stock is per variant, keyed exactly like the draft lines of `SupplierDetailView` (product + stored item name).

| File | Change |
|---|---|
| `purchasing/domain/models/supplier.ts` | `SupplierProduct` adds `lastStockQuantity` and `previousStockQuantity` (`number \| null`, product sum); each `items[]` entry adds the same two fields |
| `purchasing/domain/models/purchaseOrder.ts` | `PurchaseOrder.stock: { productId, productCode, brandName, productName, itemName, quantity }[]` |
| `purchasingMapper.ts` | Map the new fields (missing → `null` / `[]`) |
| `purchasing.port.ts`, `httpPurchasing.ts`, `purchasing.useCases.ts` | `createPurchaseOrder(supplierId, lines, assortment, stock)` and `updatePurchaseOrder(orderId, lines, assortment, stock)` send `stock: [{ productId, itemName?, quantity }]` |
| `SupplierDetailView.tsx` | `DraftLine` adds `stock: string` (digits only; `initialDrafts` fills it from the item's `lastStockQuantity` when editing, blank otherwise). `PurchaseRows`: columns `inventoryPrevious` (item value; `previousStockQuantity` when editing, else `lastStockQuantity`) and `inventoryCurrent` (input) before the entry column; on a split group row both show the sum of its variants, read-only. `PurchaseCard`: same two values per line, sum on the head. `OrderLineDialog` adds an optional stock field. `onSave` sends one `stock` entry per line with non-blank stock (item name via `storedFlavor`, as lines), including lines with quantity 0; those variants also go in `assortment` (already the case). `order.total` and the summary ignore stock |
| `PurchaseOrderView.tsx` | Column `inventory`; rows are the union of lines and stock by product + item name (stock-only rows show quantity and cost blank) |
| `shared/i18n/purchasing.ts` | `inventoryPrevious`: `Inventario anterior` / `Previous stock`; `inventoryCurrent`: `Inventario actual` / `Current stock`; `inventory`: `Inventario` / `Stock`; error `PURCHASE_STOCK_INVALID` |
| **Removed:** `PurchaseOrderSheetView.tsx`, `PurchaseSheetPage` and route `/purchasing/:supplierId/order` in `App.tsx`, their tests in `purchasing.test.tsx`, and i18n keys used only there | Not linked from any screen |

No new module, port, or use case: the stock travels with the existing purchase-order calls.

## 4.2 Accounting (PDR-008 §6, §6.2, §6.3)

| Piece | Detail |
|---|---|
| `domain/models/accounting.ts` | `RouteAccounting`, `CounterAccounting`, `AccountingClosing`, `ClosingCash`: same fields as API SPEC-007 §5.4, including `tillBalance` and `cashEditable` |
| `domain/cashError.ts` | Live error `(opening + cash sold − expenses − saved) − counted`. Complete when counted, saved, and till are filled. Status is shown when `lastDate >= 2026-12-21` |
| `domain/monthRange.ts` | `currentMonthRange(today)` → day 1 through today, with `businessToday()` |
| `AccountingRangePicker` | Two date inputs in the same boxed filter as Egresos, kept in the URL as `from` and `to`. `from > to` shows an error and does not call the API |
| `RouteAccountingView` + `useRouteAccounting` | Totals and one row per delivery date |
| `CounterAccountingView` + `useCounterAccounting` | Totals with tinted cards, including expenses. Phone lists each closing as a tinted card. A PC lists the closings in a table with an expenses column. Exposes `reload` |
| `ClosingRow` + `useClosingCash` | A one-day closing has no accordion and shows its date as `DD-MM-YYYY`. A closing of several days has an accordion (`aria-expanded`, collapsed by default). Open, its days are extra rows of the same table. No nested table. Columns: Fecha, Vendido, Efectivo, Nequi, Egresos, Efectivo contado, Lo que guarda, Saldo en caja, Error, Estado. Counted cash, money put aside, and till balance are money inputs. Error updates while typing. The Error header has an info icon and the formula tooltip. From 21-12-2026, Estado is `Completo` or `Incompleto`; earlier last dates show `—`. Saving happens on blur, with no `ConfirmDialog`, and only when counted cash, money put aside, and till balance are filled. `BLOCKED` disables the cash inputs and shows the message. `NOT_TRACKED` still shows the till input, and blur does not save until the three amounts are filled. The latest recorded closing stays editable. If `cashToRecord` is outside the range, that row is listed first. Results use `ScreenToast` |
| `CounterExpensesView` + `useCounterExpenses`, `useAddCounterExpense`, `useUpdateCounterExpense`, `useDeleteCounterExpense` (in `counter-sales`) | `Crear egreso` and the edit icon open `CounterExpenseFormDialog`. The modal form has a date, one of the three invoice names, and an optional supplier. `ConfirmDialog` before save, edit, and delete. The range list is a table: date, invoice name, supplier, amount, `Sí` or `No` for DIAN, `Sí` or `No` for counting in Punto de venta, and icon actions to edit and remove. The date filters sit on the left. On a PC, the start and end labels stay on one row with their fields, and `Crear egreso` is centered in that row on the right. The screen does not show the range total. Shared range picker (`shared/ui/DateRangePicker`, also used by `AccountingRangePicker`) |

After saving, the view reloads the range and keeps open rows open. New error keys: `ACCOUNTING_RANGE_INVALID`, `EXPENSE_RANGE_INVALID`, `CLOSING_NOT_FOUND`, `CLOSING_NOT_TRACKED`, `CLOSING_CASH_ALREADY_RECORDED`, `PREVIOUS_CLOSING_PENDING`, `INVALID_CASH_AMOUNT`, `INVALID_EXPENSE`. Text in Spanish and English in `shared/i18n/accounting.ts`.

## 4.3 Decimal quantities (PDR-008 §6.4)

| Piece | Change |
|---|---|
| `shared/domain/fraction.ts` | `fractionToDecimal(text)`: `a/b` or `n a/b` → number with up to 3 decimals; `null` when it is not a valid fraction or gives 0 |
| `shared/domain/lineTotal.ts` | `lineTotal(unitPrice, quantity)`: same rule as API SPEC-007 §2.1, in cents |
| `sales/domain/quantity.ts`, `counter-sales/domain/quantity.ts` | `sanitize…` keeps one `/`, and one space between a whole number and a fraction (today it deletes spaces, which would read `1 1/2` as `11/2`). `parse…` accepts fractions through `fractionToDecimal`. Retail stays digits only |
| `QuantityField`, `RetailLines`, `RetailCounterSaleView` | On blur and Enter, replace a valid fraction with its decimal before saving. `inputMode="text"` where decimals are accepted, because the decimal keypad has no `/` |
| `previewLineTotal` (`saleLineName.ts`), `SaleLines.tsx`, `RetailCounterSaleView` line and total | Use `lineTotal`. Saved lines show the API's `totalPrice` and are never recalculated |
| `shared/domain/quantity.ts` | `formatQuantity` keeps up to 3 decimals, so `0.333` is shown as `0,333` |

## 5. Files

### 5.1 Removed

```text
src/modules/retail-sales/                                    -- whole folder after the move
  adapters/infrastructure/httpRetailDay.ts
  adapters/infrastructure/retailDayMapper.ts
  adapters/ui/hooks/useRetailToday.ts                        -- split into the hooks of §4
  application/ports/retailDay.port.ts
  application/use-cases/{addRetailItem,setRetailItemQuantity,removeRetailItem,sellRetailSet,
                         getTodayRetailDay,listRetailDays,reviewRetailDays}.useCase.ts
  domain/models/retailDay.ts
src/test/unit/retail.test.tsx                                -- cases ported to counter.test.tsx
i18n: keys used only by removed code
container fields: addRetailItem, setRetailItemQuantity, removeRetailItem, sellRetailSet,
                  getTodayRetailDay, listRetailDays, reviewRetailDays
```

### 5.2 Added

```text
src/modules/counter-sales/{domain,application,adapters}/...   -- §2–§4
src/modules/accounting/{domain,application,adapters}/...       -- §4.2
src/shared/i18n/counter.ts                                     -- renamed from retail.ts
src/shared/i18n/accounting.ts
src/test/unit/{counter,paymentSplit,accounting}.test.ts(x)
```

## 6. Build order

Follows API SPEC-007 §9.

1. `paymentSplit.ts` and its tests (no API needed).
2. Move the module to `counter-sales` with the new models, ports, and adapters (API step 3 available). Port `retail.test.tsx` cases first; they must pass unchanged in meaning.
3. `CounterSaleView` + `PaymentSplitDialog`; print the returned invoice.
4. `CounterDayView`, `CounterLines`, `CounterTotals`, `CloseDaysView` on the new endpoints.
5. Delete everything in §5.1. Architecture test forbids `modules/retail-sales`.
6. Purchase-order stock (§4.1), after API step 5.
7. Decimal quantities (§4.3), after API step 6.
8. Accounting module and menu links (§4.2), after API step 7: first Ruta, then Egresos, then Punto de venta.
9. Check every changed screen at the three widths (PDR-007 §2). Update `architecture/`, `model/`, `flows/`, `README.md`.

## 7. Tests

- Ported: every case of today's `retail.test.tsx` passes against the new adapters with the same expected behavior.
- `paymentSplit`: `single` charges the full total; split 6.000 + 4.000 can charge; 6.000 + 3.999,99 cannot; over cannot; repeated method cannot; cents with `0,1 + 0,2`.
- Day view: picker calls `addItem`; stepper calls `setQuantity` with no minimum; delete calls `removeProduct`, removes the whole row, and shows the toast with each method removed (one, two, cash only, Nequi only); totals rendered from `byMethod` names; closed day read-only.
- "Nueva venta": one tap on a method sends one payment; split sends two; print prompt and printed invoice as today, with one line per payment.
- Invoice sheet: one payment prints as today; two payments print two lines; no number.
- Purchasing stock: GALLETAS with Fresa 2, Limón 5, Chocolate 3 sends three stock entries and the group row shows 10; next order shows them as `Inventario anterior`; editing shows the previous order's values and fills the inputs; a product without variants has one input; letters are stripped; quantity 0 with stock still sends stock; blank stock is omitted; the detail shows stock-only variants; total ignores stock.
- Fractions: `1/4` → 0.25, `1/3` → 0.333, `1 1/2` → 1.5, `1/0` and `1/` invalid; not converted while typing, converted on blur and Enter; Detal still rejects `/`.
- `lineTotal`: the same cases as the API test. The payment dialog of a Por mayor sale with a decimal quantity asks for the rounded total.
- Menu: each section shows its own Contabilidad link and marks it as current; no general accounting item remains.
- Accounting, both pages: default range is day 1 of the month through today; changing a date calls the API with the new range; an inverted range does not call it; API numbers and order are rendered unchanged.
- Accounting, Punto de venta: a one-day closing has no accordion; a grouped closing starts collapsed and opens to show its days in the same columns, with no nested table; counted cash, money put aside, and till balance are inputs on the row; error updates while typing; blur saves with no confirmation; from 21-12-2026 status is Completo only when those three amounts are filled; earlier last dates show `—`; the Error header shows the formula tooltip and an info icon.
- Egresos: the create form is closed until `Crear egreso`; the modal uses the default date and checks; saving asks first; the table shows date, invoice name, supplier, amount, and centered `Sí` or `No` under the headers `DIAN` and `Punto de venta`; the edit and remove icons are centered in the actions column; the edit icon opens the modal with that expense and the remove icon asks first; when the expense day is closed, those two icons stay visible and disabled; a closed day shows its error; the list does not show a range total.
