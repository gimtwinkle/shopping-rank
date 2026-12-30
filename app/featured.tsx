import Link from 'next/link';
import type { Category } from '@/lib/categories';
import { rankReason } from '@/lib/reasons';
import { featuredIn, type FeaturedProduct } from '@/lib/server/featured';
import { ProductRow, won } from './product-row';

const DISCLOSURE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.';

const Tried = ({ comment }: { comment: string }) => comment && <blockquote className="tried"><b>피카바이가 써봤어요</b>{comment}</blockquote>;

/** The admin's own 피카바이픽, ranked when there are several. Without `buy`, for Naver's tab, it leads to Coupang's tab instead. */
export function FeaturedCard({ picks, tab, buy }: { picks: FeaturedProduct[]; tab: { q: string } | { c: number }; buy: boolean }) {
  const [{ product, comment }, ...rest] = picks;
  const prices = picks.map(pick => pick.product.price);
  const why = picks.map(({ reason }, i) => reason || rankReason(prices, i));
  return (
    <section className="card recommend">
      <h2 className="market-title">피카바이픽</h2>
      <p className="beta-how">{rest.length ? '피카바이가 직접 고르고 순위를 정했어요' : '피카바이가 직접 골랐어요'}</p>
      <div className={product.imageUrl ? 'recommend-body' : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {product.imageUrl && <img src={product.imageUrl} alt="" referrerPolicy="no-referrer" />}
        <div>
          {rest.length > 0 && <span className="pick-place">1위</span>}
          <h3>{product.name}</h3>
          <p className="pick-price">
            {product.price != null ? won(product.price) : '가격은 쿠팡에서 확인해 주세요'}
            {product.rocket && <span className="pick-store">로켓배송</span>}
          </p>
        </div>
      </div>
      {why[0] && <p className="beta-reason">{why[0]}</p>}
      <Tried comment={comment} />
      {buy && <a className="buy" href={product.url!} target="_blank" rel="noopener noreferrer nofollow sponsored">쿠팡에서 구매하러 가기</a>}
      {rest.length > 0 && (
        <ul className="top-products unranked pick-rest">
          {rest.map(({ key, product: other, comment: said }, i) => (
            <ProductRow key={key} product={other} places={<span className="pick-place">{i + 2}위</span>} buy={buy} note={why[i + 1]} action={<Tried comment={said} />} />
          ))}
        </ul>
      )}
      {!buy && <Link className="buy" href={{ pathname: '/', query: tab }} prefetch={false}>쿠팡 탭에서 구매하기 →</Link>}
      {(buy || rest.length > 0) && <p className="disclosure">{rest.length > 0 && '판매량 순위는 아니에요. '}{buy && DISCLOSURE}</p>}
    </section>
  );
}

/** The admin's 피카바이픽 of a category, then the first one of each kind within it. */
export async function CategoryPicks({ category, buy }: { category: Category; buy: boolean }) {
  const picks = await featuredIn(category);
  const own = picks.filter(({ place }) => place === category.name);
  const kinds = picks.filter(({ place }) => place !== category.name);
  return (
    <>
      {own.length > 0 && <FeaturedCard picks={own} tab={{ c: category.id }} buy={buy} />}
      {kinds.length > 0 && (
        <section className="card recommend">
          <h2 className="market-title">종류별 피카바이픽</h2>
          <p className="beta-how">피카바이가 직접 골랐어요</p>
          <ul className="top-products unranked">
            {kinds.map(({ key, place, product, reason, comment }) => (
              <ProductRow
                key={key}
                product={product}
                heading={<Link href={{ pathname: '/', query: { q: place, ...(!buy && { channel: 'naver' }) } }} prefetch={false}>{place} ›</Link>}
                buy={buy}
                note={reason}
                action={<Tried comment={comment} />}
              />
            ))}
          </ul>
          {buy
            ? <p className="disclosure">{DISCLOSURE}</p>
            : <Link className="buy" href={{ pathname: '/', query: { c: category.id } }} prefetch={false}>쿠팡 탭에서 구매하기 →</Link>}
        </section>
      )}
    </>
  );
}
