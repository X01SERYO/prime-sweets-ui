import type { AccountingPort } from '@/modules/accounting/application/ports/accounting.port';
import { toCounterAccounting, toRouteAccounting } from '@/modules/accounting/adapters/infrastructure/accountingMapper';
import { AccountingInvalidError } from '@/modules/accounting/domain/errors/accountingInvalid.error';
import type { CounterAccounting, RouteAccounting } from '@/modules/accounting/domain/models/accounting';
import { HttpRequestError, type HttpClient } from '@/shared/infrastructure/http/httpClient';

interface Envelope {
  success?: unknown;
  data?: unknown;
  code?: unknown;
}

export class HttpAccounting implements AccountingPort {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async route(from: string, to: string): Promise<RouteAccounting> {
    try {
      return toRouteAccounting(readData(await this.http.get<Envelope>(`/accounting/route?from=${from}&to=${to}`)));
    } catch (error) {
      rethrow(error);
    }
  }

  async counter(from: string, to: string): Promise<CounterAccounting> {
    try {
      return toCounterAccounting(readData(await this.http.get<Envelope>(`/accounting/counter?from=${from}&to=${to}`)));
    } catch (error) {
      rethrow(error);
    }
  }
}

function readData(body: Envelope): unknown {
  if (!body || body.success !== true) {
    throw new AccountingInvalidError(typeof body?.code === 'string' ? body.code : 'ACCOUNTING_INVALID');
  }
  return body.data;
}

function rethrow(error: unknown): never {
  if (error instanceof HttpRequestError) {
    throw new AccountingInvalidError(error.code ?? 'ACCOUNTING_FAILED');
  }
  throw error;
}
