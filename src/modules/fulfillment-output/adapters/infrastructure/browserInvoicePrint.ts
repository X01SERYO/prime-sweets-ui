import { invoiceDocumentHtml } from '@/modules/fulfillment-output/adapters/infrastructure/invoiceSheet';
import type { InvoicePrintPort } from '@/modules/fulfillment-output/application/ports/invoicePrint.port';
import type { InvoiceDocumentModel } from '@/modules/fulfillment-output/domain/models/invoiceSummary';

function whenReady(image: HTMLImageElement): Promise<void> {
  if (image.complete) {
    return Promise.resolve();
  }
  return new Promise(resolve => {
    image.onload = () => resolve();
    image.onerror = () => resolve();
  });
}

export class BrowserInvoicePrint implements InvoicePrintPort {
  print(documents: InvoiceDocumentModel[]): void {
    void this.render(documents);
  }

  private async render(documents: InvoiceDocumentModel[]): Promise<void> {
    const frame = document.createElement('iframe');
    frame.title = 'invoice-print';
    frame.style.position = 'fixed';
    frame.style.left = '-10000px';
    frame.style.width = '70mm';
    frame.style.height = '200mm';
    frame.style.border = '0';
    document.body.appendChild(frame);
    const win = frame.contentWindow;
    const doc = win?.document;
    if (!win || !doc) {
      frame.remove();
      return;
    }
    doc.open();
    doc.write(invoiceDocumentHtml(documents));
    doc.close();
    await Promise.all([...doc.images].map(image => whenReady(image)));
    win.focus();
    win.print();
    win.addEventListener('afterprint', () => frame.remove());
  }
}
