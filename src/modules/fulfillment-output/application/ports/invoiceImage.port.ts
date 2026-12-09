export type InvoiceImageResult = 'shared' | 'copied' | 'downloaded';

export interface InvoiceImagePort {
  publish(): Promise<InvoiceImageResult>;
}
