import 'server-only';
import type { Category } from '@/lib/categories';
import { NAVER_ITEMS } from '@/lib/naver-items';
import { looksOutdated } from '@/lib/outdated';
import type { CoupangProduct } from './coupang';
import { coupangItem } from './popular';

/**
 * First product named after the item, else the first sharing two letters in a row with it.
 * Coupang pads weak searches with unrelated products, so none may qualify.
 */
function productFor(item: string, results: CoupangProduct[]) {
  const products = [...results].sort((a, b) => Number(looksOutdated(a.name)) - Number(looksOutdated(b.name)));
  const word = item.replace(/^남자/, '').toLowerCase();
  const pairs = Array.from({ length: word.length - 1 }, (_, i) => word.slice(i, i + 2));
  const names = products.map(product => product.name.replace(/\s/g, '').toLowerCase());
  const exact = names.findIndex(name => name.includes(word));
  return products[exact >= 0 ? exact : names.findIndex(name => pairs.some(pair => name.includes(pair)))];
}

/** Each item's product, null when none fits. Items whose search failed are left out. */
export async function itemProducts(categoryId: Category['id'], words: string[]): Promise<Record<string, CoupangProduct | null>> {
  const { prefix = '' } = NAVER_ITEMS[categoryId];
  const rows = await Promise.all(
    words.map(async word => {
      const { products, error } = await coupangItem(prefix + word);
      return error ? [] : [[word, productFor(word, products) ?? null] as const];
    }),
  );
  return Object.fromEntries(rows.flat());
}
