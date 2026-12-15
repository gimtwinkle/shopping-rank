'use client';

import * as Tabs from '@radix-ui/react-tabs';
import Link from 'next/link';
import { products } from '../../fixtures/lip-balms';
import { productComparison, won } from '../../lib/shopping';
import { ProductImage } from './catalog';
import { useShoppingSession } from './session';
import { StoreLabel } from './store-label';

function displayPrice(amount: number | null) {
  return amount === null ? '미확인' : won(amount);
}

export function ComparisonView() {
  const { selection, toggle } = useShoppingSession();
  const selected = selection.compare.flatMap((id) => products.filter((product) => product.id === id)).map((product) => {
    const { offers, bestTotal } = productComparison(product);
    const grams = product.variant.gramsPerUnit * product.variant.units;
    return { product, offers, bestTotal, perGram: bestTotal === null || grams <= 0 ? null : bestTotal / grams };
  });

  const priced = selected.filter((item) => item.bestTotal !== null);
  const notes = [
    { title: '구매 금액이 가장 낮은 상품', value: priced.length ? Math.min(...priced.map(({ bestTotal }) => bestTotal ?? Infinity)) : null, by: 'bestTotal' },
    { title: '1g당 가격이 가장 낮은 상품', value: priced.length ? Math.min(...priced.map(({ perGram }) => perGram ?? Infinity)) : null, by: 'perGram' },
  ] as const;

  return <div className="compare-screen">
    <header className="compare-heading"><h1>비교함</h1><p>고민 중인 상품, 꼼꼼하게 비교해요.</p></header>
    <aside className="compare-banner"><div><strong>결제 전에, 까꿍!</strong><p>상품마다 특징이 다르고, 같은 상품도 판매처마다 가격이 달라요.<br />결제 전 조건을 한 번 더 확인해요.</p></div><span className="compare-mark" aria-hidden="true">✓</span></aside>
    <Tabs.Root defaultValue="product">
      <Tabs.List className="compare-tabs" aria-label="비교 방식">
        <Tabs.Trigger value="product">상품 비교</Tabs.Trigger>
        <Tabs.Trigger value="store">쇼핑몰 가격 비교</Tabs.Trigger>
      </Tabs.List>
      <div className="compare-heading compare-subheading"><h2>내가 사려는 립밤</h2><p>비교 중인 상품 {selected.length}개</p></div>
      {selected.length === 0 ? <div className="empty"><p>비교할 상품을 최대 3개 담아보세요.</p><Link href="/search" className="button secondary">상품 둘러보기</Link></div> : <>
        <div className="compare-cards" style={{ gridTemplateColumns: `repeat(${selected.length}, minmax(0, 1fr))` }}>
          {selected.map(({ product, bestTotal }) => <article className="compare-card" key={product.id}>
            <button type="button" className="compare-remove" aria-label={`${product.name} 비교함에서 빼기`} onClick={() => toggle('compare', product.id)}>×</button>
            <ProductImage product={product} />
            <p className="fine">{product.brand}</p><h3>{product.name}</h3>
            <strong>{displayPrice(bestTotal)}</strong>
            <Link href={`/products/${product.id}`}>가격 비교</Link>
          </article>)}
        </div>
        <Tabs.Content value="product" className="compare-panel">
          <h2>한눈에 비교하기</h2>
          <div className="table-wrap compare-table" tabIndex={0} role="region" aria-label="상품 비교표">
            <table><caption className="sr-only">선택한 립밤 비교</caption>
              <thead><tr><th scope="col">비교 항목</th>{selected.map(({ product }) => <th scope="col" key={product.id}>{product.name}</th>)}</tr></thead>
              <tbody>
                <tr><th scope="row">일반 실구매가</th>{selected.map(({ product, bestTotal }) => <td key={product.id}>{displayPrice(bestTotal)}</td>)}</tr>
                <tr><th scope="row">용량 · 구성</th>{selected.map(({ product }) => <td key={product.id}>{product.option}</td>)}</tr>
                <tr><th scope="row">1g당 가격</th>{selected.map(({ product, perGram }) => <td key={product.id}>{displayPrice(perGram === null ? null : Math.round(perGram))}</td>)}</tr>
                <tr><th scope="row">발색</th>{selected.map(({ product }) => <td key={product.id}>{product.finish}</td>)}</tr>
                <tr><th scope="row">주요 특징</th>{selected.map(({ product }) => <td key={product.id}>{product.features.join(' · ')}</td>)}</tr>
              </tbody>
            </table>
          </div>
          {selected.length > 1 && priced.length > 0 && <aside className="compare-note">
            <h2>나의 MD 비교 노트</h2><p>담은 상품 중 가격을 확인할 수 있는 후보끼리 비교했어요.</p>
            <dl>{notes.map(({ title, value, by }) => value !== null && Number.isFinite(value) && (
              <div key={by}><dt>{title}</dt><dd>{selected.filter((item) => item[by] === value).map(({ product }) => product.name).join(' · ')}</dd></div>
            ))}</dl>
            <p>일반 실구매가와 용량 기준이에요. 나에게 필요한 구성도 함께 살펴보세요.</p>
          </aside>}
        </Tabs.Content>
        <Tabs.Content value="store" className="compare-panel">
          <h2>쇼핑몰별 가격</h2><p className="fine">동일 옵션 · 배송비 포함 샘플 일반가</p>
          {selected.map(({ product, offers }) => <section className="compare-store-card" key={product.id}>
            <h3>{product.name} <span className="fine">{product.option}</span></h3>
            {offers.map((offer) => <div className="compare-store-price" key={offer.id}><StoreLabel store={offer.store} /><strong>{displayPrice(offer.total)}</strong></div>)}
            {!offers.some((offer) => offer.store === '네이버 스토어') && <p className="fine">같은 옵션의 네이버 스토어 가격 미확인</p>}
          </section>)}
        </Tabs.Content>
      </>}
    </Tabs.Root>
    <footer className="peek-footer"><p>더 많이 사는 것보다, 더 잘 사는 것.</p><strong>peekabuy!</strong></footer>
  </div>;
}
