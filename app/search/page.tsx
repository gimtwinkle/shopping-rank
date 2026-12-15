import Link from 'next/link';
import { ProductImage, SearchForm } from '../components/catalog';
import { RankingSaveButton, RememberSearch } from '../components/session';
import { productComparison, searchProducts, won } from '../../lib/shopping';

const stores = ['전체', '쿠팡', '올리브영', '네이버 스토어'];

export default async function SearchPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; sort?: string | string[]; store?: string | string[] }>;
}) {
  const { q, sort, store } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : '';
  const active = typeof store === 'string' && stores.includes(store) ? store : stores[0];
  const matches = searchProducts(query).flatMap((product) => {
    const { offers, bestTotal } = productComparison(product);
    if (active === '전체') return [{ product, total: bestTotal }];
    const matchingOffers = offers.filter((offer) => offer.store === active);
    if (!matchingOffers.length) return [];
    const totals = matchingOffers.flatMap(({ total }) => total === null ? [] : [total]);
    return [{ product, total: totals.length ? Math.min(...totals) : null }];
  });
  if (sort === 'price') matches.sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity));
  const params = new URLSearchParams({ q: query, ...(sort === 'price' ? { sort: 'price' } : {}) });
  const sortParams = new URLSearchParams({ q: query, store: active, ...(sort === 'price' ? {} : { sort: 'price' }) });

  return <div className="search-results ranking-screen">
    <RememberSearch query={query} />
    <div className="search-results-bar"><Link href="/" aria-label="검색 홈으로">‹</Link><SearchForm query={query} sort={sort === 'price' ? 'price' : undefined} store={active} /></div>
    <header className="ranking-heading"><h1>{query ? `${query} 검색 결과` : '립밤 둘러보기'}</h1></header>
    <nav className="ranking-filters" aria-label="쇼핑몰 선택">{stores.map((name) => (
      <Link key={name} href={`/search?${new URLSearchParams([...params, ['store', name]])}`} aria-current={name === active ? 'true' : undefined}>{name}</Link>
    ))}</nav>
    <div className="ranking-section-head"><p>{matches.length}개 상품 · 배송비 포함 샘플 가격</p><Link href={`/search?${sortParams}`}>{sort === 'price' ? '기본 순서' : '낮은 가격순'}</Link></div>
    {matches.length ? <ol className="ranking-list">{matches.map(({ product, total }, index) => <li key={product.id}>
      <Link className="ranking-product" href={`/products/${product.id}`}>
        <span className="ranking-position" aria-hidden="true">{index + 1}</span>
        <ProductImage product={product} />
        <div className="ranking-product-copy"><p>{product.brand}</p><h3>{product.name}</h3><strong>{total === null ? '실구매가 미확인' : won(total)}</strong></div>
      </Link>
      <RankingSaveButton id={product.id} name={product.name} />
    </li>)}</ol> : <div className="empty"><p>일치하는 샘플 상품이 없어요.</p><Link href="/search">립밤 전체 보기</Link></div>}
    <Link className="ranking-md" href="/md"><strong>나에게 맞는 {query === '립밤' || !query ? '립밤' : '상품'} 찾기</strong><span aria-hidden="true">→</span></Link>
  </div>;
}
