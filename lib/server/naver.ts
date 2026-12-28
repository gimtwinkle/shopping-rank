import 'server-only';
import type { CoupangProduct } from './coupang';

// Naver retired its shopping product search API, so popularity comes from
// Shopping Insight: relative click volume for up to five keywords per request.
const ENDPOINT = 'https://naverapihub.apigw.ntruss.com/shopping/v1/category/keywords';
const MAX_KEYWORDS = 5;
// A second request reuses one keyword as the common scale, so it adds four more.
const MAX_CANDIDATES = MAX_KEYWORDS * 2 - 1;

export type PopularKeyword = { keyword: string; score: number; product: CoupangProduct };
/** Click growth over the last five reported days against the same weekdays a week earlier. */
export type RisingKeyword = { keyword: string; growth: number; product: CoupangProduct; from: string; to: string };
export type NaverPopular =
  | { status: 'ok'; items: PopularKeyword[]; rising: RisingKeyword[]; from: string; to: string }
  | { status: 'empty' | 'unconfigured' | 'failed' };

// Coupang category name -> Naver top-level shopping category. First match wins.
const CATEGORIES: [RegExp, string][] = [
  [/뷰티|화장품/, '50000002'],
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

export const naverShoppingUrl = (query: string) =>
  `https://search.shopping.naver.com/search/all?query=${encodeURIComponent(query)}`;

function categoriesFor(query: string, products: CoupangProduct[]) {
  const ids = products.map(p => CATEGORIES.find(([pattern]) => pattern.test(p.category ?? ''))?.[1] ?? LIVING);
  if (/(화|신발|가방)$/.test(query)) ids.unshift(SHOES_AND_BAGS);
  return [...new Set([...ids, LIVING])].slice(0, 3);
}

/**
 * "brand + query" keyword -> its highest-placed Coupang product.
 * Product names usually start with the brand. Wrong guesses get no clicks and drop out.
 */
function candidates(query: string, products: CoupangProduct[]) {
  const found = new Map<string, CoupangProduct>();
  for (const product of products) {
    const brand = product.name.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim().split(/[\s,/]+/)[0];
    if (brand.length < 2 || brand.includes(query) || query.includes(brand)) continue;
    const keyword = `${brand} ${query}`;
    if (!found.has(keyword) && found.size < MAX_CANDIDATES) found.set(keyword, product);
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
  const id = process.env.NAVER_CLIENT_ID?.trim();
  const secret = process.env.NAVER_CLIENT_SECRET?.trim();
  if (!id || !secret) return { status: 'unconfigured' };
  const productByKeyword = candidates(query, products);
  const keywords = [...productByKeyword.keys()];
  if (!keywords.length) return { status: 'empty' };

  const headers = { 'Content-Type': 'application/json', 'X-NCP-APIGW-API-KEY-ID': id, 'X-NCP-APIGW-API-KEY': secret };

  // Scores are only comparable within one category, so use the first one with data.
  let failed = false;
  for (const category of categoriesFor(query, products)) {
    const first = await fetchClicks(category, keywords.slice(0, MAX_KEYWORDS), headers);
    if (!first) {
      // Naver sometimes errors for a single category; the next one may still work.
      failed = true;
      continue;
    }
    let totals = ranked(first);
    const rest = keywords.slice(MAX_KEYWORDS);
    if (rest.length) {
      // Each request has its own scale: convert through the shared top keyword.
      const anchor = totals[0];
      const second = await fetchClicks(category, anchor ? [anchor.keyword, ...rest] : rest, headers);
      const shared = anchor ? second?.find(item => item.keyword === anchor.keyword)?.clicks : undefined;
      if (second && !anchor) totals = ranked(second);
      else if (second && shared) {
        const scale = anchor.clicks / shared;
        totals = ranked([
          ...totals,
          ...second.filter(item => item.keyword !== anchor.keyword).map(item => ({ ...item, clicks: item.clicks * scale })),
        ]);
      }
    }
    // One surviving keyword is not a ranking.
    if (totals.length < 2) continue;
    const items = totals.slice(0, 5).map(({ keyword, clicks }) => ({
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
    return { status: 'ok', items, rising, from: day(9), to: day(3) };
  }
  return { status: failed ? 'failed' : 'empty' };
}
