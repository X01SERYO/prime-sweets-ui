import { useState } from 'react';
import type { InvoiceImageResult } from '@/modules/fulfillment-output/application/ports/invoiceImage.port';
import type { ShareInvoiceImageUseCase } from '@/modules/fulfillment-output/application/use-cases/shareInvoiceImage.useCase';
import type { MessageKey } from '@/shared/i18n/messages';

export function sharesInvoiceOnThisScreen(): boolean {
  if (!window.matchMedia('(max-width: 40rem)').matches) {
    return false;
  }
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    return navigator.canShare({ files: [new File(['x'], 'factura.png', { type: 'image/png' })] });
  } catch {
    return false;
  }
}

export function useShareInvoice(shareInvoice: ShareInvoiceImageUseCase) {
  const [sharing, setSharing] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<MessageKey | null>(null);
  const [error, setError] = useState<MessageKey | null>(null);

  async function share(saleId: string): Promise<void> {
    setSharing(true);
    setNotice(null);
    setError(null);
    try {
      const result: InvoiceImageResult = pending ? await shareInvoice.deliver() : await shareInvoice.execute(saleId);
      if (result === 'ready') {
        setPending(true);
        setNotice('invoiceImageReady');
        return;
      }
      setPending(false);
      if (result === 'copied') {
        setNotice('invoiceImageCopied');
      }
      if (result === 'downloaded') {
        setNotice('invoiceImageDownloaded');
      }
    } catch {
      setError('invoiceImageFailed');
    } finally {
      setSharing(false);
    }
  }

  function dismiss(): void {
    setNotice(null);
    setError(null);
  }

  return { sharing, pending, notice, error, share, dismiss };
}
