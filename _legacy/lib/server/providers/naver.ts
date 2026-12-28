import 'server-only';

async function keywordTotals(keywords: string[]) {
  const id = process.env.NAVER_CLIENT_ID?.trim();
  const secret = process.env.NAVER_CLIENT_SECRET?.trim();
  if (!id || !secret) return null;

  // Use complete days in Korea and allow two days for reporting.
  const today = Date.now() + 9 * 3600000;
  const day = (ago: number) => new Date(today - ago * 86400000).toISOString().slice(0, 10);
  const dates = Array.from({ length: 14 }, (_, i) => day(16 - i));
  try {
    const response = await fetch('https://naverapihub.apigw.ntruss.com/shopping/v1/category/keywords', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-NCP-APIGW-API-KEY-ID': id,
        'X-NCP-APIGW-API-KEY': secret,
      },
      body: JSON.stringify({
        startDate: dates[0], endDate: dates[13], timeUnit: 'date',
        category: '50000002', keyword: keywords.map(name => ({ name, param: [name] })),
      }),
      next: { revalidate: 3600 }, redirect: 'error', signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return null;
    const results = (await response.json())?.results;
    if (!Array.isArray(results)) return null;
    const totals = [];
    for (const keyword of keywords) {
      const rows = results.find(group => group?.title === keyword)?.data;
      if (!Array.isArray(rows)) return null;
      const values = dates.map(date => rows.find(row => row?.period === date)?.ratio);
      if (!values.every(value => Number.isFinite(value) && value >= 0 && value <= 100)) return null;
      const previous = values.slice(0, 7).reduce((a, b) => a + b, 0);
      const recent = values.slice(7).reduce((a, b) => a + b, 0);
      totals.push({ keyword, previous, recent });
    }
    return { totals, from: dates[7], to: dates[13] };
  } catch {
    return null;
  }
}

export async function shoppingTrend(query: string) {
  const data = await keywordTotals([query]);
  if (!data) return null;
  const { previous, recent } = data.totals[0];
  if (!previous) return null;
  return { change: Math.round((recent / previous - 1) * 1000) / 10, from: data.from, to: data.to };
}

export async function balmRanking() {
  // Naver normalizes per request. Keep all five candidates in one comparison.
  const data = await keywordTotals(['바이오더마 립밤', '니베아 립밤', '버츠비 립밤', '디올 립밤', '바세린 립밤']);
  if (!data) return null;
  const sorted = data.totals.sort((a, b) => b.recent - a.recent);
  const max = sorted[0].recent;
  if (!max) return null;
  const rows = sorted.map(item => {
    const rank = 1 + sorted.filter(other => other.recent > item.recent).length;
    const last = 1 + sorted.filter(other => other.previous > item.previous).length;
    return { keyword: item.keyword, rank, score: Math.round(item.recent / max * 1000) / 10, movement: last - rank };
  });
  return { rows, from: data.from, to: data.to };
}
