import type { RetailProductOption } from '@/modules/counter-sales/domain/models/retailDay';

export interface RetailProductSearchPort {
  search(query: string): Promise<RetailProductOption[]>;
}
