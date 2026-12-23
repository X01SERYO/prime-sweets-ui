import { ExpenseInvalidError } from '@/modules/counter-sales/domain/errors/expenseInvalid.error';
import { messages, type MessageKey } from '@/shared/i18n/messages';

export function expenseErrorKey(error: unknown, fallback: MessageKey): MessageKey {
  if (error instanceof ExpenseInvalidError) {
    if (error.code === 'BUSINESS_DAY_CLOSED') return 'expenseClosed';
    if (error.code in messages.es) return error.code as MessageKey;
  }
  return fallback;
}
