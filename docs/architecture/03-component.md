# C4 Level 3 — Components (current)

**Sources:** `src/app/`, `src/shared/`, `src/modules/`.

The SPA has a composition root, a shared HTTP client, and one hexagonal module per seller area: identity, catalog, customers, sales, counter-sales, accounting, fulfillment output, and purchasing. There is no sales-day module and no retail-sales module. `/sales-day` and `/day-sales` redirect to `/`. `/retail-sales*` redirects to `/point-of-sale`.

## Diagram

```mermaid
C4Component
title Prime Sweets UI — Components (current)

Container_Boundary(spa, "Prime Sweets UI") {
  Component(boot, "Browser entry", "main.tsx", "Finds #root and renders App inside StrictMode")
  Component(composition, "Composition root", "createAppContainer", "Reads env and builds the HTTP client")
  Component(shell, "App shell", "App.tsx, AppShell.tsx, styles.css, shared/i18n", "Top bar, ES/EN, and the signed-in routes")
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
    AppShell.tsx
    composition.ts
    styles.css
  shared/
    config/env.ts
    domain/fraction.ts
    infrastructure/http/httpClient.ts
  modules/
    identity/                  login and session
    catalog/                   product search, product admin, product create
    customers/                 customer create and sale customer search
    sales/                     week home, sale lines, delivery-day list
    counter-sales/             Detal, Por mayor, close, and expenses
    accounting/                Ruta and Punto de venta accounting
    fulfillment-output/        load sheet and invoice preview
    purchasing/                suppliers and purchase orders
```

Routes: `/login`, `/`, `/products`, `/customers`, `/sales`, `/delivery-sales`, `/load-sheets`, `/route/accounting`, `/purchasing`, `/purchasing/:supplierId`, `/purchasing/:supplierId?order=`, `/purchasing/orders/:orderId`, `/point-of-sale/retail`, `/point-of-sale/retail/sale`, `/point-of-sale/wholesale`, `/point-of-sale/wholesale/sale`, `/point-of-sale/expenses`, `/point-of-sale/close`, `/point-of-sale/accounting`. `/` is the week home. `/products/new` redirects to `/products`.

The Ruta menu includes Contabilidad. The Punto de venta menu includes Detal, Por mayor, Egresos, Cerrar cuentas, and Contabilidad. On the side navigation, the chevron of those two sections only expands or collapses the submenu. A click on the rest of the section button always expands the submenu and opens the default page: `/` for Ruta and `/point-of-sale/retail` for Punto de venta. Below `48rem`, `RetailSection` tabs cover those Punto de venta pages, and the week home has a Contabilidad shortcut.
