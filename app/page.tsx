import { Suspense } from 'react';
import Form from 'next/form';
import Link from 'next/link';
import { CATEGORIES } from '@/lib/categories';
import { cleanQuery } from '@/lib/query';
import { answeredKind } from '@/lib/server/beta-picks';
import { Answer } from './beta/answer';
import { CategoryBest, Deals, Results } from './results';
import { SubmitButton } from './submit-button';

const EXAMPLES = ['립밤', '핸드크림', '노트북', '칫솔', '러닝화', '이어폰', '텀블러', '선크림'];

const CATEGORY_ICONS = {
  1010: 'beauty', 1016: 'digital', 1014: 'living', 1012: 'food', 1013: 'kitchen', 1015: 'home', 1001: 'women',
  1002: 'men', 1017: 'sports', 1024: 'health', 1011: 'baby', 1020: 'toy', 1021: 'office', 1029: 'pet',
};

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string | string[]; c?: string | string[]; channel?: string | string[] }> }) {
  const { q, c, channel } = await searchParams;
  const query = cleanQuery((Array.isArray(q) ? q[0] : q) ?? '');
  const answered = answeredKind(query);
  const category = query ? undefined : CATEGORIES.find(item => String(item.id) === c);
  const market = channel === 'coupang' ? 'coupang' : 'naver';
  const target = query || category?.name;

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

        <Form action="/" className="ask">
          <label className="field">
            <span className="sr-only">살 물건</span>
            <input key={query} name="q" defaultValue={query} placeholder="사고 싶은 물건을 검색해 보세요" maxLength={50} required />
          </label>
          <SubmitButton />
        </Form>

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
          <p>검색창에 상품명을 입력하거나 추천 검색어를 눌러 보세요. 쿠팡 검색 결과와 네이버 인기 순위를 함께 보고, 상품별 가격을 확인할 수 있어요.</p>
        </details>
      )}

      {!query && (
        <nav className="categories" aria-label="채널별 카테고리 베스트">
          <h2 className="market-title">채널별 카테고리 베스트</h2>
          <div className="category-grid">
            {CATEGORIES.map(({ id, name }) => (
              <Link key={id} href={{ pathname: '/', query: { c: id, channel: market }, hash: 'channel-best' }} prefetch={false} aria-current={id === category?.id ? 'page' : undefined}>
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

      {category && (
        <nav id="channel-best" className="channel-tabs" aria-label={category.name + ' 베스트 채널'}>
          {(['naver', 'coupang'] as const).map(channel => (
            <Link
              key={channel}
              href={{ pathname: '/', query: { c: category.id, channel } }}
              aria-current={market === channel ? 'page' : undefined}
              prefetch={false}
              scroll={false}
            >
              {channel === 'coupang' ? '쿠팡' : '네이버'}
            </Link>
          ))}
        </nav>
      )}

      {target && (
        <Suspense
          key={JSON.stringify([target, market])}
          fallback={
            <div className="card loading" role="status">
              <p className="loading-title"><span className="dot" aria-hidden /> “{target}” 찾아보는 중…</p>
            </div>
          }
        >
          {category ? <CategoryBest category={category} market={market} /> : answered ? <Answer key={answered} kind={answered} /> : <Results query={query} />}
        </Suspense>
      )}
    </>
  );
}
