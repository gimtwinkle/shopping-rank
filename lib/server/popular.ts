import 'server-only';
import { bestCoupang, CoupangError, searchCoupang, type CoupangProduct } from './coupang';

// Signed requests differ every second, so fetch caching can't help. Keep recent
// results in this process to stay under Coupang's call limit.
const TTL = 60 * 60_000;
const MAX_ENTRIES = 200;
type Cache = Map<string, { at: number; products: CoupangProduct[] }>;
// On globalThis so dev reloads don't drop it and spend more calls.
const store = globalThis as typeof globalThis & { __coupangCache?: Cache };
const cache = (store.__coupangCache ??= new Map());

export type CoupangResult = { products: CoupangProduct[]; error: string | null };

async function cached(key: string, load: () => Promise<CoupangProduct[]>): Promise<CoupangResult> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return { products: hit.products, error: null };
  try {
    const products = (await load()).sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || 0);
    cache.delete(key);
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
    cache.set(key, { at: Date.now(), products });
    return { products, error: null };
  } catch (error) {
    console.error('[coupang]', error instanceof Error ? error.message : error);
    return { products: [], error: error instanceof CoupangError ? error.message : '쿠팡 상품을 불러오지 못했어요.' };
  }
}

export const coupangTop = (query: string) => cached(`search:${query}`, () => searchCoupang(query, 10));
export const coupangBest = (categoryId: number) => cached(`best:${categoryId}`, () => bestCoupang(categoryId));

/** Options of one product share an id; keep the highest-placed one. */
export function uniqueProducts(products: CoupangProduct[], limit: number) {
  const seen = new Set<string>();
  return products.filter(p => !seen.has(p.id) && seen.add(p.id)).slice(0, limit);
}
