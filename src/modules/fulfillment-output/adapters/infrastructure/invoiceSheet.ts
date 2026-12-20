import type { InvoiceDocumentModel } from '@/modules/fulfillment-output/domain/models/invoiceSummary';
import { formatCurrency } from '@/shared/domain/money';
import { formatQuantity } from '@/shared/domain/quantity';

export const INVOICE_SHEET_CSS = `
  @page { size: 70mm auto; margin: 0; }
  html, body { margin: 0; padding: 0; background: #fff; color: #000; }
  body { font: 400 13px "Courier New", Courier, monospace; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .invoice-sheet {
    position: relative;
    width: 70mm;
    max-width: 70mm;
    margin: 0;
    color: #000;
    background: #fff;
    text-align: left;
    break-after: page;
    page-break-after: always;
  }
  .invoice-sheet:last-child { break-after: auto; page-break-after: auto; }
  .invoice-sheet * { color: #000; font-weight: 400; }
  .center { text-align: center; }
  .logo { display: block; width: 64mm; max-width: 64mm; height: auto; margin: 0 auto 6mm; }
  .name { margin: 0; font-size: 13px; text-transform: uppercase; }
  .small { font-size: 11px; }
  .invoice-sheet .b { font-weight: 700; }
  .invoice-sheet th, .invoice-sheet td, .invoice-sheet th *, .invoice-sheet td * { font-weight: 700; }
  .invoice-sheet .total, .invoice-sheet .total * { font-weight: 700; }
  .line { margin: 1mm 0; }
  .rule { border: 0; border-top: 1px solid #000; margin: 2mm 0; }
  .before-total { margin: 6mm 0 0; }
  table { width: 70mm; border-collapse: collapse; table-layout: fixed; margin-top: 5mm; }
  th, td { font-size: 11px; text-align: left; vertical-align: top; padding: 0.6mm 0.3mm; overflow-wrap: anywhere; }
  th { border-top: 1px solid #000; border-bottom: 1px solid #000; text-align: left; white-space: nowrap; overflow-wrap: normal; font-size: 10px; padding: 0.6mm 0.2mm; }
  td.product { text-align: left; }
  .num { text-align: right; white-space: nowrap; font-size: 11px; }
  td:nth-child(3) { text-align: left; }
  th:first-child, td:first-child { padding-right: 0.4mm; }
  .col-product { width: 32mm; }
  .col-qty { width: 8mm; }
  .col-money { width: 15mm; }
  .qty { display: inline-block; width: 4ch; text-align: right; }
  th .qty { text-align: left; }
  .total { display: flex; justify-content: flex-end; gap: 4mm; margin: 4mm 0 0; font-size: 13px; }
  .invoice-sheet .legal { margin: 16mm 0 0; font-size: 8px; font-weight: 400; line-height: 1.3; }
  .invoice-head { position: relative; }
  .invoice-sheet .void-mark { position: absolute; top: 50%; left: 0; right: 0; margin: 0; text-align: center; font-size: 26px; font-weight: 700; letter-spacing: 1px; color: rgba(198, 24, 16, 0.42); transform: translateY(-50%) rotate(-24deg); }
`;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, char => {
    if (char === '&') return '&amp;';
    if (char === '<') return '&lt;';
    if (char === '>') return '&gt;';
    if (char === '"') return '&quot;';
    return '&#39;';
  });
}

function businessDay(value: string): string {
  const [year, month, day] = value.slice(0, 10).split('-');
  if (!year || !month || !day) {
    return value;
  }
  return `${day}/${month}/${year}`;
}

function saleDay(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
}

