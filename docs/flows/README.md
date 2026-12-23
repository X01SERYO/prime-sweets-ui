# UI flows (current)

**Sources:** `src/main.tsx`, `src/app/App.tsx`, `src/app/AppShell.tsx`, `src/app/composition.ts`, and the views of each module.

Compras is §6. Punto de venta is §7. Accounting is §8.

## 1. Open the application

1. The browser loads `index.html` and `src/main.tsx`.
2. `createAppContainer()` reads `VITE_API_BASE_URL`.
3. A signed-in seller lands on `/`, the week home. There is no Sales Day screen. `/sales-day` and `/day-sales` redirect to `/`.
4. On the side navigation, Ruta and Punto de venta have a chevron. The chevron only expands or collapses the submenu. A click on the rest of that button always expands the submenu and opens the default page of the section.
5. `ES | EN` switches the chrome and stores the choice in `localStorage`. The default is Spanish.
6. Login, logout, sales, counter sales, expenses, accounting, purchases, the load sheet, and invoices call the API. Printing confirmed invoices opens one browser print dialog.

## 2. Week home

Screen: `/?deliveryDate=`.

1. With no date, the selected day is today in `America/Bogota`.
2. The week is Monday through Sunday. Previous week moves back seven days. Next week is disabled when the candidate week is after the current week.
3. **Nueva venta** always opens `/sales?deliveryDate=` for today, not for the selected day.
4. The selected day shows counts of drafts, confirmed sales, voided sales, and the confirmed total.
5. **Entregas** opens `/delivery-sales?deliveryDate=`. **Cargue** opens `/load-sheets?deliveryDate=`. **Contabilidad** opens `/route/accounting`.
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
7. Quantity fields accept a decimal or a fraction. Typing `1/4` becomes `0.25`.

## 5. Entregas and Cargue

1. Entregas lists drafts, confirmed sales, and voided sales for the delivery date.
2. A confirmed row has the preview icon, edit, and void. A draft has edit only. A voided sale that has an invoice number has only the same preview icon.
3. On a wide screen, Entregas shows **Seleccionar todas**, **Imprimir selección**, and **Imprimir confirmadas** above the list. On a phone those controls and the checkboxes are hidden.
4. Cargue calls `GET /load-sheets?deliveryDate=` and does not print.
5. Preview calls `GET /invoices/:saleId`. The label is **Fecha de entrega**. A voided document shows **ANULADA** on a diagonal and has no print action. Confirmed documents print at 70 mm with a page break between them.

## 6. Compras

Module `purchasing`. Navigation label **Compras**.

1. `/purchasing` lists each supplier on one row: the name, a rename control, **Copiar texto del pedido**, **Editar último pedido** (disabled when `latestOrderId` is null), and **Crear nuevo pedido**. The name is not a link.
2. `/purchasing/:supplierId` is a new order. The reference columns are the latest order's date and quantity, plus **Inventario anterior**. The entry columns are **Inventario actual** and the new quantity. Guardar calls `POST /purchase-orders` with `lines` and `stock`.
3. `/purchasing/:supplierId?order=:id` edits that latest order. The reference columns are the previous order. The entry columns start at the stored quantity and stock. Guardar calls `PATCH /purchase-orders/:id`.
4. Totals use only the typed quantities. The client does not send `unitCost`. Stock does not enter the total. A saved extra name is sent again as `itemName` so a flavor is not wiped. The table does not edit that name.
5. Product search links a catalog product. **Quitar** unlinks it.
6. Below `64rem` the order screen shows cards. From `64rem` it shows the table.
7. `/purchasing/orders/:orderId` shows the saved order, including the stock column.

## 7. Punto de venta

Module `counter-sales`. Routes under `/point-of-sale`.

1. **Detal** (`/point-of-sale/retail`) and **Por mayor** (`/point-of-sale/wholesale`) show today's lines, the picker, the stepper, and the totals by method. Detal quantities are whole units. Por mayor quantities accept a decimal or a fraction.
2. Adding a product on the day screen calls `POST /counter-sales/items` and pays in cash. Changing a quantity calls `PATCH /counter-sales/items/:productId`. Deleting a product calls `DELETE /counter-sales/items/:productId`. Lowering or deleting reduces cash first, then Nequi, and a toast says how much left each method.
3. **Nueva venta** opens `/point-of-sale/retail/sale` or `/point-of-sale/wholesale/sale`. One tap on a method charges the whole total. **Dividir pago** opens rows with amounts and shows Pagado, Falta, and Sobra. **Cobrar** stays disabled until Falta is 0. Save calls `POST /counter-sales` once.
4. The invoice is offered only right after charging, with no number and the same headings. A split sale prints one line per payment. Por mayor keeps the heading **Factura por mayor**.
5. **Cerrar cuentas** (`/point-of-sale/close`) lists unreviewed and reviewed days from `GET /business-days`. Each day shows the date, sold, profit, cash, and Nequi. On a wide screen those amounts sit in one compact group next to the date. A reviewed day also shows the review time, then the reviewer name in smaller muted text. Closing selected days calls `POST /business-days/review`. Closing keeps the day's lines and payments.
6. **Egresos** (`/point-of-sale/expenses`) lists expenses of the chosen range, newest first. Default range is day 1 of the month through today. The date filters change only after a day is selected. The screen does not show a range total. **Crear egreso** and the edit icon open a modal. The form has amount, invoice name (one of the three fixed names), optional supplier, date, DIAN, and whether it counts in Punto de venta. Save asks for confirmation. Delete success is a toast. When an expense cannot be edited or removed because its day is closed, those two icons stay visible and disabled. From `64rem` the table headers for those two flags are `DIAN` and `Punto de venta`. The `Sí` or `No` marks and the edit and remove icons are centered in their columns. Below `64rem` the list is cards.

## 8. Accounting

Module `accounting`.

1. Ruta accounting is `/route/accounting`. Punto de venta accounting is `/point-of-sale/accounting`. Each page is in its own menu. There is no general accounting menu.
2. Both pages take **Fecha de inicio** and **Fecha final**. The default is day 1 of the current month through today. The range stays in the URL. The range changes only after a day is selected. Moving between months in the date picker does not change the filters.
3. Ruta shows sold and profit totals and one row per delivery date, newest first.
4. Punto de venta shows sold, cash, Nequi, expenses, and profit totals, then one row per closing. A closing of one day does not expand. A closing of several days expands those days in the same columns. Dates of a one-day closing and of grouped day rows are `DD-MM-YYYY`. Open days do not appear.
5. Below `64rem` the closings are cards. From `64rem` they are a table with columns Fecha, Vendido, Efectivo, Nequi, Egresos, Efectivo contado, Lo que guarda, Saldo en caja, Error, and Estado.
6. Counted cash, money put aside, and till balance are inputs on the row. Empty means incomplete; 0 is filled. Error updates while the user types: `(previous till + cash sold − expenses − money put aside) − counted cash`. The Error column header has an info icon and that formula as a tooltip. From 21-12-2026, Estado is Completo or Incompleto; earlier last dates show `—`. Leaving a field saves it, with no confirmation. Cash is stored when the three amounts are filled. The latest closing stays editable. A blocked closing shows `Registra primero el cierre anterior`. If a tracked closing still has no cash and is outside the date range, that row is listed first. Save results are toasts.

## Still outside this UI

| Area | Where it lives |
|---|---|
| Alegra sync | Product list and create are at `/products`. Alegra stays on the API. |
| Choosing a printer or a printer protocol | Windows print dialog. The UI does not record that an invoice was printed. |
