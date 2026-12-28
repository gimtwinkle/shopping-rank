import 'server-only';
import type { Category } from '@/lib/categories';
import { beautyBrands } from '@/lib/beauty-brands';
import { fitsChoice, itemFor } from '@/lib/guides';
import type { Unlisted } from '@/lib/unlisted';
import { NAVER_ITEMS } from '@/lib/naver-items';
import { looksOutdated } from '@/lib/outdated';
import type { CoupangProduct } from './coupang';
import { coupangItem } from './popular';

// Naver retired its shopping product search API, so popularity comes from
// Shopping Insight: relative click volume for up to five keywords per request.
const ENDPOINT = 'https://naverapihub.apigw.ntruss.com/shopping/v1/category/keywords';
const MAX_KEYWORDS = 5;
// Brands taken from Coupang's results, which hold ten products.
const MAX_CANDIDATES = 9;
const BEAUTY = '50000002';
// A brand missing from Coupang's results, or found only as an old product, costs one more Coupang search.
const MAX_LOOKUPS = 8;

export type PopularKeyword = { rank: number; keyword: string; score: number; product: CoupangProduct };
/** Click growth over the last five reported days against the same weekdays a week earlier. */
export type RisingKeyword = { keyword: string; growth: number; product: CoupangProduct; from: string; to: string };
export type NaverPopular =
  | {
      status: 'ok';
      /** The five shown. */
      items: PopularKeyword[];
      /** Every ranked brand with a Coupang product, for matching against Coupang's list. */
      all: PopularKeyword[];
      rising: RisingKeyword[];
      /** Set when brands were ranked by the whole item because the chosen type has too few clicks. */
      basis?: { item: string; type: string };
      from: string;
      to: string;
    }
  | { status: 'empty' | 'unconfigured' | 'failed' };

// Coupang category name -> Naver top-level shopping category. First match wins.
const CATEGORIES: [RegExp, string][] = [
  [/뷰티|화장품/, BEAUTY],
  [/가전|디지털|컴퓨터/, '50000003'],
  [/스포츠|레저/, '50000007'],
  [/잡화|신발|가방/, '50000001'],
  [/패션|의류/, '50000000'],
  [/출산|유아|완구/, '50000005'],
  [/가구|인테리어/, '50000004'],
  [/식품/, '50000006'],
];
// Below these, a jump is noise rather than a surge.
const MIN_RISING_GROWTH = 30;
const MIN_RISING_SCORE = 5;
const LIVING = '50000008';
const SHOES_AND_BAGS = '50000001';

function categoriesFor(query: string, products: CoupangProduct[]) {
  const ids = products.map(p => CATEGORIES.find(([pattern]) => pattern.test(p.category ?? ''))?.[1] ?? LIVING);
  if (/(화|신발|가방)$/.test(query)) ids.unshift(SHOES_AND_BAGS);
  return [...new Set([...ids, LIVING])].slice(0, 3);
}

/**
 * "brand + query" keyword -> its highest-placed Coupang product, preferring one that isn't outdated.
 * Product names usually start with the brand. Wrong guesses get no clicks and drop out.
 */
function candidates(query: string, products: CoupangProduct[]) {
  const found = new Map<string, CoupangProduct>();
  for (const product of products) {
    const brand = product.name.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim().split(/[\s,/]+/)[0];
    // "20L" or "34인치" is a size, not a brand (2080 is one).
    if (brand.length < 2 || /^\d+(\.\d+)?(l|리터|인치|구|종|cm|mm|ml|g|w)/i.test(brand) || brand.includes(query) || query.includes(brand)) continue;
    const keyword = `${brand} ${query}`;
    const known = found.get(keyword);
    if (known ? looksOutdated(known.name) && !looksOutdated(product.name) : found.size < MAX_CANDIDATES) {
      found.set(keyword, product);
    }
  }
  return found;
}

type Clicks = { keyword: string; clicks: number; growth: number | null };

