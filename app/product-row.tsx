import type { ReactNode } from 'react';
import type { CoupangProduct } from '@/lib/server/coupang';

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** Of the rows, only 피카바이's own recommendations get a purchase link: `buy`. */
export function ProductRow({ rank, product, heading, places, note, buy, action }: { rank?: number; product: CoupangProduct; heading?: ReactNode; places?: ReactNode; note?: string | null; buy?: boolean; action?: ReactNode }) {
  return (
    <li>
      {rank !== undefined && <b>{rank}</b>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {product.imageUrl ? <img src={product.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span />}
      <div>
        {heading && <p className="popular-keyword"><strong>{heading}</strong></p>}
        {places}
        <h3>{product.name}</h3>
        <p className="pick-price">
          {product.price != null ? won(product.price) : '가격 미확인'}
          {product.rocket && <span className="pick-store">로켓배송</span>}
        </p>
        {note && <p className="beta-fits">{note}</p>}
        {buy && product.url && (
          <a className="buy" href={product.url} target="_blank" rel="noopener noreferrer nofollow sponsored">
            쿠팡에서 구매하기 ↗
          </a>
        )}
        {action}
      </div>
    </li>
  );
}
