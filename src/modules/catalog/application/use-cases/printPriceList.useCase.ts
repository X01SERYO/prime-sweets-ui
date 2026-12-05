import type { CatalogProductPort } from '@/modules/catalog/application/ports/catalogProduct.port';
import type { PriceListLabels, PriceListPrintPort } from '@/modules/catalog/application/ports/priceListPrint.port';
import { buildPriceList } from '@/modules/catalog/domain/priceList';

const pageSize = 50;

export class PrintPriceListUseCase {
  private readonly catalog: CatalogProductPort;
  private readonly printer: PriceListPrintPort;

  constructor(catalog: CatalogProductPort, printer: PriceListPrintPort) {
    this.catalog = catalog;
    this.printer = printer;
  }

  async execute(unnamedBrand: string, unnamedProduct: string, labels: PriceListLabels): Promise<void> {
    const products = [];
    let page = 1;
    for (;;) {
      const found = await this.catalog.list(page, pageSize);
      products.push(...found.items);
      if (products.length >= found.total) {
        break;
      }
      page += 1;
    }
    this.printer.print(buildPriceList(products, unnamedBrand, unnamedProduct), labels);
  }
}
