import type { InvoiceImagePort, InvoiceImageResult } from '@/modules/fulfillment-output/application/ports/invoiceImage.port';
import type { GenerateInvoiceUseCase } from '@/modules/fulfillment-output/application/use-cases/generateInvoice.useCase';

export class ShareInvoiceImageUseCase {
  private readonly generate: GenerateInvoiceUseCase;
  private readonly images: InvoiceImagePort;

  constructor(generate: GenerateInvoiceUseCase, images: InvoiceImagePort) {
    this.generate = generate;
    this.images = images;
  }

  execute(saleId: string): Promise<InvoiceImageResult> {
    return this.generate.execute(saleId).then(() => this.images.publish());
  }

  deliver(): Promise<InvoiceImageResult> {
    return this.images.shareReady();
  }
}
