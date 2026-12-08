# SPEC-007 — Platform adjustments (screens)

**Status:** Proposed
**Language:** English
**Date:** 2026-12-01
**Architecture:** Feature modules per [ADR-001](../adrs/ADR-001.md). Shell and share behavior per [ADR-006](../adrs/ADR-006.md).
**Document role:** Implementation guide for [PDR-007](../pdrs/PDR-007.md).
**API contract:** [SPEC-006](../../../prime-sweets-api/docs/specs/SPEC-006.md).

Do not copy this into `architecture/`, `model/`, or `flows/` until the screens land.

## 0. Impact on what is already built

| Area | Today | Change |
|---|---|---|
| Menu | Wholesale, retail, load, products, purchase orders | Wholesale is labeled Ruta. Retail is labeled Punto de venta and unfolds Detal and Por mayor (PDR-007 §6). |
| `formatQuantity` | `src/shared/domain/quantity.ts` | Load-sheet detail uses one decimal. No local formatter. |
| Invoice preview | `InvoicePreview`, print disabled when `voided` | Voided preview must load and show `ANULADA`. Share uses the same enabled state as print. |
| Sale line create | Name formatted in `composeSaleLineName` | Paint the line from the saved sale, not from the raw input. |
| Customers | Create and update | Duplicate-name dialog in front of create. |
| Purchasing sheet | Last quantity per product | Render `lastLines`. Plain-text control on the latest order only. |
| HTTP | `httpClient` | Count in-flight calls for the overlay. |

## 1. Quantity and names

- Detail quantity in the load sheet calls `formatQuantity(value)`. A whole number has no decimals. A fraction uses a comma and drops a trailing zero.
- After creating a variant, the row label is the `itemName` on the sale returned by the command. Do not keep the input string on screen.

## 2. Search scroll

In the product-search hook, remember `{ filter, scrollTop }` (or the selected product id) for the lifetime of the screen. Restore when the filter string is unchanged. Reset when it changes.

## 3. Duplicate customer

On create or update, `customerAlreadyExists` and `CUSTOMER_NAME_EXISTS` (SPEC-006 §11) show a toast. Do not open a second dialog and do not clear the typed fields. The seller keeps editing and can submit again.

## 4. Draft delete

Button only when `status === 'DRAFT'`. Confirm. Call `DELETE /sales/:id`. From the detail, go back to the list. Map `SALE_NOT_DRAFT` to a warning, not a crash.

## 5. Plain text

Only if the order is the one that still has lines. Lines:

```text
{itemName} {quantity}
```

`itemName` already includes the catalog name and the variant (`DULCE Fresa`). One line per `lastLines` entry. Read-only textarea and a copy button. No control on an order whose lines are gone.

## 6. Loading overlay

Shared component under `src/shared/ui/`. The HTTP adapter increments a counter around each business request. The overlay mounts when the counter has been positive for 300 ms and unmounts when it hits zero. Pointer events none on the page behind it. Candy icon from `lucide-react` if a candy glyph exists there; otherwise the closest sweet icon already used in the app, not a new icon package. Wake-up sentence after 4 seconds. Copy in `es` and `en`.

## 7. Invoice image

Adapter next to `browserInvoicePrint`: same markup as print, drawn to a canvas or equivalent, PNG blob.

- Under 40 rem, when `navigator.share` and `canShare({ files })` → share sheet. Button label from i18n.
- Otherwise download a PNG named with the date and time (`YYYYMMDD-HHMMSS`), not `factura-{number}`.

Hide the control when print is disabled (voided or draft). The confirmed image adds the gray diagonal `BORRADOR - SUJETO A CAMBIOS` inside the invoice head. The preview and the printed ticket do not. A draft sale has no preview. No footer line. The number printed on the sheet is the API value (SPEC-006 §10).

## 8. Modes

- No mode-choice screen. `/` stays Ruta. Menu: Ruta, then Punto de venta with sub-entries Detal and Por mayor, each group unfolds and folds on its own (side menu only).
- Routes: `/point-of-sale/retail` and `/point-of-sale/retail/sale` (Detal), `/point-of-sale/wholesale` and `/point-of-sale/wholesale/sale` (Por mayor), `/point-of-sale/close` (Cerrar cuentas, shared). `/point-of-sale` opens Detal. The old `/retail-sales…` paths redirect to these. Paths come from `counterPaths.ts`.
- Below 48 rem (no side menu) the header tabs are Detal · Por mayor · Cerrar cuentas; above, Hoy · Cerrar cuentas. "Nueva venta" opens a small menu (Detal, Por mayor) before entering a sale.
- `RetailTodayView` and `RetailCounterSaleView` take `saleType` (`RETAIL` | `WHOLESALE`). They show only that group's lines, send `saleType` on every write, and read totals from `day.groups[saleType]` (`byMethod`, `total`, `profit`), mapped from the API `totals`.
- Price shown and sent per product: `counterPrice(option, saleType)` (retail price or wholesale price). A product without that price cannot be chosen.
- Cerrar cuentas reads day totals (`totalAmount`, `cashAmount`, `nequiAmount`): both groups together, no split by group yet.
- Method picker: options from `GET /payment-methods`.
- Invoice heading: Detal → "Factura al detal"; Por mayor → "FACTURA".

## 9. Accounting

No route until the owner defines the screen. It is the last screen in this batch. Then an `accounting` module that renders whatever PDR-006 §8 specifies, with internal table scroll on the phone.

## 10. Done

For each item above that touches a screen: phone under 640 px, a width between 640 and 1279, and 1280 px or wider. No horizontal scroll, and the share control matches §7 on that device.
