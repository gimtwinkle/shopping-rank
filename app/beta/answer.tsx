import { connection } from 'next/server';
import { Suspense } from 'react';
import { answerFor, buyLinks, photoOf } from '@/lib/server/beta-picks';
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

function Price({ price, size, store, checkedOn, wow }: { price: number; size: string; store: string; checkedOn: string; wow?: boolean }) {
  return (
    <p className="beta-price">
      <strong>{price.toLocaleString('ko-KR')}원{wow && <em>와우 회원가</em>}</strong>
      <span>{size} · {store} · {spoken(checkedOn)} 기준</span>
    </p>
  );
}

const Buy = ({ url, store, main }: { url: string; store: string; main?: boolean }) => (
  <a className={main ? 'buy buy-wide' : 'buy'} href={url} target="_blank" rel="noopener noreferrer nofollow sponsored">
    {store}에서 구매하러 가기
  </a>
);

/** One product to buy and why, for a kind in content/picks.json. */
export async function Answer({ kind }: { kind: string }) {
  // The links are looked up per visit, not while building.
  await connection();
  const answer = answerFor(kind);
  if (!answer) return null;
  const { section, category, channels, dataDate, pick, alternatives, note } = answer;
  const links = await buyLinks(answer);
  const inStock = alternatives.filter(({ soldOut }) => !soldOut);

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
      <p className="beta-reason">{pick.reason}</p>
      {pick.comment.trim() && <blockquote>{pick.comment}</blockquote>}
      {!pick.soldOut && <Buy url={links[pick.coupangId]} store={pick.store} main />}
    </section>
  );

  const why = (
    <details className="card beta-why" key="why">
      <summary>왜 이 상품인가요?</summary>
      <dl>
        <dt>어떻게 골랐나요?</dt>
        <dd>올리브영과 쿠팡의 {category} 인기 목록에 함께 오른 상품을 추리고, {channels.includes('네이버') ? '네이버에서 많이 찾아본 정도까지 ' : ''}종합해 하나를 뽑은 결과예요. 직접 써본 후기는 아니에요. {note}</dd>
        <dt>어디를 참고했나요?</dt>
        <dd>{channels.join(', ')}</dd>
        <dt>언제 자료인가요?</dt>
        <dd>{spoken(dataDate)}에 확인한 자료예요. 가격과 재고는 그 뒤로 바뀌었을 수 있어요. ‘와우 회원가’는 쿠팡 와우 회원에게 할인된 가격이라 회원이 아니면 더 비쌀 수 있어요.</dd>
      </dl>
    </details>
  );

  const others = inStock.length > 0 && (
    <section className="card beta-others" key="others">
      <h2 className="market-title">{pick.soldOut ? '대신 이 상품은 어때요?' : '이런 선택도 있어요'}</h2>
      <ul>
        {inStock.map(item => (
          <li key={item.coupangId}>
            <Photo name={item.name} coupangId={item.coupangId} />
            <div>
              <span className="beta-label">{item.label}</span>
              <h3>{item.name}</h3>
              <p className="beta-fits">{item.fits}</p>
              <Price {...item} />
              <Buy url={links[item.coupangId]} store={item.store} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="beta">
      <p className="beta-topic">{section} · {category} <span>베타</span></p>
      <h1>그래서 뭐 사면 돼?</h1>
      {pick.soldOut ? [others, pickCard, why] : [pickCard, why, others]}
      <Feedback kind={kind} />
      <p className="disclosure">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>
    </div>
  );
}
