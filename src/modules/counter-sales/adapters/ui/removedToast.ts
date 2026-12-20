import type { RemovedPayment } from '@/modules/counter-sales/domain/models/retailDay';
import { formatCurrency } from '@/shared/domain/money';

function methodPhrase(code: string, name: string, amount: number, locale: 'es' | 'en'): string {
  const money = formatCurrency(amount);
  if (code === 'CASH') {
    return locale === 'en' ? `${money} in cash` : `${money} en efectivo`;
  }
  if (code === 'NEQUI') {
    return locale === 'en' ? `${money} by Nequi` : `${money} por Nequi`;
  }
  return locale === 'en' ? `${money} by ${name}` : `${money} por ${name}`;
}

export function removedToast(removed: RemovedPayment, locale: 'es' | 'en'): string | null {
  const parts = removed.byMethod.filter(method => method.amount > 0);
  if (parts.length === 0) {
    return null;
  }
  const phrases = parts.map(method => methodPhrase(method.code, method.name, method.amount, locale));
  if (locale === 'en') {
    if (phrases.length === 1) {
      return `Removed ${phrases[0]}`;
    }
    return `Removed ${phrases.slice(0, -1).join(', ')} and ${phrases[phrases.length - 1]}`;
  }
  if (phrases.length === 1) {
    return `Se quitó ${phrases[0]}`;
  }
  return `Se quitó ${phrases.slice(0, -1).join(', ')} y ${phrases[phrases.length - 1]}`;
}
