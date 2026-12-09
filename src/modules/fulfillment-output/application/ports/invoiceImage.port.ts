export type InvoiceImageResult = 'shared' | 'copied' | 'downloaded' | 'ready';

export interface InvoiceImagePort {
  publish(): Promise<InvoiceImageResult>;
  shareReady(): Promise<InvoiceImageResult>;
}
