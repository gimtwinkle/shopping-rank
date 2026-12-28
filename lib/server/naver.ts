import 'server-only';
import type { Category } from '@/lib/categories';
import { beautyBrands } from '@/lib/beauty-brands';
import { fitsChoice, itemFor } from '@/lib/guides';
import type { Unlisted } from '@/lib/unlisted';
import { isDescription, isKnownBrand, itemBrands } from '@/lib/item-brands';
import { itemWords, NAVER_ITEMS } from '@/lib/naver-items';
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
const MAX_NAME_LOOKUPS = 5;
// Lower places have too few clicks to call popular or to recommend from.
const MAX_RANK = 10;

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
      /** Set when brands were ranked by clicks on their name alone. */
      byName?: boolean;
      /** Naver's own name for the shopping category the clicks were counted in. */
      category: string;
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
    if (brand.length < 2 || /^\d+(\.\d+)?(l|리터|인치|구|종|cm|mm|ml|g|w)/i.test(brand) || isDescription(brand) || brand.includes(query) || query.includes(brand)) continue;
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

const wait = (ms: number) => new Promise<undefined>(resolve => setTimeout(resolve, ms));
// Most answers take under half a second. One that doesn't is usually quicker to ask for again.
const SLOW = 1_200;

// Cloudflare keeps no fetch cache for us, so remember answers in this process. Clicks change once a day.
const CLICKS_TTL = 60 * 60_000;
const MAX_REMEMBERED = 2_000;
const remembered = new Map<string, { at: number; clicks: Clicks[] }>();

/** Seven-day clicks relative to the busiest keyword-day in this request. null when Naver errors. */
async function fetchClicks(category: string, keywords: string[], headers: HeadersInit): Promise<Clicks[] | null> {
  const key = [category, ...keywords].join('|');
  const hit = remembered.get(key);
  if (hit && Date.now() - hit.at < CLICKS_TTL) return hit.clicks;
  const clicks = await askClicks(category, keywords, headers);
  if (clicks) {
    remembered.delete(key);
    if (remembered.size >= MAX_REMEMBERED) remembered.delete(remembered.keys().next().value!);
    remembered.set(key, { at: Date.now(), clicks });
  }
  return clicks;
}

// A Worker opens six connections at a time and queues the rest. Waiting in that queue would count
// as a slow answer, so start only this many and leave one for asking again.
const AT_ONCE = 5;

async function inTurn<T, R>(items: T[], run: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await run(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(AT_ONCE, items.length) }, worker));
  return results;
}

async function askClicks(category: string, keywords: string[], headers: HeadersInit): Promise<Clicks[] | null> {
  const first = requestClicks(category, keywords, headers);
  const quick = await Promise.race([first, wait(SLOW)]);
  if (quick) return quick;
  // Naver intermittently fails with an internal error that clears on a second try.
  if (quick === null) await wait(500);
  const second = requestClicks(category, keywords, headers);
  const answered = [first, second].map(request => request.then(clicks => clicks ?? Promise.reject(new Error('no answer'))));
  return Promise.any(answered).catch(() => null);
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
      signal: AbortSignal.timeout(3_500),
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

const MAX_WAIT = 8_000;
const ENOUGH_BRANDS = 10;

const listedBrands = (category: string, query: string, products: CoupangProduct[]) =>
  category === BEAUTY ? beautyBrands(query) : itemBrands(query, products.map(product => product.category));

const CATEGORY_NAMES: Record<string, string> = {
  50000000: '패션의류', 50000001: '패션잡화', 50000002: '화장품/미용', 50000003: '디지털/가전', 50000004: '가구/인테리어',
  50000005: '출산/육아', 50000006: '식품', 50000007: '스포츠/레저', 50000008: '생활/건강', 50000009: '여가/생활편의',
};
const ALL_CATEGORIES = Array.from({ length: 10 }, (_, i) => String(50000000 + i));

/** The categories in which Naver has clicks for this word. */
async function categoriesWith(word: string, categories: string[]) {
  const headers = naverHeaders();
  if (!headers) return [];
  const clicks = await inTurn(categories, category => fetchClicks(category, [word], headers));
  return categories.filter((_, i) => (clicks[i]?.[0]?.clicks ?? 0) > 0);
}

/** Naver is now and then very slow with words it hasn't seen. Give up rather than keep people waiting. */
export function naverPopular(query: string, products: CoupangProduct[]): Promise<NaverPopular> {
  const late = new Promise<NaverPopular>(resolve => setTimeout(resolve, MAX_WAIT, { status: 'failed' }));
  return Promise.race([findPopular(query, products), late]);
}

async function findPopular(query: string, products: CoupangProduct[]): Promise<NaverPopular> {
  const chosen = itemFor(query);
  if (!chosen) {
    if (!naverHeaders()) return { status: 'unconfigured' };
    if (!products.length) return { status: 'empty' };
    // Naver files some goods elsewhere than Coupang, such as 코바늘 under furniture. One word is quick to
    // look up everywhere, while comparing brands in a wrong category is slow.
    const likely = categoriesFor(query, products);
    let found = await categoriesWith(query, likely);
    if (!found.length) found = await categoriesWith(query, ALL_CATEGORIES.filter(category => !likely.includes(category)));
    const byItem = await rankClicks(query, products, found);
    if (byItem.status === 'ok' && byItem.items.length > 1) return byItem;
    // Nobody searches these with a brand, so compare the brands' names within the category.
    const byName = await rankClicks(query, products, found.length ? found : likely.slice(0, 1), { nameOnly: true, budget: { left: MAX_NAME_LOOKUPS } });
    return byName.status === 'ok' && (byItem.status !== 'ok' || byName.items.length > 1) ? { ...byName, byName: true } : byItem;
  }

  const { guide, type } = chosen;
  const budget = { left: MAX_LOOKUPS };
  const fits = (name: string) => fitsChoice(chosen, name);
  // A guide's category is a hand-written guess, so look elsewhere when Naver has no clicks there.
  let found = await categoriesWith(guide.item, [guide.naver]);
  if (!found.length) found = await categoriesWith(guide.item, ALL_CATEGORIES.filter(category => category !== guide.naver));
  // A short brand list is only a start; the whole category's brands fill it up.
  let brands = guide.brands.split(' ').filter(Boolean);
  if (brands.length < ENOUGH_BRANDS) brands = [...new Set([...brands, ...listedBrands(found[0] ?? guide.naver, guide.item, products)])];
  const own = { brands: brands.join(' '), fits, budget, search: type?.find ?? query };
  const exact = await rankClicks(query, products, found, own);
  if (!type || (exact.status === 'ok' && exact.items.length >= 3)) return exact;

  // Few people click "brand + type + item", so rank brands by the item and show their product of this type.
  const byItem = await rankClicks(guide.item, products, found, own);
  if (byItem.status !== 'ok' || (exact.status === 'ok' && exact.items.length >= byItem.items.length)) return exact;
  return { ...byItem, basis: { item: guide.item, type: type.name } };
}

export type NaverItems = { status: 'ok'; keywords: string[]; from: string; to: string } | { status: 'unconfigured' | 'failed' };

// Rankings change once a day, so share each day's result (and any request in flight).
const itemRankings = new Map<string, Promise<NaverItems>>();

/** A category's items, most clicked over seven days first. */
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
  const { naver: category } = NAVER_ITEMS[categoryId];
  const keywords = itemWords(categoryId);
  const totals = await compareClicks(category, keywords, headers);
  if (!totals?.length) return { status: 'failed' };
  return { status: 'ok', keywords: totals.map(item => item.keyword), from: day(9), to: day(3) };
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
  const responses = await inTurn(chunks, chunk => fetchClicks(category, [anchor.keyword, ...chunk], headers));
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
  // One letter turns up inside other words, so it must stand alone.
  const isBrand = (name: string) =>
    brand.length > 1 ? flat(name).includes(flat(brand)) : name.split(/[\s,/()[\]]+/).some(word => word === brand || word === `${brand}러닝`);
  const own = products.filter(product => isBrand(product.name));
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
  /** Counts clicks on the brand's name alone rather than "brand + query". */
  nameOnly?: boolean;
  /** Coupang searches left, shared between attempts. */
  budget?: { left: number };
};

