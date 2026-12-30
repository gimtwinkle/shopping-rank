import Link from 'next/link';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { answerFor, buyLink, photoOf } from '@/lib/server/beta-picks';
import { otherReason, pickReason, unitPrice } from '@/lib/reasons';
import type { FeaturedProduct } from '@/lib/server/featured';
import { FeaturedCard } from '../featured';
import { TypeGuide } from '../type-guide';
import { Feedback } from './feedback';

const spoken = (date: string) => {
  const [year, month, day] = date.split('-').map(Number);
  return `${year}년 ${month}월 ${day}일`;
};

type Pictured = { name: string; coupangId: string };

async function Picture({ name, coupangId }: Pictured) {
  const url = await photoOf({ name, coupangId });
  // eslint-disable-next-line @next/next/no-img-element
  return url && <img className="beta-photo" src={url} alt="" referrerPolicy="no-referrer" />;
}

/** Comes after the words, which don't wait for it. Its place closes when there is no photo. */
const Photo = ({ name, coupangId }: Pictured) => (
  <Suspense fallback={<div className="beta-photo" />}><Picture name={name} coupangId={coupangId} /></Suspense>
);

type Priced = { price: number; size: string; store: string; checkedOn: string; wow?: boolean };

function Price({ price, size, store, checkedOn, wow }: Priced) {
  return (
    <p className="beta-price">
      <strong>{price.toLocaleString('ko-KR')}원{wow && <em>와우 회원가</em>}</strong>
      <span>{size} · {store} · {spoken(checkedOn)} 기준</span>
    </p>
  );
}

const won = (price: number) => `${Math.round(price).toLocaleString('ko-KR')}원`;

/** What one costs, and one gram, ml or sheet of it. */
function UnitPrice({ price, size, store, checkedOn, wow }: Priced) {
  const { count, each, unit, perUnit } = unitPrice({ price, size });
  return (
    <p className="beta-price">
      <strong>
        {count > 1 && '한 개 '}{won(each)}
        {perUnit !== null && <small> (1{unit}당 {won(perUnit)})</small>}
        {wow && <em>와우 회원가</em>}
      </strong>
      <span>{size}{count > 1 && ` ${won(price)}`} · {store} · {spoken(checkedOn)} 기준</span>
    </p>
  );
}

const Buy = ({ url, store }: { url: string; store: string }) => (
  <a className="buy buy-wide" href={url} target="_blank" rel="noopener noreferrer nofollow sponsored">
    {store}에서 구매하러 가기
  </a>
);

/** One product to buy and why, for a kind in content/picks.json. The admin's `own` picks take its place: a lone one leaves it among the alternatives. */
export async function Answer({ kind, buy = true, own = [] }: { kind: string; buy?: boolean; own?: FeaturedProduct[] }) {
  // The links are looked up per visit, not while building.
  await connection();
  const answer = answerFor(kind);
  if (!answer) return null;
  const { section, category, pick } = answer;
  const alternatives = own.length > 1 ? [] : own.length
    ? [{ ...pick, label: '여러 쇼핑몰 인기 종합', tried: undefined }, ...answer.alternatives].filter(({ coupangId }) => coupangId.split('?')[0] !== own[0].id).slice(0, 2)
    : answer.alternatives;
  // Naver's tab may not hold a purchase link, so there it leads to Coupang's tab instead.
  const link = buy && !own.length ? await buyLink(pick) : null;
  const inStock = await Promise.all(alternatives.filter(({ soldOut }) => !soldOut).map(async item => (
    // Only what 피카바이 has used itself gets a link besides the pick.
    { ...item, link: buy && item.tried ? await buyLink(item) : null }
  )));

  const pickCard = (
    <section className="card recommend beta-pick" key="pick">
      <h2 className="market-title">피카바이픽</h2>
      <p className="beta-how">여러 쇼핑몰의 인기를 종합해 뽑았어요</p>
      <div className="beta-body">
        <Photo name={pick.name} coupangId={pick.coupangId} />
        <div>
          {pick.soldOut && <span className="beta-soldout">지금 품절이에요</span>}
          <h3>{pick.name}</h3>
          <Price {...pick} />
        </div>
      </div>
      <p className="beta-reason">{pickReason(pick, inStock)}</p>
      {pick.comment.trim() && <blockquote>{pick.comment}</blockquote>}
      {!pick.soldOut && (link
        ? <Buy url={link} store={pick.store} />
        : <Link className="buy buy-wide" href={{ pathname: '/', query: { q: kind } }} prefetch={false}>쿠팡 탭에서 구매하기 →</Link>)}
    </section>
  );

  const types = <TypeGuide key="types" query={kind} naver={!buy} />;

  const others = inStock.length > 0 && (
    <section className="card beta-others" key="others">
      <h2 className="market-title">{pick.soldOut && !own.length ? '대신 이 상품은 어때요?' : '이런 선택도 있어요'}</h2>
      <ul>
        {inStock.map(item => (
          <li key={item.coupangId}>
            <Photo name={item.name} coupangId={item.coupangId} />
            <div>
              <span className="beta-label">{item.label}</span>
              <h3>{item.name}</h3>
              <UnitPrice {...item} />
              <p className="beta-fits">
                {/* Under the admin's own pick, a comparison with 피카바이픽 would mean the wrong product. */}
                {!own.length ? otherReason(item, pick) : item.coupangId === pick.coupangId ? pickReason(item, []) : '여러 쇼핑몰의 인기 목록에 함께 올랐어요.'}
              </p>
              {item.tried && <blockquote><b>피카바이가 써봤어요</b>{item.tried}</blockquote>}
              {item.link && <Buy url={item.link} store={item.store} />}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="beta">
      <p className="beta-topic">{section} · {category} <span>베타</span></p>
      <h1>그래서?</h1>
      {own.length ? [<FeaturedCard key="own" picks={own} tab={{ q: kind }} buy={buy} />, types, others]
        : pick.soldOut ? [others, pickCard, types] : [pickCard, types, others]}
      {/* Its answers are kept by kind, about the pick in content/picks.json. */}
      {!own.length && <Feedback kind={kind} />}
      {buy && !own.length && <p className="disclosure">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>}
    </div>
  );
}
