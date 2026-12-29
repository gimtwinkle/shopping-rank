import 'server-only';
import { bestCoupang, CATEGORY_CALLS_PER_MINUTE, CoupangError, deeplinkCoupang, goldboxCoupang, searchCoupang, type CoupangProduct } from './coupang';

// Signed requests differ every second, so fetch caching can't help. Keep recent
// results in this process to stay under Coupang's call limit.
const TTL = 60 * 60_000;
const MAX_ENTRIES = 200;
type Found = { products: CoupangProduct[]; moreUrl: string | null };
type Cache = Map<string, Found & { at: number }>;
// On globalThis so dev reloads don't drop it and spend more calls.
const store = globalThis as typeof globalThis & { __coupangFound?: Cache };
const cache = (store.__coupangFound ??= new Map());

export type CoupangResult = Found & { error: string | null };

async function cached(key: string, load: () => Promise<Found>): Promise<CoupangResult> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return { products: hit.products, moreUrl: hit.moreUrl, error: null };
  try {
    const { products: loaded, moreUrl } = await load();
    const products = loaded.sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || 0);
    cache.delete(key);
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
    cache.set(key, { at: Date.now(), products, moreUrl });
    return { products, moreUrl, error: null };
  } catch (error) {
    console.error('[coupang]', error instanceof Error ? error.message : error);
    return { products: [], moreUrl: null, error: error instanceof CoupangError ? error.message : '쿠팡 상품을 불러오지 못했어요.' };
  }
}

const only = async (products: Promise<CoupangProduct[]>): Promise<Found> => ({ products: await products, moreUrl: null });

/** Today's deals. Keyed by the day that starts at 7:30 in Korea, when Coupang replaces them. */
export const coupangDeals = () =>
  cached(`goldbox:${new Date(Date.now() + 1.5 * 3_600_000).toISOString().slice(0, 10)}`, () => only(goldboxCoupang()));

/** Coupang answers a search it has no results for with today's deals. Treat those as no results. */
async function search(query: string, maxCalls?: number): Promise<Found> {
  const found = await searchCoupang(query, 10, maxCalls);
  // Deals span many categories, real results few, so most searches skip the comparison.
  if (new Set(found.products.map(p => p.category)).size < 4) return found;
  const deals = new Set((await coupangDeals()).products.map(p => p.id));
  const matching = found.products.filter(p => deals.has(p.id)).length;
  return matching >= found.products.length * 0.8 ? { ...found, products: [] } : found;
}

export const coupangTop = (query: string) => cached(`search:${query}`, () => search(query));
/** Same results as coupangTop, for category pages: gives way to searches when calls run low. */
export const coupangItem = (query: string) => cached(`search:${query}`, () => search(query, CATEGORY_CALLS_PER_MINUTE));
export const coupangBest = (categoryId: number, maxCalls?: number) =>
  cached(`best:${categoryId}`, () => only(bestCoupang(categoryId, 100, maxCalls)));

/** An affiliate link to a product the searches don't return, or a plain one if Coupang gives none. */
export async function coupangLink(id: string) {
  const address = `https://www.coupang.com/vp/products/${id}`;
  const { moreUrl } = await cached(`link:${id}`, async () => ({ products: [], moreUrl: await deeplinkCoupang(address) }));
  return moreUrl ?? address;
}

/** Options of one product share an id; keep the highest-placed one. */
export function uniqueProducts(products: CoupangProduct[], limit: number) {
  const seen = new Set<string>();
  return products.filter(p => !seen.has(p.id) && seen.add(p.id)).slice(0, limit);
}