function paymentLines(payments: { name: string; amount: number }[] | undefined, paymentMethod: string): string {
  if (payments && payments.length === 1) {
    return `<p class="line small center"><span class="b">Método de pago:</span> ${escapeHtml(payments[0].name)}</p>`;
  }
  if (payments && payments.length > 1) {
    return payments
      .map(
        payment =>
          `<p class="line small center"><span class="b">Método de pago:</span> ${escapeHtml(payment.name)} ${formatCurrency(payment.amount)}</p>`
      )
      .join('');
  }
  return `<p class="line small center"><span class="b">Método de pago:</span> ${escapeHtml(paymentMethod)}</p>`;
}

export function invoiceSheet(
  document: InvoiceDocumentModel,
  options?: { heading?: string; paymentMethod?: string; payments?: { name: string; amount: number }[] }
): string {
  const lines = document.lines
    .map(
      line =>
        `<tr><td><span class="qty">${formatQuantity(line.quantity)}</span></td><td class="product">${escapeHtml(line.productName)}</td><td class="num">${formatCurrency(line.unitValue)}</td><td class="num">${formatCurrency(line.totalValue)}</td></tr>`
    )
    .join('');
  const heading = options?.heading ?? 'Factura';
  const paymentMethod = options?.paymentMethod ?? 'Efectivo';
  const numberLine = document.invoiceNumber
    ? `<p class="line small center b">No ${escapeHtml(document.invoiceNumber)}</p>`
    : '';
  const logo = document.logo ? `<img class="logo" alt="" src="${escapeHtml(document.logo)}" />` : '';
  const voided = document.voided ? '<p class="void-mark">ANULADA</p>' : '';
  return `<article class="invoice-sheet">
    ${logo}
    <div class="invoice-head">${voided}<p class="name center b">${escapeHtml(document.companyName)}</p>
    <p class="line center b">NIT ${escapeHtml(document.companyNit)}</p>
    <p class="line small center">${escapeHtml(document.city)}, ${escapeHtml(document.country)}</p>
    <p class="line small center"><span class="b">Teléfono:</span> ${escapeHtml(document.telephone)}</p>
    <p class="line small center"><span class="b">Régimen:</span> ${escapeHtml(document.taxRegime)}</p>
    <hr class="rule" />
    <p class="line center">${escapeHtml(document.customerDocumentType)} ${escapeHtml(document.customerDocumentNumber)}</p>
    <p class="line center b">${escapeHtml(document.customerName)}</p>
    <hr class="rule" />
    <p class="line small center b">${escapeHtml(heading)}</p>
    ${numberLine}
    <p class="line small center"><span class="b">Fecha:</span> ${escapeHtml(saleDay(document.saleDate))}</p>
    ${paymentLines(options?.payments, paymentMethod)}
    <p class="line small center"><span class="b">Fecha de entrega:</span> ${escapeHtml(businessDay(document.deliveryDate))}</p></div>
    <table>
      <colgroup><col class="col-qty" /><col class="col-product" /><col class="col-money" /><col class="col-money" /></colgroup>
      <thead><tr><th><span class="qty">CANT</span></th><th>PRODUCTO</th><th>V/UND</th><th>V/TOTAL</th></tr></thead>
      <tbody>${lines}</tbody>
    </table>
    <hr class="rule before-total" />
    <p class="total b"><span>Total</span><span>${formatCurrency(document.total)}</span></p>
    <p class="legal">${escapeHtml(document.legalText)}</p>
  </article>`;
}

export function retailInvoiceDocumentHtml(
  document: InvoiceDocumentModel,
  payments: { name: string; amount: number }[] | string,
  heading = 'Factura al detal'
): string {
  const sheet =
    typeof payments === 'string'
      ? invoiceSheet(document, { heading, paymentMethod: payments })
      : invoiceSheet(document, { heading, payments });
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${INVOICE_SHEET_CSS}</style></head><body>${sheet}</body></html>`;
}

export function invoiceDocumentHtml(documents: InvoiceDocumentModel[]): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8" /><style>${INVOICE_SHEET_CSS}</style></head><body>${documents.map(document => invoiceSheet(document)).join('')}</body></html>`;
}