async function rankClicks(
  query: string,
  products: CoupangProduct[],
  categories: string[],
  { brands: extra, fits, search = query, nameOnly = false, budget = { left: MAX_LOOKUPS } }: RankOptions = {},
): Promise<NaverPopular> {
  const headers = naverHeaders();
  if (!headers) return { status: 'unconfigured' };
  const fromCoupang = candidates(query, fits ? products.filter(product => fits(product.name)) : products);
  // On its own, the first word of a product's name may be any word people click on.
  if (nameOnly) {
    for (const keyword of fromCoupang.keys()) if (!isKnownBrand(keyword.slice(0, -query.length - 1))) fromCoupang.delete(keyword);
  }
  // Rankings are kept by "brand + query"; this is the word whose clicks are counted.
  const counted = (keyword: string) => (nameOnly ? keyword.slice(0, -query.length - 1) : keyword);
  const listed = extra ? extra.split(' ') : null;

  // Scores are only comparable within one category, so use the first one with data.
  let failed = false;
  for (const category of categories) {
    const productByKeyword = new Map(fromCoupang);
    const brandByKeyword = new Map((listed ?? listedBrands(category, query, products)).map(brand => [`${brand} ${query}`, brand]));
    if (nameOnly) {
      for (const [keyword, brand] of brandByKeyword) if (!isKnownBrand(brand)) brandByKeyword.delete(keyword);
    }
    const keywords = [...new Set([...fromCoupang.keys(), ...brandByKeyword.keys()])];
    if (!keywords.length) continue;
    // The bare query is the busiest word, which makes it a precise shared scale.
    const compared = await compareClicks(category, [query, ...keywords.map(counted)], headers);
    if (!compared) {
      // Naver sometimes errors for a single category; the next one may still work.
      failed = true;
      continue;
    }
    const clicksOf = new Map(compared.map(item => [item.keyword, item]));
    let brands = keywords
      .flatMap(keyword => {
        const item = clicksOf.get(counted(keyword));
        return item ? [{ ...item, keyword }] : [];
      })
      .sort((a, b) => b.clicks - a.clicks);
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
    // Two names can lead to one product, such as a maker and its product line.
    const shown = new Set<string>();
    const totals = brands
      .filter(item => {
        const id = productByKeyword.get(item.keyword)?.id;
        return !id || (!shown.has(id) && shown.add(id));
      })
      .map((item, i) => ({ ...item, rank: i + 1 }))
      .filter(item => item.rank <= MAX_RANK && productByKeyword.has(item.keyword));
    if (!totals.length) continue;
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
      status: 'ok', items: all.slice(0, 5), all, rising, category: CATEGORY_NAMES[category] ?? '',
      from: day(9), to: day(3),
    };
  }
  return { status: failed ? 'failed' : 'empty' };
}
