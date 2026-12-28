'use client';

import Link from 'next/link';
import { products } from '../../fixtures/lip-balms';
import { productComparison, won } from '../../lib/shopping';
import { ProductImage } from './catalog';
import { useShoppingSession } from './session';

export function HomeWatchlist() {
  const { selection, toggle, removeSearch } = useShoppingSession();
  const selected = selection.saved.flatMap((id) => products.filter((product) => product.id === id));

  return <>
    {selected.length ? <section className="watchlist" aria-labelledby="watchlist-title">
      <div className="watchlist-heading">
        <div><h2 id="watchlist-title">내가 사려는 것</h2><p>구매를 고민하고 있는 상품 {selected.length}개</p></div>
        <Link href="/search" className="watch-add" aria-label="사고 싶은 상품 추가하기">+</Link>
      </div>
      {selected.map((product) => {
        const { bestTotal, offers } = productComparison(product);
        const confirmed = offers.filter((offer) => offer.total !== null).length;
        const href = `/products/${product.id}`;
        return <article className="watch-card" key={product.id}>
          <div className="watch-card-main">
            <Link href={href} className="watch-product">
              <ProductImage product={product} />
              <div><p className="fine">{product.brand}</p><h3>{product.name}</h3><p className="fine">{product.option}</p><p className="watch-price">{bestTotal === null ? '가격 미확인' : won(bestTotal)}</p></div>
            </Link>
            <button type="button" className="watch-delete" aria-label={`${product.name} 찜 해제`} onClick={() => toggle('saved', product.id)}>×</button>
          </div>
          <p className={`watch-note${confirmed > 1 ? ' watch-note-highlight' : ''}`}>
            {confirmed > 1 ? '배송비까지 확인된 샘플 가격을 비교했어요.' : '배송비까지 확인된 샘플 가격만 표시해요.'}
          </p>
          <div className="watch-card-footer"><span>판매처 {confirmed}곳 실구매가 확인</span><Link href={href}>비교 결과 보기 <span aria-hidden="true">›</span></Link></div>
        </article>;
      })}
      <Link href="/search" className="watch-add-row">사고 싶은 상품 추가하기 <span aria-hidden="true">＋</span></Link>
    </section> : <section className="watch-empty" aria-labelledby="empty-watch-title">
      <div className="watch-empty-icon" aria-hidden="true"><span className="watch-bag"><i /></span></div>
      <h2 id="empty-watch-title">{selection.recent.length ? '아직 찜한 상품이 없어요.' : '아직 알아본 상품이 없어요.'}</h2>
      <p>괜찮아요. 필요한 게 생기면 찾아주세요.</p>
      <Link href="/search" className="watch-empty-link">상품 둘러보기 <span aria-hidden="true">→</span></Link>
    </section>}
    {selection.recent.length > 0 && <section className="watch-recent" aria-labelledby="recent-title">
      <h2 id="recent-title">최근에 알아본 것</h2>
      <ul>{selection.recent.map((query) => <li key={query}>
        <Link href={`/search?${new URLSearchParams({ q: query })}`}><span aria-hidden="true">↺</span> {query}</Link>
        <button type="button" className="watch-delete" aria-label={`${query} 검색 기록 삭제`} onClick={() => removeSearch(query)}>×</button>
      </li>)}</ul>
    </section>}
  </>;
}
