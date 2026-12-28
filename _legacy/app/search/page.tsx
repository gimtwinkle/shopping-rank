import Link from 'next/link';
import { SearchForm } from '../components/catalog';
import { RememberSearch } from '../components/session';
import { MarketResults } from '../components/market-results';
import './results.css';

const stores = ['전체', '네이버 스토어', 'G마켓'];

export default async function SearchPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; store?: string | string[] }>;
}) {
  const { q, store } = await searchParams;
  const query = (typeof q === 'string' && q.trim().slice(0, 100)) || '립밤';
  const active = typeof store === 'string' && stores.includes(store) ? store : '전체';
  return <div className="search-results ranking-screen">
    {typeof q === 'string' && q.trim() && <RememberSearch query={query} />}
    <div className="search-results-bar">
      <Link href="/" aria-label="검색 홈으로">‹</Link>
      <SearchForm query={query} store={active} />
    </div>
    <h1 className="sr-only">{query} 검색 결과</h1>
    <nav className="ranking-filters" aria-label="쇼핑몰 선택">{stores.map(name =>
      <Link key={name} prefetch={false} href={`/search?${new URLSearchParams({ q: query, store: name })}`}
        aria-current={name === active ? 'true' : undefined}>{name}</Link>
    )}</nav>
    <MarketResults query={query} store={active === 'G마켓' ? 'gmarket' : active === '네이버 스토어' ? 'naver' : undefined} />
  </div>;
}
