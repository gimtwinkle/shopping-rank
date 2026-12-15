import Link from 'next/link';
import { productComparison, searchProducts, won } from '../../lib/shopping';
import { ProductImage } from '../components/catalog';
import { RankingSaveButton, RememberSearch } from '../components/session';

const stores = [
  { id: 'coupang', label: '쿠팡', name: '쿠팡' },
  { id: 'olive-young', label: '올리브영', name: '올리브영' },
  { id: 'naver', label: '네이버', name: '네이버 스토어' },
  { id: 'musinsa', label: '무신사', name: '무신사' },
  { id: '29cm', label: '29CM', name: '29CM' },
  { id: 'wconcept', label: 'W컨셉', name: 'W컨셉' },
  { id: 'ssg', label: 'SSG', name: 'SSG닷컴' },
  { id: 'gmarket', label: 'G마켓', name: 'G마켓' },
];

export default async function RankingsPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; store?: string | string[] }>;
}) {
  const { q, store } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 100) : '립밤';
  const selected = stores.find(({ id }) => id === store) ?? stores[0];
  const ranked = searchProducts(query).flatMap((product) => {
    const prices = productComparison(product).offers.flatMap((offer) => offer.store === selected.name && offer.total !== null ? [offer.total] : []);
    return prices.length ? [{ product, price: Math.min(...prices) }] : [];
  }).sort((a, b) => a.price - b.price).slice(0, 10);

  return <div className="ranking-screen">
    {typeof q === 'string' && <RememberSearch query={query} />}
    <header className="ranking-heading">
      <h1>쇼핑 랭킹</h1>
      <p>내가 사려는 것, 다른 사람들은 뭘 살까?</p>
    </header>
    <form action="/rankings" className="ranking-search">
      <input type="hidden" name="store" value={selected.id} />
      <button type="submit" aria-label="랭킹 검색"><span className="peek-search-icon" aria-hidden="true" /></button>
      <input type="search" name="q" key={query} defaultValue={query} maxLength={100} aria-label="랭킹 상품 검색" placeholder="상품명 검색" />
    </form>
    <nav className="ranking-filters" aria-label="쇼핑몰 선택">
      {stores.map((item) => <Link
        key={item.id}
        href={`/rankings?${new URLSearchParams({ q: query, store: item.id })}`}
        aria-current={item.id === selected.id ? 'true' : undefined}
      >{item.label}</Link>)}
    </nav>
    <section aria-labelledby="ranked-products">
      <div className="ranking-section-head">
        <h2 id="ranked-products">{query || '전체 상품'} TOP 10</h2>
        <p>{selected.label} · 샘플 가격순</p>
      </div>
      <p className="ranking-basis">배송비 포함 일반가 낮은 순</p>
      {ranked.length > 0 ? <ol className="ranking-list">
        {ranked.map(({ product, price }, index) => <li key={product.id}>
          <Link className="ranking-product" href={`/products/${product.id}`}>
            <span className="ranking-position" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <ProductImage product={product} />
            <div className="ranking-product-copy"><p>{product.brand}</p><h3>{product.name}</h3><strong>{won(price)}</strong></div>
          </Link>
          <RankingSaveButton id={product.id} name={product.name} />
        </li>)}
      </ol> : <div className="ranking-list ranking-empty">
        <p>{selected.name}에서 비교 가능한 샘플 가격을 찾지 못했어요.</p>
        <Link href={`/rankings?${new URLSearchParams({ q: '립밤', store: 'coupang' })}`}>쿠팡 립밤 샘플 보기</Link>
      </div>}
    </section>
    <Link href="/md" className="ranking-md">
      <span><strong>어떤 상품이 나에게 맞을까?</strong><small>나의 MD에게 추천받아 보세요.</small></span>
      <span aria-hidden="true">→</span>
    </Link>
  </div>;
}
