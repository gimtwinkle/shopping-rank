import { products, sampleOffers, type Product } from '../fixtures/lip-balms';
import { compareOffers } from './price-comparison';

export const purposes = ['보습력', '발색', '무향', '휴대성'] as const;
export type ShoppingPurpose = (typeof purposes)[number];

const purposeFeatures: Record<ShoppingPurpose, string> = {
  보습력: '건조한 입술용',
  발색: '은은한 발색',
  무향: '무향',
  휴대성: '휴대하기 편한 스틱',
};
export const won = (amount: number) => `${amount.toLocaleString('ko-KR')}원`;

export function productComparison(product: Product) {
  return compareOffers(product.variant, sampleOffers);
}

export function bestPrice(product: Product) {
  return productComparison(product).bestTotal;
}

export function searchProducts(query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  return products.filter((product) => {
    const searchable = [product.name, product.brand, product.option, product.finish, ...product.features].join(' ').toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
}

export function recommendProducts(budget: number, query: string, priorities: readonly ShoppingPurpose[]) {
  if (!Number.isSafeInteger(budget) || budget <= 0) return [];
  const features = priorities.map((purpose) => purposeFeatures[purpose]);
  return searchProducts(query).flatMap((product) => {
    const total = bestPrice(product);
    return total !== null && total <= budget && features.every((feature) => product.features.includes(feature))
      ? [{ product, total, reasons: features }]
      : [];
  }).sort((a, b) => a.total - b.total).slice(0, 3);
}
