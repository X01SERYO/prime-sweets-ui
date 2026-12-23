# Client model (current)

**Sources:** `src/shared/config/env.ts`, `src/shared/infrastructure/http/httpClient.ts`, `src/app/composition.ts`, and the domain models of each module.

The client models the session, the product hit, the customer, the Ruta sale and its lines, the delivery-day row, the counter day, the payment split, the counter expense, the accounting figures, the load sheet, the invoice summary and document, and the supplier with its purchase order. There is no Sales Day model.

## Product hit

`src/modules/catalog/domain/models/productHit.ts`, mapped from `GET /products/search`.

| Field | API source |
|---|---|
| `id` | `id` |
| `name` | `name`, or null |
| `code` | `alegraId` |
| `wholesalePrice` | `wholesalePrice`, number or numeric string, otherwise null |

The search response does not include the brand name. `brandName` from the SPEC is not stored on this hit.

## Environment

| Field | Source | Meaning |
|---|---|---|
| `apiBaseUrl` | `import.meta.env.VITE_API_BASE_URL` | Core API origin. Falls back to `http://localhost:4000` when the variable is missing. |

`.env.example` documents the variable. `.env` is local and is not committed.

## HTTP client

| Operation | Behavior |
|---|---|
| `get(path)` | `GET {apiBaseUrl}{path}` with the bearer token when a session exists. Parses JSON on a 2xx response. |
| `post(path, body)` | `POST` with `Content-Type: application/json`. Same success and error behavior as `get`. |
| `put`, `patch`, `delete` | Same success and error behavior as `get`. |

A non-2xx response throws `HttpRequestError` with `status`, `message`, and `code` when the body sends them. Feature mappers turn the JSON into domain models.

## Composition

`AppContainer` wires the HTTP client and the use cases for identity, catalog, customers, sales, counter sales, expenses, accounting, closing cash, the load sheet, invoices, and purchasing. `App` uses those use cases. It does not call the API itself.

## Sale

`src/modules/sales/domain/models/sale.ts`.

| Field | Meaning |
|---|---|
| `sellerId` | User id stored by the API from the session |
| `businessDate` | Business day the sale was taken |
| `deliveryDate` | Delivery day. The home, Entregas, and Cargue filter by this date |
| `status` | `DRAFT`, `CONFIRMED`, or `VOIDED` |
| `invoiceNumber` | Present after confirmation. Kept when the sale is voided |

A voided invoice document adds `voided: true`. The preview uses it for the diagonal mark and hides print.

Ruta quantity fields accept a decimal or a fraction such as `1/4`. `parseQuantity` turns the fraction into a number with up to 3 decimals.

## Counter day

`src/modules/counter-sales/domain/models/retailDay.ts`.

| Field | Meaning |
|---|---|
| `businessDate` | Day of the counter sales |
| `status` | `UNREVIEWED` or `REVIEWED` |
| `editable` | True only while the day is today and unreviewed |
| `groups` | Totals per price list (`RETAIL`, `WHOLESALE`), including `byMethod` |
| `items` | Product lines of the day. A product has no method of its own |

`PaymentSplit` in `src/modules/counter-sales/domain/paymentSplit.ts` works in integer cents. `canCharge` is true only when the rows add up to the total, each amount is positive, and no method is repeated.

Detal quantities stay whole units. Por mayor quantities accept a decimal or a fraction. The line preview uses the same rounding as the API: a decimal quantity goes up to the next hundred pesos unless the value ends in 00 or 50. A whole quantity is not rounded.

## Counter expense

`src/modules/counter-sales/domain/models/counterExpense.ts`.

| Field | Meaning |
|---|---|
| `date` | Business date of the expense |
| `amount` | Amount greater than 0 |
| `invoiceName` | One of the three fixed invoice names |
| `supplier` | Optional free text, or null |
| `reportedToDian` | Whether the expense was reported |
| `countsInTill` | Whether it counts in Punto de venta |
| `editable` | Whether the expense can still be edited or removed. False when its day is closed |

## Accounting

`src/modules/accounting/domain/models/accounting.ts`.

`RouteAccounting` has `totals.sold`, `totals.profit`, and one row per delivery date.

`CounterAccounting` has `totals.sold`, `totals.profit`, `totals.expenses`, `totals.byMethod`, `cashToRecord`, and one row per closing. `cashToRecord` is the oldest tracked closing without cash, or `null`. Each closing has `days`, `expenses`, `expensesTotal`, `cashStatus` (`NOT_TRACKED`, `BLOCKED`, `PENDING`, `RECORDED`), `cashEditable`, `suggestedOpening`, `tillBalance`, and `cash`. Sold, methods, expenses, and the stored cash figures come from the API. While the user types, the row calculates the live error from those figures and the typed amounts.

## Purchase order

`src/modules/purchasing/domain/models/supplier.ts` and `purchaseOrder.ts`.

`SupplierProduct` carries `lastQuantity`, `previousQuantity`, `lastStockQuantity`, and `previousStockQuantity`, plus the same stock fields per variant. `PurchaseOrder` carries `lines` and `stock`. Stock is a reference and does not enter the order total.

## Browser storage

The session is stored in `sessionStorage`. The language choice is stored in `localStorage`. A draft sale and a printed flag are not stored in the browser. There is no IndexedDB and no offline queue.
