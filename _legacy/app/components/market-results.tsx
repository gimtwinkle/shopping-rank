import Link from 'next/link';
import { Suspense } from 'react';
import { gmarketListings } from '../../lib/server/providers/gmarket';
import { shoppingTrend } from '../../lib/server/providers/naver';
import { won } from '../../lib/shopping';
import { ClickRanking } from './click-ranking';
import styles from './market-results.module.css';

async function Insight({ query }: { query: string }) {
  const trend = await shoppingTrend(query);
  if (!trend) return null;
  return <p className={styles.trend}>
    ‘{query}’ 클릭 지수 {trend.change === 0 ? '전주와 동일' :
      `전주 대비 ${Math.abs(trend.change)}% ${trend.change > 0 ? '상승' : '하락'}`}
    <small>{trend.from} ~ {trend.to} · 네이버 쇼핑 인사이트</small>
  </p>;
}

async function SellerProducts({ query }: { query: string }) {
  const result = await gmarketListings(query);
  if (result.status === 'unconfigured') return <p>판매자 계정이 연결되지 않았어요. G마켓에서 직접 검색할 수 있어요.</p>;
  if (result.status === 'limited') return <p>조회 한도에 도달했어요. 잠시 후 다시 시도해 주세요.</p>;
  if (result.status === 'failed') return <p>G마켓 판매 상품을 불러오지 못했어요.</p>;
  if (!result.items?.length) return <p>연결한 판매자의 상품 중 일치하는 상품이 없어요.</p>;
  return <>
    <p>연결한 판매자의 상품 · 판매가 낮은 순</p>
    <ul>{result.items.map(item => <li key={item.id}>
      <a href={`https://item.gmarket.co.kr/Item?goodscode=${item.id}`} target="_blank" rel="noopener noreferrer">
        {item.image && <img src={item.image} width="64" height="64" alt="" loading="lazy" referrerPolicy="no-referrer" />}
        <div>{item.name}
          <strong>{item.soldOut ? '품절' : item.price ? won(item.price) : '가격 확인 필요'}</strong>
          <small>{item.fee === null ? '배송비 확인 필요' : item.fee ? '기본 배송비 ' + won(item.fee) : '기본 배송비 무료'}</small>
        </div>
      </a>
    </li>)}</ul>
  </>;
}

export function MarketResults({ query, store }: { query: string; store?: string }) {
  const keyword = encodeURIComponent(query);
  const balm = query.includes('립밤');
  return <div className={styles.results}>
    {store !== 'gmarket' && <>
      {balm && <ClickRanking />}
      {balm && <Suspense fallback={null}><Insight query={query} /></Suspense>}
      <a className={styles.visit} href={`https://search.shopping.naver.com/search/all?query=${keyword}`} target="_blank" rel="noopener noreferrer">네이버 쇼핑에서 ‘{query}’ 보기 ↗</a>
    </>}
    {store !== 'naver' && <section className={styles.seller}>
      <h2>G마켓 판매 상품</h2>
      <Suspense key={query} fallback={<p role="status">판매 상품을 찾고 있어요…</p>}><SellerProducts query={query} /></Suspense>
      <a className={styles.visit} href={`https://www.gmarket.co.kr/n/search?keyword=${keyword}`} target="_blank" rel="noopener noreferrer">G마켓에서 ‘{query}’ 보기 ↗</a>
    </section>}
    {balm && <Link className={styles.demo} href="/md">예산과 취향에 맞는 립밤 찾기 · 샘플 체험 →</Link>}
  </div>;
}
