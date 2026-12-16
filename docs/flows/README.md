# UI flows (current)

**Sources:** `src/main.tsx`, `src/app/App.tsx`, `src/app/composition.ts`, `src/modules/sales/adapters/ui/views/WeekHome.tsx`, `DaySalesList.tsx`.

Pedidos is §3. The screen contract is [SPEC-006](../specs/SPEC-006.md).

## 1. Open the application

1. The browser loads `index.html` and `src/main.tsx`.
2. `createAppContainer()` reads `VITE_API_BASE_URL`.
3. A signed-in seller lands on `/`, the week home. There is no Sales Day screen. `/sales-day` and `/day-sales` redirect to `/`.
4. `ES | EN` switches the chrome and stores the choice in `localStorage`. The default is Spanish.
5. Login, logout, sales, the load sheet, and invoices call the API. Printing confirmed invoices opens one browser print dialog.

## 2. Week home

Screen: `/?deliveryDate=`.

1. With no date, the selected day is today in `America/Bogota`.
2. The week is Monday through Sunday. Previous week moves back seven days. Next week is disabled when the candidate week is after the current week.
3. **Nueva venta** always opens `/sales?deliveryDate=` for today, not for the selected day.
4. The selected day shows counts of drafts, confirmed sales, voided sales, and the confirmed total.
5. **Entregas** opens `/delivery-sales?deliveryDate=`. **Cargue** opens `/load-sheets?deliveryDate=`.
6. Back from those screens returns to the same selected day.

## 3. Search products and customers

1. Product search on the sale screen calls `GET /products/search?q=` after at least 3 characters. Choosing a hit opens the pending line. The dialog focuses its title so the mobile keyboard does not open by itself.
2. Customer search and create are unchanged. A created or chosen customer opens the sale for the delivery date already on the screen.

## 4. Sale

1. `POST /sales` sends `{ customerId, deliveryDate }` only. The API stores the seller from the session.
2. A draft for the same customer and delivery date is reused.
3. Changing the delivery date of a draft updates that sale. Changing it on a confirmed sale asks for confirmation, then follows the new sale id when the API returns one.
4. A draft cannot be voided. A confirmed sale can be edited or voided, including a sale from a previous week.
5. The sale screen does not link to the invoice preview. That link lives on Entregas.
6. On a wide screen, each sold line keeps **Edit** and **Remove** inside a **⋯** menu that always opens upward, above the sticky total and confirm bar. On a phone those two actions are icons on the line; the **⋯** menu is not shown. Confirm stays disabled while the sale has no lines and does not show an extra hint.

## 5. Entregas and Cargue

1. Entregas lists drafts, confirmed sales, and voided sales for the delivery date.
2. A confirmed row has the preview icon, edit, and void. A draft has edit only. A voided sale that has an invoice number has only the same preview icon.
3. On a wide screen, Entregas shows **Seleccionar todas**, **Imprimir selección**, and **Imprimir confirmadas** above the list. On a phone those controls and the checkboxes are hidden.
4. Cargue calls `GET /load-sheets?deliveryDate=` and does not print.
5. Preview calls `GET /invoices/:saleId`. The label is **Fecha de entrega**. A voided document shows **ANULADA** on a diagonal and has no print action. Confirmed documents print at 70 mm with a page break between them.

## 3. Pedidos

Module `purchasing`. Navigation label **Pedidos**.

1. `/purchasing` lists each supplier on one row: the name, **Editar proveedor** (the name becomes a field on that same row), **Editar último pedido** (disabled when `latestOrderId` is null), and **Crear nuevo pedido**. The name is not a link.
2. `/purchasing/:supplierId` is a new order. The reference column is the latest order's date and `lastQuantity`. The entry column is empty and dated today. Guardar calls `POST /purchase-orders`.
3. `/purchasing/:supplierId?order=:id` edits that latest order. The reference column is the previous order's date and `previousQuantity`. The entry column is dated with the latest order and starts at `lastQuantity`. Guardar calls `PATCH /purchase-orders/:id`.
4. Totals use only the typed quantities. The client does not send `unitCost`. A saved extra name is sent again as `itemName` so a flavor is not wiped. The table does not edit that name.
5. Product search links a catalog product. **Quitar** unlinks it.

## Approved target (not in the client yet)

Approved 2026-12-10 in [PDR-008](../pdrs/PDR-008.md) and [SPEC-008](../specs/SPEC-008.md). The seller-facing rules of Punto de venta stay; only the split payment and the stock reference are added.

### Punto de venta

1. **Nueva venta** (detal and por mayor): one tap on a method charges the whole total, as today. **Dividir pago** opens rows with amounts and shows Pagado, Falta, and Sobra. **Cobrar** stays disabled until Falta is 0.
2. The day screen keeps the picker, the lines, the stepper, and the totals. Lowering a quantity or deleting a line always reduces cash first and Nequi only after cash reaches zero, and a toast says how much left each method.
3. The invoice is still offered only right after charging, with no number and the same headings. A split sale prints one line per payment.
4. **Cerrar cuentas** is unchanged. Closing a day keeps its detail.

### Pedidos

`/purchasing/:supplierId` gains two columns before the quantity: **Inventario anterior** (read-only) and **Inventario actual** (optional whole number). A product with variants has one input per variant and shows the sum on its group row. Example: GALLETAS shows 10, with Fresa 2, Limón 5, and Chocolate 3. A variant with stock and quantity 0 is still saved. The order total ignores stock.

## Still outside this UI

| Area | Where it lives |
|---|---|
| Product administration and Alegra sync | Product list and create are at `/products` and `/products/new`. Alegra stays on the API. The approved retail section is [PDR-004](../pdrs/PDR-004.md) and is not built. |
| Choosing a printer or a printer protocol | Windows print dialog. The UI does not record that an invoice was printed. |
