import type { PriceListBrand } from '@/modules/catalog/domain/priceList';

export type PriceListLabels = {
  title: string;
  wholesale: string;
  retail: string;
  noPrice: string;
};

export interface PriceListPrintPort {
  print(brands: PriceListBrand[], labels: PriceListLabels): void;
}
