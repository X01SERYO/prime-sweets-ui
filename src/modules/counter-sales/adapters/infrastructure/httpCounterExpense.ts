import type { CounterExpensePort } from '@/modules/counter-sales/application/ports/counterExpense.port';
import { toCounterExpense, toCounterExpenseList } from '@/modules/counter-sales/adapters/infrastructure/counterExpenseMapper';
import { ExpenseInvalidError } from '@/modules/counter-sales/domain/errors/expenseInvalid.error';
import type { CounterExpense, CounterExpenseDraft, CounterExpenseFilter, CounterExpenseList } from '@/modules/counter-sales/domain/models/counterExpense';
import { HttpRequestError, type HttpClient } from '@/shared/infrastructure/http/httpClient';

interface Envelope {
  success?: unknown;
  data?: unknown;
  code?: unknown;
}

export class HttpCounterExpense implements CounterExpensePort {
  private readonly http: HttpClient;

  constructor(http: HttpClient) {
    this.http = http;
  }

  async list(from: string, to: string, filter: CounterExpenseFilter = {}): Promise<CounterExpenseList> {
    try {
      const query = new URLSearchParams({ from, to });
      if (filter.invoiceName) query.set('invoiceName', filter.invoiceName);
      if (filter.supplierId) query.set('supplierId', filter.supplierId);
      if (filter.reportedToDian !== undefined) query.set('reportedToDian', String(filter.reportedToDian));
      if (filter.countsInTill !== undefined) query.set('countsInTill', String(filter.countsInTill));
      return toCounterExpenseList(readData(await this.http.get<Envelope>(`/counter-expenses?${query.toString()}`)));
    } catch (error) {
      rethrow(error);
    }
  }

  async add(expense: CounterExpenseDraft): Promise<CounterExpense> {
    try {
      return toCounterExpense(readData(await this.http.post<Envelope>('/counter-expenses', expense)));
    } catch (error) {
      rethrow(error);
    }
  }

  async update(id: string, expense: CounterExpenseDraft): Promise<CounterExpense> {
    try {
      return toCounterExpense(readData(await this.http.patch<Envelope>(`/counter-expenses/${id}`, expense)));
    } catch (error) {
      rethrow(error);
    }
  }

  async remove(id: string): Promise<void> {
    try {
      readData(await this.http.delete<Envelope>(`/counter-expenses/${id}`));
    } catch (error) {
      rethrow(error);
    }
  }
}

function readData(body: Envelope): unknown {
  if (!body || body.success !== true) {
    throw new ExpenseInvalidError(typeof body?.code === 'string' ? body.code : 'EXPENSE_INVALID');
  }
  return body.data;
}

function rethrow(error: unknown): never {
  if (error instanceof HttpRequestError) {
    throw new ExpenseInvalidError(error.code ?? 'EXPENSE_FAILED');
  }
  throw error;
}
