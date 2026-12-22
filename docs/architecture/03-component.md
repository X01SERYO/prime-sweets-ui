# C4 Level 3 — Components (current)

**Sources:** `src/app/`, `src/shared/`, `src/modules/`.

The SPA has a composition root, a shared HTTP client, and one hexagonal module per seller area: identity, catalog, customers, sales, and fulfillment output. There is no sales-day module. `/sales-day` and `/day-sales` redirect to `/`.

## Diagram

```mermaid
C4Component
title Prime Sweets UI — Components (current)

Container_Boundary(spa, "Prime Sweets UI") {
  Component(boot, "Browser entry", "main.tsx", "Finds #root and renders App inside StrictMode")
  Component(composition, "Composition root", "createAppContainer", "Reads env and builds the HTTP client")
  Component(shell, "App shell", "App.tsx, styles.css, shared/i18n", "Top bar, ES/EN, and the signed-in routes")
  Component(env, "Environment", "shared/config/env.ts", "VITE_API_BASE_URL")
  Component(http, "HTTP client", "createHttpClient", "JSON with the bearer token")
}

System_Ext(api, "Prime Sweets Core API")

Rel(boot, composition, "Creates the container")
Rel(boot, shell, "Passes the container")
Rel(composition, env, "Reads the base URL")
Rel(composition, http, "Builds the client")
Rel(shell, composition, "Calls use cases")
Rel(http, api, "Bearer JSON")
```

## Folder map

```text
src/
  main.tsx
  app/
    App.tsx
    composition.ts
    styles.css
  shared/
    config/env.ts
    infrastructure/http/httpClient.ts
  modules/
    identity/                  login and session
    catalog/                   product search, product admin, product create
    customers/                 customer create and sale customer search
    sales/                     week home, sale lines, delivery-day list
    fulfillment-output/        load sheet and invoice preview
    purchasing/                suppliers and purchase orders
```

Routes: `/login`, `/`, `/products`, `/products/new`, `/customers`, `/sales`, `/delivery-sales`, `/load-sheets`, `/invoices/:saleId`, `/purchasing`, `/purchasing/:supplierId`. `/` is the week home. `/purchasing/:supplierId?order=` edits the latest order.

## Approved target (not in the client yet)

Approved 2026-12-10 in [ADR-007](../adrs/ADR-007.md) and [SPEC-008](../specs/SPEC-008.md), branch `feat/split-payments-sales`.

- `counter-sales` replaces `retail-sales`. Its day view, new-sale view, and close view keep today's behavior. The payment dialog adds **Dividir pago**, and deleting a line shows a toast with the amount removed per method.
- `purchasing` gains the stock columns on the supplier screen: **Inventario anterior** (read-only) and **Inventario actual** (input), per variant, with the sum on the product row.
- `accounting` is a new module with two pages, `/route/accounting` and `/point-of-sale/accounting`, each linked from its own sale style's menu, added last (content confirmed 2026-12-21, PDR-008 §6). The disabled menu item is removed then.
- Quantities that accept decimals also accept fractions, and the line value is previewed with the API's rounding (PDR-008 §6.4).
