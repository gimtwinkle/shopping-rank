import { createHmac } from 'node:crypto';

const searchPath = '/v2/providers/affiliate_open_api/apis/openapi/v1/products/search';

type Failure = 'missingCredentials' | 'invalidKeyword' | 'unauthorized' | 'rateLimited' | 'upstreamError' | 'invalidResponse';

export class CoupangSearchError extends Error {
  readonly code: Failure;

  constructor(code: Failure, message: string) {
    super(message);
    this.name = 'CoupangSearchError';
    this.code = code;
  }
}

type SearchOptions = { fetcher?: typeof fetch; now?: Date };

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function text(value: unknown) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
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

export async function searchCoupangProducts(keyword: string, { fetcher = fetch, now = new Date() }: SearchOptions = {}) {
  const query = keyword.trim();
  if (!query || query.length > 100) throw new CoupangSearchError('invalidKeyword', '검색어는 1~100자로 입력하세요.');

  const accessKey = process.env.COUPANG_ACCESS_KEY?.trim();
  const secretKey = process.env.COUPANG_SECRET_KEY?.trim();
  if (!accessKey || !secretKey) {
    throw new CoupangSearchError('missingCredentials', '쿠팡 파트너스 API 키 두 개가 필요합니다.');
  }

  const url = new URL(searchPath, 'https://api-gateway.coupang.com');
  url.searchParams.set('keyword', query);
  url.searchParams.set('limit', '10');
  const timestamp = now.toISOString().slice(2, 19).replace(/[-:]/g, '') + 'Z';
  const signature = createHmac('sha256', secretKey).update(`${timestamp}GET${url.pathname}${url.search.slice(1)}`).digest('hex');

  let response: Response;
  try {
    response = await fetcher(url, {
      headers: { Authorization: `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${timestamp}, signature=${signature}` },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new CoupangSearchError('upstreamError', '쿠팡 API에 연결할 수 없습니다.');
  }

  if (response.status === 401 || response.status === 403) {
    throw new CoupangSearchError('unauthorized', `쿠팡 API 인증 또는 접근 권한을 확인하세요 (HTTP ${response.status}).`);
  }
  if (response.status === 429) throw new CoupangSearchError('rateLimited', '쿠팡 API 호출 한도에 도달했습니다.');
  if (!response.ok) throw new CoupangSearchError('upstreamError', `쿠팡 API HTTP ${response.status}`);

  const payload: unknown = await response.json().catch(() => null);
  if (!isRecord(payload) || payload.rCode !== '0' || !isRecord(payload.data) || !Array.isArray(payload.data.productData)) {
    throw new CoupangSearchError('invalidResponse', '쿠팡 API가 성공 응답 형식의 상품 목록을 반환하지 않았습니다.');
  }

  const rows = payload.data.productData.filter(isRecord);
  const products = rows.flatMap((row) => {
    const id = typeof row.productId === 'number' && Number.isSafeInteger(row.productId) && row.productId > 0
      ? String(row.productId) : text(row.productId);
    const name = text(row.productName);
    if (!id || !name) return [];
    return [{
      id,
      name,
      price: typeof row.productPrice === 'number' && Number.isSafeInteger(row.productPrice) && row.productPrice >= 0 ? row.productPrice : null,
      imageUrl: httpsUrl(row.productImage),
      purchaseUrl: httpsUrl(row.productUrl),
    }];
  });

  if (payload.data.productData.length > 0 && products.length === 0) {
    throw new CoupangSearchError('invalidResponse', '쿠팡 상품 응답에서 상품 ID와 이름을 확인할 수 없습니다.');
  }

  return {
    source: 'coupang' as const,
    status: response.status,
    rawProductCount: payload.data.productData.length,
    fields: [...new Set(rows.flatMap(Object.keys))].sort(),
    products: products.slice(0, 10),
  };
}
