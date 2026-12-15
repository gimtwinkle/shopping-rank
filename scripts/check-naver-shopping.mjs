function summarize(value) {
  const rows = Array.isArray(value) ? value.filter((item) => item && typeof item === 'object' && !Array.isArray(item)) : [];
  return {
    resultCount: rows.length,
    fields: [...new Set(rows.flatMap(Object.keys))].sort(),
    withPrice: rows.filter((row) => typeof row.price === 'number' && Number.isFinite(row.price)).length,
    withShipping: rows.filter((row) => row.free_shipping === true || typeof row.shipping === 'number').length,
    withSoldCount: rows.filter((row) => Number.isSafeInteger(row.sold) && row.sold >= 0).length,
    sponsoredCount: rows.filter((row) => row.sponsored === true).length,
  };
}

async function main() {
  const query = process.argv[2]?.trim();
  if (!query || query.length > 100) throw new Error('검색어는 1~100자로 입력하세요.');

  const key = process.env.SERPAPI_API_KEY?.trim();
  if (!key) throw new Error('.env.local에 SERPAPI_API_KEY를 설정하세요.');

  const url = new URL('https://serpapi.com/search.json');
  url.search = new URLSearchParams({ engine: 'naver', where: 'nexearch', query, api_key: key }).toString();

  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15_000) })
    .catch(() => { throw new Error('SerpApi에 연결하지 못했습니다.'); });
  if (!response.ok) throw new Error(`SerpApi HTTP ${response.status}`);

  const data = await response.json().catch(() => null);
  if (data?.search_metadata?.status !== 'Success' || data.error) {
    throw new Error('SerpApi가 성공 검색 응답을 반환하지 않았습니다.');
  }

  console.log(JSON.stringify({
    status: 'Success',
    shoppingResults: summarize(data.shopping_results),
    plusStoreResults: summarize(data.plus_store_results),
  }, null, 2));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
