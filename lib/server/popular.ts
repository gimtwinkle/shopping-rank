import 'server-only';
import { cache as perRequest } from 'react';
import { bestCoupang, CATEGORY_CALLS_PER_MINUTE, CoupangError, deeplinksCoupang, goldboxCoupang, searchCoupang, type CoupangProduct } from './coupang';

// Signed requests differ every second, so fetch caching can't help. Keep recent
// results in this process to stay under Coupang's call limit.
const TTL = 60 * 60_000;
const PHOTO_CALLS_PER_MINUTE = 15;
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

/** Asked for by several parts of one page, which share the answer. */
export const coupangTop = perRequest((query: string) => cached(`search:${query}`, () => search(query)));
/** Same results as coupangTop, for category pages: gives way to searches when calls run low. */
export const coupangItem = (query: string) => cached(`search:${query}`, () => search(query, CATEGORY_CALLS_PER_MINUTE));
/** Same results again, for photos alone: they stop first, so that purchase links never go without. */
export const coupangPhoto = (query: string) => cached(`search:${query}`, () => search(query, PHOTO_CALLS_PER_MINUTE));
export const coupangBest = (categoryId: number, maxCalls?: number) =>
  cached(`best:${categoryId}`, () => only(bestCoupang(categoryId, 100, maxCalls)));

const links = new Map<string, { until: number; url: string | null }>();

/** Links that open the Coupang app on a phone, by product id. Ids without one are left out. */
export async function coupangLinks(ids: string[]): Promise<Record<string, string>> {
  const now = Date.now();
  const unknown = ids.filter(id => !(links.get(id)?.until! > now));
  if (unknown.length) {
    const found = await deeplinksCoupang(unknown).catch((error): Record<string, string> => {
      console.error('[coupang]', error instanceof Error ? error.message : error);
      return {};
    });
    // Ask again soon for the missing ones, but not on every visit.
    for (const id of unknown) links.set(id, { until: now + (found[id] ? TTL : TTL / 12), url: found[id] ?? null });
  }
  return Object.fromEntries(ids.flatMap(id => {
    const url = links.get(id)?.url;
    return url ? [[id, url]] : [];
  }));
}

/** Options of one product share an id; keep the highest-placed one. */
export function uniqueProducts(products: CoupangProduct[], limit: number) {
  const seen = new Set<string>();
  return products.filter(p => !seen.has(p.id) && seen.add(p.id)).slice(0, limit);
}
