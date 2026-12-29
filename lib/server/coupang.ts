import 'server-only';
import { createHmac } from 'node:crypto';

// Coupang Partners API. Returned URLs are affiliate links.
const API_PATH = '/v2/providers/affiliate_open_api/apis/openapi/v1';

export type CoupangProduct = {
  id: string;
  name: string;
  price: number | null;
  imageUrl: string | null;
  url: string | null;
  rocket: boolean;
  /** Position in the search results or category best list (1 = top). Not a sales rank. */
  rank: number | null;
  category: string | null;
};

export class CoupangError extends Error {}

export function coupangEnabled() {
  return !!(process.env.COUPANG_ACCESS_KEY?.trim() && process.env.COUPANG_SECRET_KEY?.trim());
}

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

function coupangUrl(value: unknown) {
  const href = httpsUrl(value);
  return href && /(^|\.)coupang\.com$/.test(new URL(href).hostname) ? href : null;
}

function purchaseUrl(value: unknown, id: string, name: string) {
  const href = coupangUrl(value);
  if (href) return href;
  return /^\d+$/.test(id)
    ? 'https://www.coupang.com/vp/products/' + id
    : 'https://www.coupang.com/np/search?q=' + encodeURIComponent(name);
}

function httpsUrl(value: unknown) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

// Photos come at 1000x1000 otherwise, hundreds of KB each. The largest is shown about 125px wide.
const IMAGE_SIZE = '320x320';

// Coupang allows 50 searches a minute. Per process, so a safety net rather than a guarantee.
const MAX_CALLS_PER_MINUTE = 45;
/** Category pages make five calls each, so they stop here and leave the rest for people searching. */
export const CATEGORY_CALLS_PER_MINUTE = 30;
let calls: number[] = [];

/** Asks for products, or posts `body` when given one. */
async function request(path: string, params: Record<string, string>, maxCalls = MAX_CALLS_PER_MINUTE, body?: object): Promise<unknown> {
  const accessKey = process.env.COUPANG_ACCESS_KEY?.trim();
  const secretKey = process.env.COUPANG_SECRET_KEY?.trim();
  if (!accessKey || !secretKey) throw new CoupangError('쿠팡 파트너스 API 키가 없어요.');

  const now = Date.now();
  calls = calls.filter(time => time > now - 60_000);
  if (calls.length >= maxCalls) throw new CoupangError('지금 찾는 사람이 많아요. 잠시 후 다시 해 주세요.');
  calls.push(now);

  const method = body ? 'POST' : 'GET';
  const url = new URL(API_PATH + path, 'https://api-gateway.coupang.com');
  for (const [name, value] of Object.entries(params)) url.searchParams.set(name, value);
  const timestamp = new Date().toISOString().slice(2, 19).replace(/[-:]/g, '') + 'Z';
  const signature = createHmac('sha256', secretKey)
    .update(`${timestamp}${method}${url.pathname}${url.search.slice(1)}`)
    .digest('hex');

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Authorization: `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${timestamp}, signature=${signature}`,
        ...(body && { 'Content-Type': 'application/json' }),
      },
      body: body && JSON.stringify(body),
      cache: 'no-store',
      redirect: 'manual', // Workers don't support 'error'; a redirect still fails the ok check.
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new CoupangError('쿠팡 API에 연결할 수 없어요.');
  }
  if (response.status === 401 || response.status === 403) throw new CoupangError(`쿠팡 API 인증 실패 (HTTP ${response.status})`);
  if (response.status === 429) throw new CoupangError('쿠팡 API 호출 한도에 도달했어요.');
  if (!response.ok) throw new CoupangError(`쿠팡 API 오류 (HTTP ${response.status})`);

  const payload: unknown = await response.json().catch(() => null);
  if (!isRecord(payload) || payload.rCode !== '0') throw new CoupangError('쿠팡 API 응답 형식이 올바르지 않아요.');
  return payload.data;
}

function parseProducts(rows: unknown): CoupangProduct[] {
  if (!Array.isArray(rows)) throw new CoupangError('쿠팡 API 응답 형식이 올바르지 않아요.');
  return rows.filter(isRecord).flatMap(row => {
    const id =
      typeof row.productId === 'number' && Number.isSafeInteger(row.productId) && row.productId > 0
        ? String(row.productId)
        : text(row.productId);
    const name = text(row.productName);
    if (!id || !name) return [];
    const price = row.productPrice;
    return [{
      id,
      name,
      price: typeof price === 'number' && Number.isSafeInteger(price) && price >= 0 ? price : null,
      imageUrl: httpsUrl(row.productImage),
      url: purchaseUrl(row.productUrl, id, name),
      rocket: row.isRocket === true,
      rank: typeof row.rank === 'number' && Number.isSafeInteger(row.rank) && row.rank > 0 ? row.rank : null,
      category: text(row.categoryName),
    }];
  });
}

/** `moreUrl` is an affiliate link to Coupang's own results page. */
export async function searchCoupang(keyword: string, limit = 5, maxCalls?: number) {
  const query = keyword.trim().slice(0, 100);
  if (!query) throw new CoupangError('검색어가 비어 있어요.');
  const data = await request('/products/search', { imageSize: IMAGE_SIZE, keyword: query, limit: String(limit) }, maxCalls);
  const { productData, landingUrl } = isRecord(data) ? data : {};
  return { products: parseProducts(productData), moreUrl: coupangUrl(landingUrl) };
}

/**
 * Affiliate short links by product id. On a phone they open the Coupang app. Ids Coupang gives no link for are left out.
 * An id may carry the option to open, as in "123?itemId=4&vendorItemId=5".
 */
export async function deeplinksCoupang(ids: string[], maxCalls?: number): Promise<Record<string, string>> {
  const coupangUrls = ids.map(id => `https://www.coupang.com/vp/products/${id}`);
  const data = await request('/deeplink', {}, maxCalls, { coupangUrls });
  if (!Array.isArray(data)) throw new CoupangError('쿠팡 API 응답 형식이 올바르지 않아요.');
  return Object.fromEntries(
    data.filter(isRecord).flatMap(row => {
      const [, full, id] = text(row.originalUrl)?.match(/\/products\/((\d+).*)$/) ?? [];
      const link = coupangUrl(row.shortenUrl) ?? coupangUrl(row.landingUrl);
      return id && link ? [[id, link], [full, link]] : [];
    }),
  );
}

/** Today's deals, replaced every morning at 7:30 in Korea. */
export async function goldboxCoupang(): Promise<CoupangProduct[]> {
  return parseProducts(await request('/products/goldbox', { imageSize: IMAGE_SIZE }));
}

/** Best products of a whole category. The API cannot narrow this by keyword. */
export async function bestCoupang(categoryId: number, limit = 100, maxCalls?: number): Promise<CoupangProduct[]> {
  return parseProducts(await request(`/products/bestcategories/${categoryId}`, { imageSize: IMAGE_SIZE, limit: String(limit) }, maxCalls));
}
