import type { RetailDayPort } from '@/modules/retail-sales/application/ports/retailDay.port';
import { RetailInvalidError } from '@/modules/retail-sales/domain/errors/retailInvalid.error';
import type { CounterSaleType, RetailDayModel, RetailSetSale } from '@/modules/retail-sales/domain/models/retailDay';
import { toRetailDay, toRetailDayPage } from '@/modules/retail-sales/adapters/infrastructure/retailDayMapper';
import { toInvoiceDocument } from '@/modules/fulfillment-output/adapters/infrastructure/invoiceMapper';
import type { RetailDayPage } from '@/modules/retail-sales/domain/models/retailDay';
import { HttpRequestError, type HttpClient } from '@/shared/infrastructure/http/httpClient';

interface Envelope {
  success?: unknown;
  data?: unknown;
  code?: unknown;
}

function readDay(body: Envelope): RetailDayModel {
  if (!body || body.success !== true) {
    throw new RetailInvalidError(typeof body?.code === 'string' ? body.code : 'RETAIL_INVALID');
  }
  return toRetailDay(body.data);
}

function rethrow(error: unknown): never {
  if (error instanceof HttpRequestError) {
    throw new RetailInvalidError(error.code ?? 'RETAIL_FAILED');
  }
  throw error;
}

export class HttpRetailDay implements RetailDayPort {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async getToday(): Promise<RetailDayModel> {
    try {
      return readDay(await this.http.get<Envelope>('/retail-days/today'));
    } catch (error) {
      rethrow(error);
    }
  }

  async addItem(productId: string, quantity: number, paymentMethodId?: string, saleType?: CounterSaleType): Promise<RetailDayModel> {
    try {
      return readDay(await this.http.post<Envelope>('/retail-days/today/items', { productId, quantity, paymentMethodId, saleType }));
    } catch (error) {
      rethrow(error);
    }
  }

  async setQuantity(productId: string, quantity: number, paymentMethodId?: string, saleType?: CounterSaleType): Promise<RetailDayModel> {
    try {
      return readDay(
        await this.http.patch<Envelope>(`/retail-days/today/items/${encodeURIComponent(productId)}`, { quantity, paymentMethodId, saleType })
      );
    } catch (error) {
      rethrow(error);
    }
  }

  async sellSet(input: { paymentMethodId: string; printInvoice: boolean; saleType?: CounterSaleType; items: { productId: string; quantity: number }[] }): Promise<RetailSetSale> {
    try {
      const body = await this.http.post<Envelope>('/retail-days/today/sets', input);
      if (!body || body.success !== true || !body.data || typeof body.data !== 'object') {
        throw new RetailInvalidError();
      }
      const data = body.data as { day?: unknown; ticket?: unknown; invoice?: unknown };
      const day = toRetailDay(data.day);
      const ticket = data.ticket as { paymentMethodName?: unknown; printInvoice?: unknown; totalAmount?: unknown; items?: unknown };
      if (typeof ticket.paymentMethodName !== 'string' || !Array.isArray(ticket.items)) {
        throw new RetailInvalidError();
      }
      return {
        day,
        ticket: {
          paymentMethodName: ticket.paymentMethodName,
          printInvoice: ticket.printInvoice === true,
          totalAmount: Number(ticket.totalAmount),
          items: ticket.items.flatMap(row => {
            if (!row || typeof row !== 'object') {
              return [];
            }
            const line = row as Record<string, unknown>;
            if (typeof line.productName !== 'string') {
              return [];
            }
            return [{
              productName: line.productName,
              quantity: Number(line.quantity),
              retailPrice: Number(line.retailPrice ?? line.unitPrice),
              totalPrice: Number(line.totalPrice)
            }];
          })
        },
        invoice: data.invoice
          ? (() => {
              const document = toInvoiceDocument(data.invoice);
              return { ...document, logo: document.logo ? this.http.url(document.logo) : document.logo };
            })()
          : null
      };
    } catch (error) {
      rethrow(error);
    }
  }

  async removeItem(productId: string, paymentMethodId?: string, saleType?: CounterSaleType): Promise<RetailDayModel> {
    try {
      const params = new URLSearchParams();
      if (paymentMethodId) {
        params.set('paymentMethodId', paymentMethodId);
      }
      if (saleType) {
        params.set('saleType', saleType);
      }
      const query = params.size > 0 ? `?${params.toString()}` : '';
      return readDay(await this.http.delete<Envelope>(`/retail-days/today/items/${encodeURIComponent(productId)}${query}`));
    } catch (error) {
      rethrow(error);
    }
  }

  async list(status: 'UNREVIEWED' | 'REVIEWED', page: number, pageSize: number): Promise<RetailDayPage> {
    try {
      const body = await this.http.get<Envelope>(
        `/retail-days?status=${status}&page=${page}&pageSize=${pageSize}`
      );
      if (!body || body.success !== true) {
        throw new RetailInvalidError();
      }
      return toRetailDayPage(body.data);
    } catch (error) {
      rethrow(error);
    }
  }

  async review(dates: string[]): Promise<void> {
    try {
      const body = await this.http.post<Envelope>('/retail-days/review', { dates });
      if (!body || body.success !== true) {
        throw new RetailInvalidError(typeof body?.code === 'string' ? body.code : 'RETAIL_INVALID');
      }
    } catch (error) {
      rethrow(error);
    }
  }
}
