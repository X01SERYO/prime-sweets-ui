# C4 Level 2 — Containers (current)

**Sources:** `package.json`, `vite.config.ts`, `index.html`, `src/main.tsx`.

One static SPA. Vite serves it in development and builds it for production. There is no worker, no local database, and no print process.

## Diagram

```mermaid
C4Container
title Prime Sweets UI — Containers (current)

Person(seller, "Seller", "Browser user")

Container_Boundary(client, "Prime Sweets UI") {
  Container(spa, "Web application", "Vite 7, React 19, TypeScript 6, React Router", "Seller screens for Ruta, Punto de venta, accounting, purchases, products, and invoices")
}

System_Ext(api, "Prime Sweets Core API", "Express process. Default base URL http://localhost:4000")

Rel(seller, spa, "Loads index.html", "HTTPS or HTTP")
Rel(spa, api, "Bearer JSON for the signed-in seller", "fetch")
```

## Web application

`npm run dev` starts Vite on port `3000`. `npm run build` runs `tsc -b` and `vite build`.

`src/main.tsx` mounts React on `#root`, builds the composition container, and renders `App`.

Stack: Node.js 26, TypeScript 6, ESM, React 19, Vite 7, ESLint 10 flat config, Prettier 3.

## Core API

The composition root builds the HTTP client and the use cases. The bearer token comes from the session in `sessionStorage`.

## Deployment notes (verified)

| Topic | Current behavior |
|---|---|
| Deployable | Static files from `dist/` after `npm run build`. |
| Runtime data | Session in `sessionStorage`. Language in `localStorage`. No draft sale and no printed flag. |
| Print | Browser print dialog for selected invoice documents. |
| Layout | Side navigation appears at `min-width: 48rem`. Below that, Punto de venta uses section tabs and Ruta uses the week-home shortcuts. Counter accounting shows cards below `64rem` and a table from `64rem`. Expense list shows cards below `64rem` and a table from `64rem`. Purchase sheet shows cards below `64rem` and a table from `64rem`. |