/** Reported day in Korea. Two days are allowed for reporting. */
const day = (ago: number) => new Date(Date.now() + 9 * 3_600_000 - ago * 86_400_000).toISOString().slice(0, 10);
const days = (oldest: number, newest: number) => Array.from({ length: oldest - newest + 1 }, (_, i) => day(oldest - i));

/** Seven-day clicks relative to the busiest keyword-day in this request. null when Naver errors. */
async function fetchClicks(category: string, keywords: string[], headers: HeadersInit): Promise<Clicks[] | null> {
  // Naver intermittently fails with an internal error that clears on a second try.
  const first = await requestClicks(category, keywords, headers);
  if (first) return first;
  await new Promise(resolve => setTimeout(resolve, 500));
  return requestClicks(category, keywords, headers);
}

async function requestClicks(category: string, keywords: string[], headers: HeadersInit): Promise<Clicks[] | null> {
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        startDate: day(14),
        endDate: day(3),
        timeUnit: 'date',
        category,
        keyword: keywords.map(name => ({ name, param: [name] })),
      }),
      next: { revalidate: 3600 },
      redirect: 'manual', // Workers don't support 'error'; a redirect still fails the ok check.
      signal: AbortSignal.timeout(6_000),
    });
    if (!response.ok) {
      console.error('[naver] HTTP', response.status, category, keywords, (await response.text()).slice(0, 200));
      return null;
    }
    const results: unknown = (await response.json())?.results;
    if (!Array.isArray(results)) return null;
    return keywords.map(keyword => {
      const data: unknown = results.find(group => group?.title === keyword)?.data;
      const byDay = new Map<string, number>();
      if (Array.isArray(data)) {
        for (const row of data) if (Number.isFinite(row?.ratio) && row.ratio > 0) byDay.set(row.period, row.ratio);
      }
      const sum = (dates: string[]) => dates.reduce((total, date) => total + (byDay.get(date) ?? 0), 0);
      const recent = days(7, 3);
      const before = days(14, 10);
      // Days without data would exaggerate growth, so require all ten.
      const complete = [...recent, ...before].every(date => byDay.has(date));
      return {
        keyword,
        clicks: sum(days(9, 3)),
        growth: complete ? Math.round((sum(recent) / sum(before) - 1) * 100) : null,
      };
    });
  } catch (error) {
    console.error('[naver]', error instanceof Error ? error.message : error);
    return null;
  }
}

const ranked = (items: Clicks[]) => items.filter(item => item.clicks > 0).sort((a, b) => b.clicks - a.clicks);

export async function naverPopular(query: string, products: CoupangProduct[]): Promise<NaverPopular> {
  const chosen = itemFor(query);
  if (!chosen) return rankClicks(query, products, categoriesFor(query, products));

  const { guide, type } = chosen;
  const budget = { left: MAX_LOOKUPS };
  const fits = (name: string) => fitsChoice(chosen, name);
  const own = { brands: guide.brands, fits, budget, search: type?.find ?? query };
  const exact = await rankClicks(query, products, [guide.naver], own);
  if (!type || (exact.status === 'ok' && exact.items.length >= 3)) return exact;

  // Few people click "brand + type + item", so rank brands by the item and show their product of this type.
  const byItem = await rankClicks(guide.item, products, [guide.naver], own);
  if (byItem.status !== 'ok' || (exact.status === 'ok' && exact.items.length >= byItem.items.length)) return exact;
  return { ...byItem, basis: { item: guide.item, type: type.name } };
}

export type NaverItems = { status: 'ok'; keywords: string[]; from: string; to: string } | { status: 'unconfigured' | 'failed' };

// Rankings change once a day, so share each day's result (and any request in flight).
const itemRankings = new Map<string, Promise<NaverItems>>();

/** The five most-clicked items of a category over seven days. */
export function naverItems(categoryId: Category['id']): Promise<NaverItems> {
  const today = day(0);
  for (const key of itemRankings.keys()) if (!key.startsWith(today)) itemRankings.delete(key);
  const key = `${today}:${categoryId}`;
  const hit = itemRankings.get(key);
  if (hit) return hit;
  const ranking = rankItems(categoryId);
  itemRankings.set(key, ranking);
  void ranking.then(result => {
    if (result.status !== 'ok') itemRankings.delete(key);
  });
  return ranking;
}

