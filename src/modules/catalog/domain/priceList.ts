import type { CatalogProduct } from '@/modules/catalog/domain/models/catalogProduct';

export type PriceListLine = {
  name: string;
  wholesalePrice: number | null;
  retailPrice: number | null;
};

export type PriceListBrand = {
  brand: string;
  products: PriceListLine[];
};

export function buildPriceList(products: CatalogProduct[], unnamedBrand: string, unnamedProduct: string): PriceListBrand[] {
  const groups = new Map<string, PriceListLine[]>();
  for (const product of products) {
    const brand = product.brandName?.trim() || unnamedBrand;
    const line: PriceListLine = {
      name: product.name?.trim() || unnamedProduct,
      wholesalePrice: product.wholesalePrice,
      retailPrice: product.retailPrice
    };
    const current = groups.get(brand);
    if (current) {
      current.push(line);
    } else {
      groups.set(brand, [line]);
    }
  }
  return [...groups.entries()]
    .sort(([left], [right]) => left.localeCompare(right, 'es'))
    .map(([brand, lines]) => ({
      brand,
      products: lines.sort((left, right) => left.name.localeCompare(right.name, 'es'))
    }));
}
