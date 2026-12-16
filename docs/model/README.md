# Client model (current)

**Sources:** `src/shared/config/env.ts`, `src/shared/infrastructure/http/httpClient.ts`, `src/app/composition.ts`.

The client models the session, the product hit, the customer, the sale and its lines, the delivery-day row, the load sheet, the invoice summary and document, and the supplier with its purchase order. There is no Sales Day model. Supplier fields are in [SPEC-006](../specs/SPEC-006.md).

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

A non-2xx response throws `HttpRequestError` with `status`, `message`, and `code` when the body sends them. Feature mappers turn the JSON into domain models.

## Approved target (not in the client yet)

Approved 2026-12-10 in [PDR-008](../pdrs/PDR-008.md) and [SPEC-008](../specs/SPEC-008.md), branch `feat/split-payments-sales`.

- `counter-sales` replaces `retail-sales`. `BusinessDay` carries totals per method and, per product, the quantity. A product has no method of its own.
- `PaymentSplit` (integer cents) checks that the rows of a split payment add up to the total before charging.
- `SupplierProduct` gains `lastStockQuantity` and `previousStockQuantity` per product and per variant. `PurchaseOrder` gains `stock` per product and variant. The stock is a reference and never enters the order total.

## Composition

`AppContainer` wires the HTTP client and the use cases for identity, catalog, customers, sales, the load sheet, and invoices. `App` uses those use cases. It does not call the API itself.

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

## Browser storage

The session is stored in `sessionStorage`. The language choice is stored in `localStorage`. A draft sale and a printed flag are not stored in the browser. There is no IndexedDB and no offline queue.
