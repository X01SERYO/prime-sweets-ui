import type { MessageKey } from '@/shared/i18n/messages';
import { RetailInvalidError } from '@/modules/counter-sales/domain/errors/retailInvalid.error';

const codes: Record<string, MessageKey> = {
  BUSINESS_DAY_CLOSED: 'retailClosed',
  BUSINESS_DAY_ALREADY_REVIEWED: 'retailAlreadyReviewed',
  BUSINESS_DAY_EMPTY: 'retailSaveFailed',
  PRODUCT_WITHOUT_PRICE: 'retailNoPrice',
  PRODUCT_NOT_FOUND: 'retailNotFound',
  COUNTER_PRODUCT_NOT_FOUND: 'retailNotFound',
  INVALID_SALE_QUANTITY: 'retailSaveFailed',
  PAYMENT_METHOD_UNKNOWN: 'retailSaveFailed',
  PAYMENTS_DO_NOT_MATCH_TOTAL: 'retailPaymentsMismatch',
  COUNTER_SALE_REQUIRES_PAYMENT: 'retailPaymentsMismatch',
  DUPLICATE_PAYMENT_METHOD: 'retailPaymentsMismatch',
  INVALID_PAYMENT_AMOUNT: 'retailPaymentsMismatch'
};

export function retailErrorKey(error: unknown): MessageKey {
  if (error instanceof RetailInvalidError && error.code in codes) {
    return codes[error.code];
  }
  return 'retailSaveFailed';
}
