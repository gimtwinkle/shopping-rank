import { createHmac } from 'node:crypto';

async function main() {
  const keyword = process.argv[2]?.trim();
  const { COUPANG_ACCESS_KEY: accessKey, COUPANG_SECRET_KEY: secretKey } = process.env;

  if (!keyword) throw new Error('검색 키워드를 입력하세요.');
  if (!accessKey || !secretKey) throw new Error('쿠팡 파트너스 API 키 두 개가 필요합니다.');

  const path = '/v2/providers/affiliate_open_api/apis/openapi/v1/products/search';
  const url = new URL(path, 'https://api-gateway.coupang.com');
  url.searchParams.set('keyword', keyword);
  url.searchParams.set('limit', '10');

  const timestamp = new Date().toISOString().slice(2, 19).replace(/[-:]/g, '') + 'Z';
  const signature = createHmac('sha256', secretKey)
    .update(`${timestamp}GET${path}${url.search.slice(1)}`)
    .digest('hex');
  const response = await fetch(url, {
    headers: {
      Authorization: `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${timestamp}, signature=${signature}`,
    },
    redirect: 'error',
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) throw new Error(`쿠팡 API HTTP ${response.status}`);

  const payload = await response.json();
  if (payload?.rCode !== '0' || !Array.isArray(payload?.data?.productData)) {
    throw new Error('쿠팡 API가 성공 응답 형식의 상품 목록을 반환하지 않았습니다.');
  }

  const products = payload.data.productData;
  const fields = [...new Set(products.flatMap((product) => Object.keys(product)))].sort();
  console.log(JSON.stringify({ httpStatus: response.status, productCount: products.length, fields }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
