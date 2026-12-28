import Link from 'next/link';
import { MarketResults } from '../components/market-results';
import { RememberSearch } from '../components/session';

export default async function RankingsPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; store?: string | string[] }>;
}) {
  const { q, store } = await searchParams;
  const query = (typeof q === 'string' && q.trim().slice(0, 100)) || '립밤';
  const selected = store === 'gmarket' ? 'gmarket' : 'naver';
  return <div className="ranking-screen market-rankings">
    {typeof q === 'string' && q.trim() && <RememberSearch query={query} />}
    <header className="ranking-heading">
      <h1>쇼핑 랭킹</h1>
      <p>네이버는 립밤 키워드 클릭순, G마켓은 연결한 판매자의 상품 가격순으로 보여드려요.</p>
    </header>
    <form action="/rankings" className="ranking-search">
      <input type="hidden" name="store" value={selected} />
      <button type="submit" aria-label="랭킹 검색"><span className="peek-search-icon" aria-hidden="true" /></button>
      <input type="search" name="q" key={query} defaultValue={query} maxLength={100} aria-label="랭킹 상품 검색" placeholder="상품명 검색" />
    </form>
    <nav className="ranking-filters" aria-label="쇼핑몰 선택">
      {['naver', 'gmarket'].map(id => <Link key={id} prefetch={false}
        href={`/rankings?${new URLSearchParams({ q: query, store: id })}`}
        aria-current={id === selected ? 'true' : undefined}>{id === 'naver' ? '네이버' : 'G마켓'}</Link>)}
    </nav>
    {selected === 'naver' && !query.includes('립밤') && <Link href="/rankings">현재 제공하는 립밤 클릭 순위 보기 →</Link>}
    <MarketResults query={query} store={selected} />
  </div>;
}
