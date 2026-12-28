import 'server-only';
import { createHmac } from 'node:crypto';

type Listing = {
  siteGoodsNo?: { gmkt?: string };
  siteSellerId?: { gmkt?: string };
  sellStatus?: { gmkt?: string };
  goodsName?: string;
  isDisplayExclude?: boolean;
  price?: { gmkt?: number };
  shipping?: { fee?: number };
  stock?: { gmkt?: number };
  imgUrl?: string;
};

function encode(value: object) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function amount(value?: number) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
}

// ESM allows up to 20 list calls per minute. Limit this server process.
let calls: number[] = [];
export async function gmarketListings(query: string) {
  const master = process.env.ESM_MASTER_ID?.trim();
  const seller = process.env.ESM_GMARKET_SELLER_ID?.trim();
  const issuer = process.env.ESM_ISSUER?.trim();
  const secret = process.env.ESM_SECRET_KEY?.trim();
  if (!master || !seller || !issuer || !secret) return { status: 'unconfigured' as const };
  if (!query.trim()) return { status: 'empty' as const };

  const now = Date.now();
  calls = calls.filter(time => time > now - 60000);
  if (calls.length >= 20) return { status: 'limited' as const };
  calls.push(now);
  const header = encode({ alg: 'HS256', typ: 'JWT', kid: master });
  const payload = encode({ iss: issuer, sub: 'sell', aud: 'sa.esmplus.com', ssi: 'G:' + seller, iat: Math.floor(now / 1000) });
  const unsigned = header + '.' + payload;
  const signature = createHmac('sha256', secret).update(unsigned).digest('base64url');
  try {
    const response = await fetch('https://sa2.esmplus.com/item/v1/goods/search', {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(7000),
      headers: { Authorization: 'Bearer ' + unsigned + '.' + signature, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: { siteId: [2], siteSellerId: [seller], sellStatus: ['11'], keyword: query.trim().slice(0, 100) },
        pageIndex: 1, pageSize: 10, sortField: 3, sortOrder: 0,
      }),
    });
    if (response.status === 429) return { status: 'limited' as const };
    if (!response.ok) return { status: 'failed' as const };
    const body = await response.json();
    if (!Array.isArray(body?.items)) return { status: 'failed' as const };
    const items = (body.items as Listing[]).flatMap(item => {
      const id = String(item?.siteGoodsNo?.gmkt ?? '');
      if (!/^\d+$/.test(id) || item.siteSellerId?.gmkt !== seller || String(item.sellStatus?.gmkt) !== '11'
        || item.isDisplayExclude || typeof item.goodsName !== 'string' || !item.goodsName.trim()) return [];
      const image = typeof item.imgUrl === 'string' && /^https:\/\/([\w-]+\.)*(gmarket\.co\.kr|esmplus\.com)\//i.test(item.imgUrl)
        ? item.imgUrl : null;
      return [{ id, name: item.goodsName.trim(), price: amount(item.price?.gmkt), fee: amount(item.shipping?.fee),
        soldOut: item.stock?.gmkt === 0, image }];
    });
    return { status: 'ok' as const, items };
  } catch {
    return { status: 'failed' as const };
  }
}
