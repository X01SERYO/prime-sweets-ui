import html2canvas from 'html2canvas';
import type { InvoiceImagePort, InvoiceImageResult } from '@/modules/fulfillment-output/application/ports/invoiceImage.port';

function fileName(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date());
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? '00';
  return `${value('year')}${value('month')}${value('day')}-${value('hour')}${value('minute')}${value('second')}.png`;
}

function whenReady(image: HTMLImageElement): Promise<void> {
  if (image.complete) {
    return Promise.resolve();
  }
  return new Promise(resolve => {
    image.onload = () => resolve();
    image.onerror = () => resolve();
  });
}

const watermarkLines = ['BORRADOR', 'SUJETO A CAMBIOS'];

function placeWatermark(sheet: HTMLElement): void {
  const head = sheet.querySelector('.invoice-head');
  if (!(head instanceof HTMLElement) || sheet.querySelector('.invoice-void-mark')) {
    return;
  }
  const mark = window.document.createElement('p');
  mark.className = 'invoice-draft-mark';
  const span = window.document.createElement('span');
  span.style.display = 'block';
  span.style.lineHeight = '1.05';
  span.style.textAlign = 'center';
  span.append(watermarkLines[0], window.document.createElement('br'), watermarkLines[1]);
  mark.appendChild(span);
  head.appendChild(mark);
  const probe = window.document.createElement('span');
  probe.textContent = watermarkLines[1];
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.style.whiteSpace = 'nowrap';
  probe.style.font = '700 16px Fraunces, Georgia, serif';
  window.document.body.appendChild(probe);
  const widthAt16 = probe.getBoundingClientRect().width || 1;
  probe.remove();
  const fit = head.clientWidth / Math.cos((28 * Math.PI) / 180);
  const size = Math.min(72, Math.max(34, (16 * fit * 1.7) / widthAt16));
  span.style.fontSize = `${size}px`;
}

async function logoDataUrl(source: HTMLImageElement): Promise<string | null> {
  try {
    const response = await fetch(source.currentSrc || source.src);
    const blob = await response.blob();
    return await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function rasterLogo(dataUrl: string, width: number, height: number): Promise<string> {
  const image = new window.Image();
  image.width = width * 2;
  image.height = height * 2;
  image.src = dataUrl;
  await whenReady(image);
  const canvas = window.document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const context = canvas.getContext('2d');
  if (!context) {
    return dataUrl;
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

function rasterScale(width: number, height: number): number {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  let scale = typeof memory === 'number' && memory <= 4 ? 1 : 2;
  const longest = Math.max(width, height, 1);
  if (longest * scale > 4096) {
    scale = 4096 / longest;
  }
  return scale;
}

async function toPng(): Promise<Blob> {
  const shown = window.document.querySelector('dialog.invoice-preview-modal .invoice-sheet');
  if (!(shown instanceof HTMLElement)) {
    throw new Error('invoice sheet missing');
  }
  const host = window.document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.pointerEvents = 'none';
  host.style.width = `${shown.offsetWidth}px`;
  host.style.background = '#fff';
  const sheet = shown.cloneNode(true);
  if (!(sheet instanceof HTMLElement)) {
    throw new Error('invoice sheet missing');
  }
  const sourceLogo = shown.querySelector('img');
  const cloneLogo = sheet.querySelector('img');
  if (sourceLogo instanceof HTMLImageElement && cloneLogo instanceof HTMLImageElement) {
    const box = sourceLogo.getBoundingClientRect();
    const width = Math.max(1, Math.round(box.width / 2));
    const height = Math.max(1, Math.round(box.width > 0 ? (box.height / box.width) * width : width));
    cloneLogo.style.display = 'block';
    cloneLogo.style.width = `${width}px`;
    cloneLogo.style.height = `${height}px`;
    cloneLogo.style.maxWidth = `${width}px`;
    cloneLogo.style.objectFit = 'contain';
    cloneLogo.style.margin = '0 auto 0.85rem';
    const dataUrl = await logoDataUrl(sourceLogo);
    if (dataUrl) {
      cloneLogo.src = await rasterLogo(dataUrl, width, height);
    }
  }
  placeWatermark(sheet);
  host.appendChild(sheet);
  window.document.body.appendChild(host);
  try {
    await Promise.all([...sheet.querySelectorAll('img')].map(image => whenReady(image)));
    const canvas = await html2canvas(sheet, {
      scale: rasterScale(shown.offsetWidth, shown.offsetHeight),
      backgroundColor: '#ffffff',
      useCORS: true
    });
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) {
      throw new Error('png missing');
    }
    return blob;
  } finally {
    host.remove();
  }
}

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function canShareFile(file: File): boolean {
  return (
    window.matchMedia('(max-width: 40rem)').matches &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  );
}

export class BrowserInvoiceImage implements InvoiceImagePort {
  private pending: File | null = null;

  async publish(): Promise<InvoiceImageResult> {
    const blob = await toPng();
    const file = new File([blob], fileName(), { type: 'image/png' });
    if (!canShareFile(file)) {
      this.pending = null;
      download(blob, file.name);
      return 'downloaded';
    }
    this.pending = file;
    try {
      await navigator.share({ files: [file], title: file.name });
      this.pending = null;
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        this.pending = null;
        return 'shared';
      }
      return 'ready';
    }
  }

  async shareReady(): Promise<InvoiceImageResult> {
    const file = this.pending;
    if (!file) {
      throw new Error('invoice image missing');
    }
    if (!canShareFile(file)) {
      this.pending = null;
      download(file, file.name);
      return 'downloaded';
    }
    try {
      await navigator.share({ files: [file], title: file.name });
      this.pending = null;
      return 'shared';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        this.pending = null;
        return 'shared';
      }
      throw error;
    }
  }
}