async function rankItems(categoryId: Category['id']): Promise<NaverItems> {
  const headers = naverHeaders();
  if (!headers) return { status: 'unconfigured' };
  const { naver: category, items } = NAVER_ITEMS[categoryId];
  const keywords = items.split(' ');
  const totals = await compareClicks(category, keywords, headers);
  if (!totals?.length) return { status: 'failed' };
  return { status: 'ok', keywords: totals.slice(0, 5).map(item => item.keyword), from: day(9), to: day(3) };
}

/** Clicks for any number of keywords on one scale, most first. null when any request failed. */
async function compareClicks(category: string, keywords: string[], headers: HeadersInit): Promise<Clicks[] | null> {
  const first = await fetchClicks(category, keywords.slice(0, MAX_KEYWORDS), headers);
  if (!first) return null;
  const anchor = ranked(first)[0];
  if (!anchor) return [];
  // Every further request repeats the anchor so its scale can be converted.
  const size = MAX_KEYWORDS - 1;
  const rest = keywords.slice(MAX_KEYWORDS);
  const chunks = Array.from({ length: Math.ceil(rest.length / size) }, (_, i) => rest.slice(i * size, (i + 1) * size));
  const responses = await Promise.all(chunks.map(chunk => fetchClicks(category, [anchor.keyword, ...chunk], headers)));
  const totals = [...first];
  for (const response of responses) {
    const shared = response?.find(item => item.keyword === anchor.keyword)?.clicks;
    // A missing group could hide the real first place, so don't show a partial ranking.
    if (!response || !shared) return null;
    for (const item of response) {
      if (item.keyword !== anchor.keyword) totals.push({ ...item, clicks: item.clicks * (anchor.clicks / shared) });
    }
  }
  return ranked(totals);
}

/** The five most-clicked brands of goods Coupang gives no products for. Empty when Naver has no data. */
export async function naverBrands({ word, naver, brands }: Unlisted) {
  const headers = naverHeaders();
  const names = brands.split(' ');
  const totals = headers && (await compareClicks(naver, [word, ...names.map(name => `${name} ${word}`)], headers));
  const top = (totals || []).filter(item => item.keyword !== word).slice(0, 5);
  return top.map(({ keyword, clicks }) => ({
    brand: keyword.slice(0, -word.length - 1),
    score: Math.max(1, Math.round((clicks / top[0].clicks) * 100)),
  }));
}

/** The brand's own product for this search, or undefined when Coupang has none. */
async function findBrandProduct(keyword: string, brand: string, query: string, fits?: (name: string) => boolean) {
  const { products } = await coupangItem(keyword);
  const flat = (text: string) => text.replace(/\s/g, '').toLowerCase();
  const own = products.filter(product => flat(product.name).includes(flat(brand)));
  if (fits) {
    const fitting = own.filter(product => fits(product.name));
    return fitting.find(product => !looksOutdated(product.name)) ?? fitting[0];
  }
  // A near name is fine (핸드크림 -> 핸드밤), another kind of product is not (샴푸 -> 트리트먼트).
  const word = flat(query);
  const pairs = Array.from({ length: Math.max(0, word.length - 1) }, (_, i) => word.slice(i, i + 2));
  const matching = [
    ...own.filter(product => flat(product.name).includes(word)),
    ...own.filter(product => pairs.some(pair => flat(product.name).replace(flat(brand), '').includes(pair))),
    // Electronics often leave the word out, as in 갤럭시북 for 노트북.
    ...own.filter(product => product.category === '가전디지털'),
  ];
  return matching.find(product => !looksOutdated(product.name)) ?? matching[0];
}

