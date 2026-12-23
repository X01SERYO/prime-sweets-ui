import type { RetailProductSearchPort } from '@/modules/counter-sales/application/ports/retailProductSearch.port';
import type { RetailProductOption } from '@/modules/counter-sales/domain/models/retailDay';
import { isProductSearchTerm } from '@/modules/catalog/domain/productSearchTerm';

export class SearchRetailProductsUseCase {
  private readonly searchPort: RetailProductSearchPort;

  constructor(searchPort: RetailProductSearchPort) {
    this.searchPort = searchPort;
  }

  async execute(query: string): Promise<RetailProductOption[]> {
    const term = query.trim();
    if (!isProductSearchTerm(term)) {
      return [];
    }
    return this.searchPort.search(term);
  }
}
