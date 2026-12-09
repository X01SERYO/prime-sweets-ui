import assert from 'node:assert/strict';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, test, vi } from 'vitest';
import { createElement } from 'react';
import { BrowserInvoiceImage } from '@/modules/fulfillment-output/adapters/infrastructure/browserInvoiceImage';
import { useShareInvoice } from '@/modules/fulfillment-output/adapters/ui/hooks/useShareInvoice';
import type { InvoiceImageResult } from '@/modules/fulfillment-output/application/ports/invoiceImage.port';
import { GenerateInvoiceUseCase } from '@/modules/fulfillment-output/application/use-cases/generateInvoice.useCase';
import { ShareInvoiceImageUseCase } from '@/modules/fulfillment-output/application/use-cases/shareInvoiceImage.useCase';
import type { InvoiceDocumentModel } from '@/modules/fulfillment-output/domain/models/invoiceSummary';

vi.mock('html2canvas', () => ({
  default: vi.fn(async (_sheet: HTMLElement, options: { scale: number }) => {
    recordedScale = options.scale;
    return {
      toBlob(callback: (blob: Blob | null) => void) {
        callback(new Blob(['png'], { type: 'image/png' }));
      }
    };
  })
}));

let recordedScale = 0;
const shared: Array<{ files: File[]; title?: string }> = [];

const documentModel: InvoiceDocumentModel = {
  companyName: 'Prime',
  companyNit: '1',
  city: 'Bogotá',
  country: 'CO',
  telephone: '1',
  logo: '',
  taxRegime: 'simple',
  legalText: '',
  customerDocumentType: 'CC',
  customerDocumentNumber: '1',
  customerName: 'Ana',
  invoiceNumber: '10',
  saleDate: '2026-12-09T12:00:00.000Z',
  deliveryDate: '2026-12-09',
  voided: false,
  lines: [],
  subtotal: 1,
  total: 1
};

function phoneMedia(matches: boolean): void {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('40rem') ? matches : false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return false;
    }
  })) as typeof window.matchMedia;
}

function sheet(height: number): void {
  const dialog = document.createElement('dialog');
  dialog.className = 'invoice-preview-modal';
  const article = document.createElement('article');
  article.className = 'invoice-sheet';
  Object.defineProperty(article, 'offsetWidth', { value: 320 });
  Object.defineProperty(article, 'offsetHeight', { value: height });
  dialog.appendChild(article);
  document.body.appendChild(dialog);
}

function installShare(share: (data: { files: File[]; title?: string }) => Promise<void>): void {
  shared.length = 0;
  Object.defineProperty(navigator, 'canShare', {
    configurable: true,
    value: () => true
  });
  Object.defineProperty(navigator, 'share', {
    configurable: true,
    value: async (data: { files: File[]; title?: string }) => {
      shared.push(data);
      await share(data);
    }
  });
}

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.clearAllMocks();
});

test('a rejected share keeps the image and the next tap sends that same file', async () => {
  phoneMedia(true);
  sheet(400);
  let attempts = 0;
  installShare(async () => {
    attempts += 1;
    if (attempts === 1) {
      throw new DOMException('gesture expired', 'NotAllowedError');
    }
  });
  const images = new BrowserInvoiceImage();

  assert.equal(await images.publish(), 'ready');
  assert.equal(shared.length, 1);
  const firstFile = shared[0]?.files[0];

  assert.equal(await images.shareReady(), 'shared');
  assert.equal(shared.length, 2);
  assert.equal(shared[1]?.files[0], firstFile);
  assert.equal(shared[1]?.title, firstFile?.name);
});

test('a phone with little memory captures a long invoice inside the canvas limit', async () => {
  phoneMedia(false);
  sheet(5000);
  Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: 2 });
  const images = new BrowserInvoiceImage();
  assert.equal(await images.publish(), 'downloaded');
  assert.ok(recordedScale <= 4096 / 5000);
  assert.equal(recordedScale, 4096 / 5000);
});

function ShareProbe({ shareInvoice }: { shareInvoice: ShareInvoiceImageUseCase }) {
  const sharing = useShareInvoice(shareInvoice);
  return createElement(
    'div',
    null,
    createElement('button', { type: 'button', onClick: () => void sharing.share('sale-1') }, sharing.pending ? 'again' : 'share'),
    createElement('p', null, sharing.notice)
  );
}

test('the share button asks for a second tap when the phone rejects the first one', async () => {
  const images = {
    async publish(): Promise<InvoiceImageResult> {
      return 'ready';
    },
    async shareReady(): Promise<InvoiceImageResult> {
      return 'shared';
    }
  };
  const shareInvoice = new ShareInvoiceImageUseCase(
    new GenerateInvoiceUseCase({
      get: async () => documentModel
    }),
    images
  );
  render(createElement(ShareProbe, { shareInvoice }));

  fireEvent.click(screen.getByRole('button', { name: 'share' }));
  assert.equal((await screen.findByRole('button', { name: 'again' })).textContent, 'again');
  assert.ok(screen.getByText('invoiceImageReady'));

  fireEvent.click(screen.getByRole('button', { name: 'again' }));
  await screen.findByRole('button', { name: 'share' });
  assert.equal(screen.queryByText('invoiceImageReady'), null);
});
