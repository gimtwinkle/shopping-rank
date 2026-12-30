import { Suspense } from 'react';
import Link from 'next/link';
import { CATEGORIES } from '@/lib/categories';
import { cleanQuery } from '@/lib/query';
import { answeredKind } from '@/lib/server/beta-picks';
import { featuredFor } from '@/lib/server/featured';
import { Answer } from './beta/answer';
import { CategoryPicks, FeaturedCard } from './featured';
import { TypeGuide } from './type-guide';
import { ChannelTabs } from './channel-tabs';
import { NaverResults } from './naver-results';
import { CategoryBest, CoupangResults, Deals, Recommended } from './results';
import { SearchForm } from './search-form';

const EXAMPLES = ['립밤', '핸드크림', '노트북', '칫솔', '러닝화', '이어폰', '텀블러', '선크림'];

const CATEGORY_ICONS = {
  1010: 'beauty', 1016: 'digital', 1014: 'living', 1012: 'food', 1013: 'kitchen', 1015: 'home', 1001: 'women',
  1002: 'men', 1017: 'sports', 1024: 'health', 1011: 'baby', 1020: 'toy', 1021: 'office', 1029: 'pet',
};

/** The admin's own 피카바이픽 comes first, then the prepared answer, then one chosen from Coupang's results. */
async function TopPick({ query, buy }: { query: string; buy: boolean }) {
  const own = await featuredFor(query);
  const [first] = own;
  const answered = answeredKind(query);
  if (answered) return <Answer kind={answered} own={own} buy={buy} />;
  if (!first) return <Recommended query={query} buy={buy} />;
  return (
    <>
      <FeaturedCard picks={own} tab={{ q: query }} buy={buy} />
      <TypeGuide query={query} naver={!buy} />
    </>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string | string[]; c?: string | string[]; channel?: string | string[] }> }) {
  const { q, c, channel } = await searchParams;
  const query = cleanQuery((Array.isArray(q) ? q[0] : q) ?? '');
  const category = query ? undefined : CATEGORIES.find(item => String(item.id) === c);
  const target = query || category?.name;
  const naver = Boolean(target) && channel === 'naver';

  return (
    <>
      <section className="hero">
        {!target && (
          <div className="intro">
            <p className="lede">사기전에 살짝!</p>
            <h1>나만의 <span>소비참고서</span></h1>
            <p className="markets">
              <span className="market-pill">쿠팡</span> <span className="market-pill naver">네이버</span> 등 주요 쇼핑몰 인기 상품을 비교해드려요.
            </p>
          </div>
        )}

        <SearchForm query={query} naver={naver} />

        {!target && (
          <div className="examples">
            <h2>추천 검색어 <span aria-hidden>🔥</span></h2>
            <div className="example-links">
              {EXAMPLES.map(example => (
                <Link key={example} href={{ pathname: '/', query: { q: example } }} prefetch={false}>
                  {example}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      {!target && (
        <details className="guide">
          <summary>
            <strong>피카바이 사용법</strong>
            <span>상품을 검색하고, 인기 순위와<br />가격을 비교해 보세요.</span>
          </summary>
          <p>검색창에 상품명을 입력하거나 추천 검색어를 눌러 보세요. 피카바이가 고른 상품과 이유, 쿠팡 상품별 가격을 볼 수 있어요. 네이버에서 인기 있는 브랜드는 따로 모아 보여드려요.</p>
        </details>
      )}

      {!query && (
        <nav className="categories" aria-label="카테고리 베스트">
          <h2 className="market-title">카테고리 베스트</h2>
          <div className="category-grid">
            {CATEGORIES.map(({ id, name }) => (
              <Link key={id} href={{ pathname: '/', query: { c: id, ...(naver && { channel: 'naver' }) }, hash: 'channel-best' }} prefetch={false} aria-current={id === category?.id ? 'page' : undefined}>
                <img src={`/categories/${CATEGORY_ICONS[id]}.svg`} alt="" width="65" height="65" />
                {name}
              </Link>
            ))}
          </div>
        </nav>
      )}

      {!target && (
        <Suspense fallback={null}>
          <Deals />
        </Suspense>
      )}

      {/* The key leaves out the tab, so switching keeps the recommendation on screen and only the list reloads. */}
      {query && (
        <Suspense
          key={query}
          fallback={
            <div className="card loading" role="status">
              <p className="loading-title"><span className="dot" aria-hidden /> “{query}” 추천을 고르는 중…</p>
            </div>
          }
        >
          <TopPick query={query} buy={!naver} />
        </Suspense>
      )}

      {category && (
        <Suspense key={category.id} fallback={null}>
          <CategoryPicks category={category} buy={!naver} />
        </Suspense>
      )}

      {target && <ChannelTabs params={category ? { c: category.id } : { q: query }} current={naver ? 'naver' : 'coupang'} />}

      {target && (
        <Suspense
          key={`${target}-${naver ? 'naver' : 'coupang'}`}
          fallback={<div className="card loading" role="status"><p className="market-note">{naver ? '네이버 클릭 데이터를 확인하는 중…' : '쿠팡 상품을 찾아보는 중…'}</p></div>}
        >
          {naver ? <NaverResults query={query} category={category} /> : category ? <CategoryBest category={category} /> : <CoupangResults query={query} />}
        </Suspense>
      )}
    </>
  );
}
