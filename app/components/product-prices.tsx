'use client';

import { useState } from 'react';
import { estimatePrice, type Offer } from '../../lib/price-comparison';
import { won } from '../../lib/shopping';
import { PriceSummary } from './price-summary';
import { StoreLabel } from './store-label';

export function ProductPrices({ offers, name }: { offers: Offer[]; name: string }) {
  const [wow, setWow] = useState(false);
  const [cards, setCards] = useState<string[]>([]);
  const applicableCards = [...new Set(offers.flatMap((offer) => offer.cardDiscount ? [offer.cardDiscount.card] : []))];
  const hasWowPrice = offers.some((offer) => offer.store === '쿠팡' && offer.memberPrice !== undefined);
  const estimates = offers.map((offer) => ({ ...offer, ...estimatePrice(offer, { wow, cards }) }));
  const naverMatched = offers.some((offer) => offer.store === '네이버 스토어');

  return <>
    {(hasWowPrice || applicableCards.length > 0) && <fieldset className="discount-options">
      <legend>내 할인 조건</legend>
      <div className="discount-choices">
        {hasWowPrice && <label><input type="checkbox" checked={wow} onChange={(event) => setWow(event.target.checked)} /> 쿠팡 와우 회원</label>}
        {applicableCards.map((card) => <label key={card}>
          <input type="checkbox" checked={cards.includes(card)} onChange={(event) => {
            const checked = event.target.checked;
            setCards((current) => checked ? [...current, card] : current.filter((item) => item !== card));
          }} /> {card} 보유
        </label>)}
      </div>
    </fieldset>}
    <p className="fine">배송비와 선택한 할인 조건을 반영한 샘플 예상가예요. 실제 결제 금액은 구매처에서 확인할 수 있어요.</p>
    <div aria-live="polite"><PriceSummary offers={estimates} estimated /></div>
    {!naverMatched && <p className="status-note">네이버 스토어에서 같은 옵션의 가격을 확인하지 못했어요.</p>}
    <details className="price-breakdown">
      <summary>일반가·배송비·적용 할인 자세히 보기</summary>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="쇼핑몰 가격표">
        <table><caption className="sr-only">{name} 쇼핑몰 가격과 할인</caption>
          <thead><tr><th scope="col">쇼핑몰</th><th scope="col">일반가</th><th scope="col">배송비</th><th scope="col">와우 할인</th><th scope="col">카드 할인</th><th scope="col">예상 결제액</th></tr></thead>
          <tbody>{estimates.map((offer) => <tr key={offer.id}>
            <th scope="row"><StoreLabel store={offer.store} /></th>
            <td>{offer.price === null ? '가격 미확인' : won(offer.price)}</td>
            <td>{offer.shipping === null ? '미확인' : offer.shipping === 0 ? '무료' : won(offer.shipping)}</td>
            <td>{offer.membershipDiscount > 0 ? `−${won(offer.membershipDiscount)}` : '—'}</td>
            <td>{offer.cardSavings > 0 ? `−${won(offer.cardSavings)}` : '—'}</td>
            <td>{offer.total === null ? '미확인' : won(offer.total)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {offers.map(({ id, store, cardDiscount }) => cardDiscount && <p className="fine" key={id}>
        {store} · {cardDiscount.card} · 상품 소계 {won(cardDiscount.minimumSubtotal)} 이상이면 {won(cardDiscount.amount)} 할인 · {cardDiscount.stacksWithMembership ? '와우 할인과 중복 적용 가능' : '와우 할인과 중복 적용 불가'}
      </p>)}
    </details>
  </>;
}
