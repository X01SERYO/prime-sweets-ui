# Documentation

**Language:** English is the official language for documentation, matching the Core API.

This index is the map of the Prime Sweets UI documents. Runtime descriptions below match the current frontend codebase. Version 1 product and design decisions live in the PDR, SPEC, and ADR; they are not described here as implemented.

Business rules (sale totals, invoice numbering, Load Sheet aggregation, counter payments, accounting formulas) stay in the Core API documents. This set does not copy them as a second source of truth.

## Document map

| Document | Role | Status vs code |
|---|---|---|
| [pdrs/PDR.md](./pdrs/PDR.md) | UI product design requirement for Version 1 | Proposal. Not a description of the running UI. |
| [pdrs/PDR-002.md](./pdrs/PDR-002.md) | Current week, delivery date, and sale correction | Proposal. The delivery-day screens are in the client. This file stays the feature record. |
| [pdrs/PDR-003.md](./pdrs/PDR-003.md) | Product administration from the home screen | Proposal. Product list and create are at `/products`. |
| [specs/SPEC.md](./specs/SPEC.md) | Frontend implementation specification for Version 1 | Proposed target. Use it as the implementation guide. |
| [specs/SPEC-002.md](./specs/SPEC-002.md) | Implementation guide for UI PDR-002 | Proposed. Do not copy unimplemented parts into architecture, model, or flows. |
| [specs/SPEC-003.md](./specs/SPEC-003.md) | Implementation guide for UI PDR-003 | Proposed. Do not copy it into architecture, model, or flows until the code lands. |
| [adrs/ADR-001.md](./adrs/ADR-001.md) | Architecture decision: one SPA, feature modules, hexagon per module | Proposed. Binding for Version 1. Current runtime shape is in `architecture/`. |
| [adrs/ADR-002.md](./adrs/ADR-002.md) | Extend `sales-day`, `sales`, and `fulfillment-output` | Proposed. Binding for PDR-002. |
| [adrs/ADR-003.md](./adrs/ADR-003.md) | Product administration is a catalog screen | Proposed. Binding for PDR-003. |
| [pdrs/PDR-004.md](./pdrs/PDR-004.md) | Daily retail sale (Venta detal) | Proposal. The counter screens are in the client under `counter-sales`. |
| [specs/SPEC-004.md](./specs/SPEC-004.md) | Implementation guide for UI PDR-004 | Proposed. Do not copy it into architecture, model, or flows until the code lands. |
| [pdrs/PDR-005.md](./pdrs/PDR-005.md) | PC content fills the window; type scales | Proposal. Shell CSS is in `src/app/styles.css`. |
| [specs/SPEC-005.md](./specs/SPEC-005.md) | Implementation guide for UI PDR-005 | Shell width and root type are in the client. |
| [adrs/ADR-004.md](./adrs/ADR-004.md) | Fluid PC shell; phone layout unchanged | Proposed. Binding for PDR-005. |
| [pdrs/PDR-006.md](./pdrs/PDR-006.md) | Pedidos screen (suppliers and purchase sheet) | Implemented. The seller flow is in flows. |
| [specs/SPEC-006.md](./specs/SPEC-006.md) | Implementation guide for UI PDR-006 | Implemented in `src/modules/purchasing`. |
| [adrs/ADR-005.md](./adrs/ADR-005.md) | Pedidos is its own feature module | Accepted. The `purchasing` module follows it. |
| [pdrs/PDR-007.md](./pdrs/PDR-007.md) | Screens for the platform adjustments (API PDR-006) | Proposal. Not a description of the running UI. |
| [specs/SPEC-007.md](./specs/SPEC-007.md) | Implementation guide for UI PDR-007 | Proposed. Do not copy it into architecture, model, or flows until the code lands. |
| [adrs/ADR-006.md](./adrs/ADR-006.md) | Two modes in one shell; share and loading stay in the UI | Proposed. Binding for PDR-007. |
| [pdrs/PDR-008.md](./pdrs/PDR-008.md) | Split payments at Punto de venta and the two accounting pages (API PDR-007) | Proposal. Branch `feat/split-payments-sales`. The screens are in the client. This file stays the feature record. |
| [specs/SPEC-008.md](./specs/SPEC-008.md) | Implementation guide for UI PDR-008 | Implemented in `counter-sales`, `accounting`, and `purchasing`. Runtime shape is in architecture, model, and flows. |
| [adrs/ADR-007.md](./adrs/ADR-007.md) | `counter-sales` module replaces `retail-sales`; accounting is its own module | Proposed. Binding for PDR-008. The modules follow it. |
| [architecture/](./architecture/README.md) | C4 model of **the current UI** | Implemented. One C4 set only. |
| [model/](./model/README.md) | Client structures verified in code | Session, catalog hit, sale, counter day, expense, accounting, load sheet, invoice, and purchase models. |
| [flows/](./flows/README.md) | User and application flows verified in code | Login through invoice print, Punto de venta, expenses, accounting, and purchasing. Remaining gaps are listed, not invented. |
| [technical-debt.md](./technical-debt.md) | Register of UI technical debt | Active. |

## Authority

| Topic | Source |
|---|---|
| Business rules, states, formulas, invoice content | Core API [PDR](../../../prime-sweets-api/docs/pdrs/PDR.md) and [SPEC](../../../prime-sweets-api/docs/specs/SPEC.md) |
| HTTP behavior that exists today | Core API [flows](../../../prime-sweets-api/docs/flows/README.md) |
| What the seller sees and which device does what | This repository's PDR |
| How the SPA is built | This repository's SPEC and ADR-001 |
| What the SPA does today | This repository's architecture, model, and flows |

## SPEC coverage in the current codebase

| SPEC area | In the UI today |
|---|---|
| Vite + React + TypeScript shell | Yes |
| Composition root and shared HTTP client | Yes |
| Feature modules (`identity`, `catalog`, `customers`, `sales`, `counter-sales`, `accounting`, `fulfillment-output`, `purchasing`) | Yes. Each screen calls the API through its use cases. |
| Seller session | Yes — login, logout, bearer token, and `sessionStorage`. The seller id comes from the session. |
| Ruta sale, customer, Load Sheet, and invoice screens | Yes. Customer search and create; draft lines with decimal quantity and fractions; confirm and void; load sheet table; invoice preview and print. |
| Punto de venta | Yes — Detal, Por mayor, Egresos, Cerrar cuentas, and Contabilidad under `/point-of-sale`. Split payment is in `RetailPayDialog`. |
| Accounting | Yes — `/route/accounting` and `/point-of-sale/accounting`. |
| Invoice printing through the browser print dialog | Yes — one dialog, page break between selected invoices, oldest invoice number first inside that dialog. |
| Narrow and wide shell | Yes — side navigation appears at `min-width: 48rem`. Phone uses the bottom nav and, for Punto de venta, the section tabs. |
| Spanish default and English option | Yes for the current screens. The choice is stored in `localStorage`. |
| Compras ([SPEC-006](./specs/SPEC-006.md) and stock from SPEC-008) | Yes — supplier list, rename, copy order text, and the supplier order screen with previous and current stock. |

When a SPEC step is implemented, update `architecture/`, `model/`, and `flows/` to match the code. Do not mark SPEC sections as done only in the SPEC.
