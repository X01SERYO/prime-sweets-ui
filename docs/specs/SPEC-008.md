# SPEC-008 — Split payments at Punto de venta and accounting (screens)

**Status:** Proposed
**Language:** English
**Date:** 2026-12-09
**Branch:** `feat/split-payments-sales`
**Architecture:** [ADR-007](../adrs/ADR-007.md) on top of [ADR-001](../adrs/ADR-001.md).
**Document role:** Implementation guide for [PDR-008](../pdrs/PDR-008.md).
**API contract:** Core API [SPEC-007](../../../prime-sweets-api/docs/specs/SPEC-007.md) §5.

Do not copy this into `architecture/`, `model/`, or `flows/` until the screens land.

**Rule:** screens keep every current function and rule. Only the split payment is added (and accounting after confirmation). If a step would change what the seller sees or can do, stop and update PDR-008 first.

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
| Accounting | Disabled menu item | `src/modules/accounting`, route `/accounting`, after owner confirmation |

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
| — | `GET /accounting/summary?from=&to=` (after confirmation) |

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
| `AccountingPort` (accounting module) | `summary(from, to)` | `HttpAccounting` |

Use cases (one per action), each replacing today's: `RecordCounterSale` (replaces `addRetailItem` loop + `sellRetailSet`), `AddCounterItem` (`addRetailItem` from the day), `SetCounterItemQuantity` (`setRetailItemQuantity`), `RemoveCounterProduct` (`removeRetailItem`), `GetBusinessDay` (`getTodayRetailDay`), `ListBusinessDays` (`listRetailDays`), `ReviewBusinessDays` (`reviewRetailDays`), `SearchCounterProducts` (`searchRetailProducts`), and `GetAccountingSummary` (new). Wire them in `src/app/composition.ts`.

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
| `AppShell` accounting item (disabled) | Link to `/accounting` after confirmation | Remove `accountingUnavailable` key then. |
| — | `accounting/adapters/ui/views/AccountingView.tsx` + `useAccountingSummary` | After confirmation. Grid at ≥1280 px, two columns 640–1279 px, one column under 640 px. |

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
src/modules/accounting/{domain,application,adapters}/...       -- after confirmation
src/shared/i18n/counter.ts                                     -- renamed from retail.ts
src/shared/i18n/accounting.ts                                  -- after confirmation
src/test/unit/{counter,paymentSplit}.test.ts(x), accounting.test.tsx (after confirmation)
```

## 6. Build order

Follows API SPEC-007 §9.

1. `paymentSplit.ts` and its tests (no API needed).
2. Move the module to `counter-sales` with the new models, ports, and adapters (API step 3 available). Port `retail.test.tsx` cases first; they must pass unchanged in meaning.
3. `CounterSaleView` + `PaymentSplitDialog`; print the returned invoice.
4. `CounterDayView`, `CounterLines`, `CounterTotals`, `CloseDaysView` on the new endpoints.
5. Delete everything in §5.1. Architecture test forbids `modules/retail-sales`.
6. Purchase-order stock (§4.1), after API step 5.
7. Accounting module and menu, only after the owner confirms the content (API PDR-007 Q2).
8. Check every changed screen at the three widths (PDR-007 §2). Update `architecture/`, `model/`, `flows/`, `README.md`.

## 7. Tests

- Ported: every case of today's `retail.test.tsx` passes against the new adapters with the same expected behavior.
- `paymentSplit`: `single` charges the full total; split 6.000 + 4.000 can charge; 6.000 + 3.999,99 cannot; over cannot; repeated method cannot; cents with `0,1 + 0,2`.
- Day view: picker calls `addItem`; stepper calls `setQuantity` with no minimum; delete calls `removeProduct`, removes the whole row, and shows the toast with each method removed (one, two, cash only, Nequi only); totals rendered from `byMethod` names; closed day read-only.
- "Nueva venta": one tap on a method sends one payment; split sends two; print prompt and printed invoice as today, with one line per payment.
- Invoice sheet: one payment prints as today; two payments print two lines; no number.
- Purchasing stock: GALLETAS with Fresa 2, Limón 5, Chocolate 3 sends three stock entries and the group row shows 10; next order shows them as `Inventario anterior`; editing shows the previous order's values and fills the inputs; a product without variants has one input; letters are stripped; quantity 0 with stock still sends stock; blank stock is omitted; the detail shows stock-only variants; total ignores stock.
- Accounting (after confirmation): renders API numbers unchanged; default range is the current week.
