import Image from 'next/image';
import lipBalm from '../../mobile/assets/sample-lip-balm.png';
import type { Product } from '../../fixtures/lip-balms';

export function SearchForm({ query = '', sort, store }: { query?: string; sort?: string; store?: string }) {
  return <form action="/search" className="search-form">
    {sort && <input type="hidden" name="sort" value={sort} />}
    {store && <input type="hidden" name="store" value={store} />}
    <label htmlFor="product-query" className="sr-only">상품명 또는 브랜드</label>
    <input key={query} id="product-query" name="q" type="search" defaultValue={query} maxLength={100} placeholder="상품명 또는 브랜드 검색" />
    <button className="button primary" type="submit">검색</button>
  </form>;
}

export function ProductImage({ product }: { product: Product }) {
  return <div className={`product-image ${product.tone}`}><Image src={lipBalm} alt="" width={180} height={180} /></div>;
}

