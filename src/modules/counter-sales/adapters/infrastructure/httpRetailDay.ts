import type { RetailDayPort } from '@/modules/counter-sales/application/ports/retailDay.port';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';
import type {
  CounterChange,
  CounterSaleResult,
  CounterSaleType,
  RetailDayModel,
  RetailDayPage
} from '@/modules/counter-sales/domain/models/retailDay';
import { toRemovedPayment, toRetailDay, toRetailDayPage } from '@/modules/counter-sales/adapters/infrastructure/retailDayMapper';
import { toInvoiceDocument } from '@/modules/fulfillment-output/adapters/infrastructure/invoiceMapper';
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

function readChange(body: Envelope): CounterChange {
  if (!body || body.success !== true || !body.data || typeof body.data !== 'object') {
    throw new RetailInvalidError(typeof body?.code === 'string' ? body.code : 'RETAIL_INVALID');
  }
  const data = body.data as { day?: unknown; removed?: unknown };
  return { day: toRetailDay(data.day), removed: toRemovedPayment(data.removed) };
}

function rethrow(error: unknown): never {
  if (error instanceof HttpRequestError) {
    throw new RetailInvalidError(error.code ?? 'RETAIL_FAILED');
  }
  throw error;
}

function priceListOf(saleType?: CounterSaleType): CounterSaleType {
  return saleType === 'WHOLESALE' ? 'WHOLESALE' : 'RETAIL';
}

export class HttpRetailDay implements RetailDayPort {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async getToday(): Promise<RetailDayModel> {
    try {
      return readDay(await this.http.get<Envelope>('/business-days/today'));
    } catch (error) {
      rethrow(error);
    }
  }

  async getDay(date: string): Promise<RetailDayModel> {
    try {
      return readDay(await this.http.get<Envelope>(`/business-days/${encodeURIComponent(date)}`));
    } catch (error) {
      rethrow(error);
    }
  }

  async addItem(productId: string, quantity: number, saleType?: CounterSaleType, businessDate?: string): Promise<RetailDayModel> {
    try {
      return readDay(
        await this.http.post<Envelope>('/counter-sales/items', {
          priceList: priceListOf(saleType),
          productId,
          quantity,
          ...(businessDate ? { businessDate } : {})
        })
      );
    } catch (error) {
      rethrow(error);
    }
  }

  async setQuantity(productId: string, quantity: number, saleType?: CounterSaleType, businessDate?: string): Promise<CounterChange> {
    try {
      return readChange(
        await this.http.patch<Envelope>(`/counter-sales/items/${encodeURIComponent(productId)}`, {
          priceList: priceListOf(saleType),
          quantity,
          ...(businessDate ? { businessDate } : {})
        })
      );
    } catch (error) {
      rethrow(error);
    }
  }

  async record(input: {
    priceList: CounterSaleType;
    printInvoice: boolean;
    items: { productId: string; quantity: number }[];
    payments: { paymentMethodId: string; amount: number }[];
    businessDate?: string;
  }): Promise<CounterSaleResult> {
    try {
      const body = await this.http.post<Envelope>('/counter-sales', input);
      if (!body || body.success !== true || !body.data || typeof body.data !== 'object') {
        throw new RetailInvalidError();
      }
      const data = body.data as { day?: unknown; invoice?: unknown };
      const invoice = data.invoice
        ? (() => {
            const document = toInvoiceDocument(data.invoice);
            return { ...document, logo: document.logo ? this.http.url(document.logo) : document.logo };
          })()
        : null;
      return {
        day: toRetailDay(data.day),
        invoice,
        payments: input.payments.map(payment => ({ name: payment.paymentMethodId, amount: payment.amount }))
      };
    } catch (error) {
      rethrow(error);
    }
  }

  async removeItem(productId: string, saleType?: CounterSaleType, businessDate?: string): Promise<CounterChange> {
    try {
      const query = new URLSearchParams({ priceList: priceListOf(saleType) });
      if (businessDate) query.set('businessDate', businessDate);
      return readChange(await this.http.delete<Envelope>(`/counter-sales/items/${encodeURIComponent(productId)}?${query}`));
    } catch (error) {
      rethrow(error);
    }
  }

  async list(status: 'UNREVIEWED' | 'REVIEWED', page: number, pageSize: number): Promise<RetailDayPage> {
    try {
      const body = await this.http.get<Envelope>(`/business-days?status=${status}&page=${page}&pageSize=${pageSize}`);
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
      const body = await this.http.post<Envelope>('/business-days/review', { dates });
      if (!body || body.success !== true) {
        throw new RetailInvalidError(typeof body?.code === 'string' ? body.code : 'RETAIL_INVALID');
      }
    } catch (error) {
      rethrow(error);
    }
  }
}
