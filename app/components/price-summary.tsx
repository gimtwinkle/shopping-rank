import { won } from '../../lib/shopping';
import { StoreLabel } from './store-label';

type PriceRow = { id: string; store: string; total: number | null };

export function PriceSummary({ offers, estimated = false }: { offers: PriceRow[]; estimated?: boolean }) {
  const confirmed = offers.flatMap((offer) => offer.total === null ? [] : [{ ...offer, total: offer.total }]);
  const lowest = confirmed.length ? Math.min(...confirmed.map(({ total }) => total)) : null;
  const highest = confirmed.length ? Math.max(...confirmed.map(({ total }) => total)) : null;
  const canCompare = confirmed.length > 1;

  return (
    <div className="price-summary">
      {lowest === null || highest === null ? <p className="fine">배송비까지 확인된 가격이 없어요.</p> : <dl className="price-summary-head">
        <div>
          <dt className="eyebrow">{estimated ? (canCompare ? '최저 예상 결제액' : '예상 결제액') : (canCompare ? '최저 실구매가' : '확인된 일반 실구매가')}</dt>
          <dd className="summary-amount">{won(lowest)}</dd>
        </div>
        {canCompare && <>
          <div><dt className="eyebrow">{estimated ? '최고 예상 결제액' : '최고 실구매가'}</dt><dd className="summary-stat">{won(highest)}</dd></div>
          <div><dt className="eyebrow">가격 차이</dt><dd className="summary-stat summary-gap">{won(highest - lowest)}</dd></div>
        </>}
      </dl>}
      <ul className="store-prices" aria-label={estimated ? '배송비 포함 예상 결제액' : '배송비 포함 일반 실구매가'}>
        {offers.map((offer) => (
          <li className="store-price-row" key={offer.id}>
            <StoreLabel store={offer.store} />
            <span className={offer.total === null ? 'fine' : 'store-price-value'}>{offer.total === null ? '실구매가 미확인' : won(offer.total)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
