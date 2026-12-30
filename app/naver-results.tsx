import type { Category } from '@/lib/categories';
import { NAVER_ITEMS } from '@/lib/naver-items';
import { naverItems } from '@/lib/server/naver';
import { Brands, Failed, Period } from './naver-brands';
import { ItemList } from './naver-items';

// Naver's API terms forbid ads beside its results. Purchase links earn a commission, so none may be on screen
// with these: the page shows 피카바이's recommendation with `buy={false}` while this tab is open.

async function Items({ category }: { category: Category }) {
  const result = await naverItems(category.id);
  if (result.status !== 'ok') return <Failed />;
  const { prefix = '' } = NAVER_ITEMS[category.id];
  const items = result.keywords.map(keyword => ({ keyword, query: prefix + keyword }));
  return (
    <>
      <ItemList key={category.id} items={items} />
      <Period from={result.from} to={result.to}>피카바이가 고른 주요 품목 {items.length}개를 클릭량으로 비교했어요.</Period>
    </>
  );
}

/** What Naver's tab shows: brands for a search, items for a category. */
export function NaverResults({ query, category }: { query: string; category?: Category }) {
  return (
    <section className="card">
      <h2 className="market-title">네이버 {query || category?.name} 인기 {category ? '품목' : '브랜드'}</h2>
      {category ? <Items category={category} /> : <Brands query={query} />}
    </section>
  );
}
