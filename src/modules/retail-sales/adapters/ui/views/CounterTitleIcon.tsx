import { ClipboardCheck, Package, ShoppingBag } from 'lucide-react';
import type { CounterSaleType } from '@/modules/retail-sales/domain/models/retailDay';

export function CounterTitleIcon({ saleType }: { saleType?: CounterSaleType }) {
  const Icon = saleType === undefined ? ClipboardCheck : saleType === 'WHOLESALE' ? Package : ShoppingBag;
  return <Icon className="counter-title-icon" aria-hidden="true" strokeWidth={2} />;
}
