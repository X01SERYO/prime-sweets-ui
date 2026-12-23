import type { ClosingCashPort } from '@/modules/accounting/application/ports/closingCash.port';
import { toClosingCash } from '@/modules/accounting/adapters/infrastructure/accountingMapper';
import { AccountingInvalidError } from '@/modules/accounting/domain/errors/accountingInvalid.error';
import type { CashDraft, ClosingCash, TillDraft } from '@/modules/accounting/domain/models/accounting';
import { HttpRequestError, type HttpClient } from '@/shared/infrastructure/http/httpClient';

interface Envelope {
  success?: unknown;
  data?: unknown;
  code?: unknown;
}

export class HttpClosingCash implements ClosingCashPort {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async record(closingId: string, cash: CashDraft): Promise<ClosingCash> {
    try {
      const body = await this.http.post<Envelope>(`/accounting/closings/${encodeURIComponent(closingId)}/cash`, cash);
      if (!body || body.success !== true) {
        throw new AccountingInvalidError(typeof body?.code === 'string' ? body.code : 'ACCOUNTING_INVALID');
      }
      return toClosingCash(body.data);
    } catch (error) {
      if (error instanceof HttpRequestError) {
        throw new AccountingInvalidError(error.code ?? 'ACCOUNTING_FAILED');
      }
      throw error;
    }
  }

  async saveTill(closingId: string, till: TillDraft): Promise<TillDraft> {
    try {
      const body = await this.http.post<Envelope>(`/accounting/closings/${encodeURIComponent(closingId)}/till`, till);
      if (!body || body.success !== true) {
        throw new AccountingInvalidError(typeof body?.code === 'string' ? body.code : 'ACCOUNTING_INVALID');
      }
      const data = body.data;
      if (!data || typeof data !== 'object' || typeof (data as { tillBalance?: unknown }).tillBalance !== 'number') {
        throw new AccountingInvalidError();
      }
      return { tillBalance: (data as { tillBalance: number }).tillBalance };
    } catch (error) {
      if (error instanceof HttpRequestError) {
        throw new AccountingInvalidError(error.code ?? 'ACCOUNTING_FAILED');
      }
      throw error;
    }
  }
}
