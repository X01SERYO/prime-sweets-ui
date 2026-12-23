import { AccountingInvalidError } from '@/modules/accounting/domain/errors/accountingInvalid.error';
import { messages, type MessageKey } from '@/shared/i18n/messages';

export function accountingErrorKey(error: unknown, fallback: MessageKey): MessageKey {
  if (error instanceof AccountingInvalidError && error.code in messages.es) {
    return error.code as MessageKey;
  }
  return fallback;
}
