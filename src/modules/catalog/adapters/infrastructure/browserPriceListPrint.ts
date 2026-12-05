import type { PriceListLabels, PriceListPrintPort } from '@/modules/catalog/application/ports/priceListPrint.port';
import type { PriceListBrand } from '@/modules/catalog/domain/priceList';
import { formatCurrency } from '@/shared/domain/money';

export class BrowserPriceListPrint implements PriceListPrintPort {
  print(brands: PriceListBrand[], labels: PriceListLabels): void {
    const frame = document.createElement('iframe');
    frame.title = 'price-list-print';
    frame.style.position = 'fixed';
    frame.style.left = '-10000px';
    frame.style.width = '216mm';
    frame.style.height = '279mm';
    frame.style.border = '0';
    document.body.appendChild(frame);
    const win = frame.contentWindow;
    const doc = win?.document;
    if (!win || !doc) {
      frame.remove();
      return;
    }
    const fileName = priceListFileName();
    doc.open();
    doc.write(shellHtml(fileName));
    doc.close();
    const pages = packPages(doc.body, blocks(brands, labels));
    doc.body.innerHTML = pages;
    const previousTitle = document.title;
    document.title = fileName;
    win.focus();
    win.print();
    win.addEventListener('afterprint', () => {
      document.title = previousTitle;
      frame.remove();
    });
  }
}

const pageHeightMm = 271.4;

function priceListFileName(): string {
  const parts = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const day = parts.find(part => part.type === 'day')?.value ?? '';
  const month = parts.find(part => part.type === 'month')?.value ?? '';
  const year = parts.find(part => part.type === 'year')?.value ?? '';
  return `Lista de precios ${day}-${month}-${year}`;
}

function shellHtml(fileName: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(fileName)}</title><style>
    @page { size: letter; margin: 4mm 8mm; }
    body { margin: 0; font-family: Arial, sans-serif; color: #111; font-size: 9pt; line-height: 1.05; }
    .measure, .col { box-sizing: border-box; width: 97mm; }
    .page { display: flex; align-items: flex-start; gap: 3mm; break-after: page; }
    .page:last-child { break-after: auto; }
    .col.left { border-right: 0.2mm solid #222; padding-right: 1.5mm; }
    h2 { font-size: 9pt; font-weight: 700; margin: 0.6mm 0 0; padding: 0.1mm 0; border-bottom: 0.2mm solid #222; }
    .row { display: grid; grid-template-columns: minmax(0, 1fr) 17mm 17mm; column-gap: 0.6mm; border-bottom: 0.15mm solid #ccc; }
    .name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
  </style></head><body></body></html>`;
}

function blocks(brands: PriceListBrand[], labels: PriceListLabels): string[] {
  return brands.flatMap(group => [
    `<h2>${escapeHtml(group.brand)}</h2>`,
    ...group.products.map(
      product =>
        `<div class="row"><span class="name">${escapeHtml(product.name)}</span><span class="num">${price(product.wholesalePrice, labels.noPrice)}</span><span class="num">${price(product.retailPrice, labels.noPrice)}</span></div>`
    )
  ]);
}

function packPages(body: HTMLElement, items: string[]): string {
  const measure = body.ownerDocument.createElement('div');
  measure.className = 'measure';
  body.appendChild(measure);
  const heights = items.map(html => {
    measure.innerHTML = html;
    return measure.firstElementChild?.getBoundingClientRect().height ?? 0;
  });
  const width = body.clientWidth || 800;
  measure.remove();
  const usable = ((pageHeightMm - 6) / 216) * width;
  const columns: string[][] = [[]];
  let used = 0;
  items.forEach((html, index) => {
    const height = heights[index] ?? 0;
    const next = heights[index + 1] ?? 0;
    const keepWithNext = html.startsWith('<h2') && used + height + next > usable;
    if (used > 0 && (used + height > usable || keepWithNext)) {
      columns.push([]);
      used = 0;
    }
    columns[columns.length - 1]?.push(html);
    used += height;
  });
  const pages: string[] = [];
  for (let index = 0; index < columns.length; index += 2) {
    const left = columns[index]?.join('') ?? '';
    const right = columns[index + 1]?.join('') ?? '';
    pages.push(`<section class="page"><div class="col left">${left}</div><div class="col">${right}</div></section>`);
  }
  return pages.join('');
}

function price(amount: number | null, missing: string): string {
  return amount === null ? escapeHtml(missing) : escapeHtml(formatCurrency(amount));
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
