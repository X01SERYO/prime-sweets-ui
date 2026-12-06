import type { PaymentMethodModel, PaymentMethodPort } from '@/modules/sales/application/ports/paymentMethod.port';
import type { HttpClient } from '@/shared/infrastructure/http/httpClient';

export class HttpPaymentMethod implements PaymentMethodPort {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async list(): Promise<PaymentMethodModel[]> {
    const body = await this.http.get<{ success?: unknown; data?: unknown }>('/payment-methods');
    if (!body || body.success !== true || !Array.isArray(body.data)) {
      return [];
    }
    return body.data.flatMap(row => {
      if (!row || typeof row !== 'object') {
        return [];
      }
      const method = row as Record<string, unknown>;
      if (typeof method.id !== 'string' || typeof method.code !== 'string' || typeof method.name !== 'string') {
        return [];
      }
      return [{ id: method.id, code: method.code, name: method.name }];
    });
  }
}