function naverHeaders() {
  const id = process.env.NAVER_CLIENT_ID?.trim();
  const secret = process.env.NAVER_CLIENT_SECRET?.trim();
  return id && secret
    ? { 'Content-Type': 'application/json', 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': secret }
    : null;
}

type RankOptions = {
  /** Brands to compare besides those in Coupang's results. */
  brands?: string;
  /** Whether a product, by name, is what was searched for. */
  fits?: (name: string) => boolean;
  /** Finds products with "brand + search" instead of "brand + query". */
  search?: string;
  /** Coupang searches left, shared between attempts. */
  budget?: { left: number };
};

async function rankClicks(
  query: string,
  products: CoupangProduct[],
  categories: string[],
  { brands: extra, fits, search = query, budget = { left: MAX_LOOKUPS } }: RankOptions = {},
): Promise<NaverPopular> {
  const headers = naverHeaders();
  if (!headers) return { status: 'unconfigured' };
  const fromCoupang = candidates(query, fits ? products.filter(product => fits(product.name)) : products);
  const listed = extra ? extra.split(' ') : null;

  // Scores are only comparable within one category, so use the first one with data.
  let failed = false;
  for (const category of categories) {
    const productByKeyword = new Map(fromCoupang);
    const brandByKeyword = new Map((listed ?? (category === BEAUTY ? beautyBrands(query) : [])).map(brand => [`${brand} ${query}`, brand]));
    const keywords = [...new Set([...fromCoupang.keys(), ...brandByKeyword.keys()])];
    if (!keywords.length) continue;
    // The bare query is the busiest word, which makes it a precise shared scale.
    const compared = await compareClicks(category, [query, ...keywords], headers);
    if (!compared) {
      // Naver sometimes errors for a single category; the next one may still work.
      failed = true;
      continue;
    }
    let brands = compared.filter(item => item.keyword !== query);
    // Someone searching for used goods wants them; otherwise look for a newer product.
    const wantsUsed = looksOutdated(query);
    const settled = new Set(
      [...productByKeyword].filter(([, product]) => wantsUsed || !looksOutdated(product.name)).map(([keyword]) => keyword),
    );
    // Resolve the leading five; each one Coupang lacks lets the next brand move up.
    while (budget.left > 0) {
      const unknown = brands.slice(0, 5).filter(item => !settled.has(item.keyword)).slice(0, budget.left);
      if (!unknown.length) break;
      budget.left -= unknown.length;
      const missing = new Set<string>();
      await Promise.all(
        unknown.map(async ({ keyword }) => {
          const brand = brandByKeyword.get(keyword) ?? keyword.slice(0, -query.length - 1);
          const known = productByKeyword.get(keyword);
          const product = await findBrandProduct(`${brand} ${search}`, brand, search, fits);
          settled.add(keyword);
          if (product && (!known || !looksOutdated(product.name))) productByKeyword.set(keyword, product);
          else if (!known) missing.add(keyword);
        }),
      );
      brands = brands.filter(item => !missing.has(item.keyword));
    }
    // Keep each brand's place even when brands we never looked up sit in between.
    const totals = brands
      .map((item, i) => ({ ...item, rank: i + 1 }))
      .filter(item => productByKeyword.has(item.keyword));
    // One surviving keyword is not a ranking.
    if (totals.length < 2) continue;
    const all = totals.map(({ rank, keyword, clicks }) => ({
      rank,
      keyword,
      score: Math.max(1, Math.round((clicks / totals[0].clicks) * 100)),
      product: productByKeyword.get(keyword)!,
    }));
    const rising = totals
      .filter(item => (item.clicks / totals[0].clicks) * 100 >= MIN_RISING_SCORE)
      .flatMap(({ keyword, growth }) =>
        growth !== null && growth >= MIN_RISING_GROWTH
          ? [{ keyword, growth, product: productByKeyword.get(keyword)!, from: day(7), to: day(3) }]
          : [],
      )
      .sort((a, b) => b.growth - a.growth);
    return {
      status: 'ok', items: all.slice(0, 5), all, rising,
      from: day(9), to: day(3),
    };
  }
  return { status: failed ? 'failed' : 'empty' };
}
