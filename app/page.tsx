import { Suspense } from 'react';
import Form from 'next/form';
import Link from 'next/link';
import { CATEGORIES } from '@/lib/categories';
import { CategoryBest, Results } from './results';
import { SubmitButton } from './submit-button';

const EXAMPLES = ['립밤', '핸드크림', '노트북', '칫솔', '러닝화'];

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string | string[]; c?: string | string[] }> }) {
  const { q, c } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q ?? '').trim().replace(/\s+/g, ' ').slice(0, 50);
  const category = query ? undefined : CATEGORIES.find(item => String(item.id) === c);
  const target = query || category?.name;

  return (
    <>
      <section className="hero">
        <p className="eyebrow">쿠팡 인기 + 네이버 인기</p>
        <h1>뭐 사려고?</h1>
        <p className="lede">물건 이름만 적으면 쿠팡이랑 네이버 인기 제품을 5개씩 알려줄게.</p>

        <Form action="/" className="ask">
          <label className="field">
            <span className="sr-only">살 물건</span>
            <input key={query} name="q" defaultValue={query} placeholder="예: 립밤, 노트북, 칫솔" maxLength={50} required />
          </label>
          <SubmitButton />
        </Form>

        {!query && (
          <div className="examples" aria-label="예시">
            {EXAMPLES.map(example => (
              <Link key={example} href={{ pathname: '/', query: { q: example } }} prefetch={false}>
                {example}
              </Link>
            ))}
          </div>
        )}
      </section>

      {!query && (
        <nav className="categories" aria-label="쿠팡 카테고리별 베스트">
          <h2 className="market-title">쿠팡 카테고리별 베스트</h2>
          <div className="examples">
            {CATEGORIES.map(({ id, name }) => (
              <Link key={id} href={{ pathname: '/', query: { c: id } }} prefetch={false} aria-current={id === category?.id ? 'page' : undefined}>
                {name}
              </Link>
            ))}
          </div>
        </nav>
      )}

      {target && (
        <Suspense
          key={target}
          fallback={
            <div className="card loading" role="status">
              <p className="loading-title"><span className="dot" aria-hidden /> “{target}” 찾아보는 중…</p>
            </div>
          }
        >
          {category ? <CategoryBest category={category} /> : <Results query={query} />}
        </Suspense>
      )}
    </>
  );
}
