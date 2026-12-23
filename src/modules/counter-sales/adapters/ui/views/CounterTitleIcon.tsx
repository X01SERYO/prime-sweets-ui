import { Calculator, ClipboardCheck, Package, Receipt, ShoppingBag } from 'lucide-react';
import type { CounterSaleType } from '@/modules/counter-sales/domain/models/retailDay';

export function CounterTitleIcon({
  saleType,
  page
}: {
  saleType?: CounterSaleType;
  page?: 'close' | 'expenses' | 'accounting';
}) {
  const Icon =
    page === 'expenses' ? Receipt : page === 'accounting' ? Calculator : saleType === undefined ? ClipboardCheck : saleType === 'WHOLESALE' ? Package : ShoppingBag;
  return <Icon className="counter-title-icon" aria-hidden="true" strokeWidth={2} />;
}
