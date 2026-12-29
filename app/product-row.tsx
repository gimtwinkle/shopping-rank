import type { ReactNode } from 'react';
import type { CoupangProduct } from '@/lib/server/coupang';

export const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

export function ProductRow({ rank, product, heading, score, hideRocket, places, action }: { rank?: number | '↑'; product: CoupangProduct; heading?: ReactNode; score?: number; hideRocket?: boolean; places?: ReactNode; action?: ReactNode }) {
  return (
    <li>
      {rank !== undefined && <b>{rank}</b>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {product.imageUrl ? <img src={product.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span />}
      <div>
        {heading && (
          <p className="popular-keyword">
            <strong>{heading}</strong>
            {score !== undefined && <span>{score}점</span>}
          </p>
        )}
        {places}
        <h3>{product.name}</h3>
        <p className="pick-price">
          {product.price != null ? won(product.price) : '가격 미확인'}
          {product.rocket && !hideRocket && <span className="pick-store">로켓배송</span>}
        </p>
        {product.url && (
          <a className="buy" href={product.url} target="_blank" rel="noopener noreferrer nofollow sponsored">
            쿠팡에서 구매하기 ↗
          </a>
        )}
        {action}
      </div>
    </li>
  );
}
