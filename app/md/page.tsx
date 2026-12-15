'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ProductImage } from '../components/catalog';
import { CompareProductButton } from '../components/session';
import { purposes, recommendProducts, won, type ShoppingPurpose } from '../../lib/shopping';

const budgets = [10000, 30000, 50000, 100000];
type Request = { query: string; budget: number; priorities: ShoppingPurpose[]; note: string };

export default function MdPage() {
  const [query, setQuery] = useState('립밤');
  const [budget, setBudget] = useState('10000');
  const [priorities, setPriorities] = useState<ShoppingPurpose[]>(['보습력']);
  const [note, setNote] = useState('');
  const [request, setRequest] = useState<Request | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const isResult = request !== null;

  useEffect(() => { heading.current?.focus(); }, [isResult]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequest({ query: query.trim(), budget: Number(budget), priorities, note: note.trim() });
  }

  function togglePriority(purpose: ShoppingPurpose) {
    setPriorities((current) => current.includes(purpose) ? current.filter((item) => item !== purpose) : [...current, purpose]);
  }

  if (request) {
    const recommendations = recommendProducts(request.budget, request.query, request.priorities);
    const conditions = [request.query || '전체 샘플', `${won(request.budget)} 이하`, ...request.priorities];
    return <div className="md-screen md-result">
      <button type="button" className="md-back" onClick={() => setRequest(null)}>〈 나의 MD 추천</button>
      <header className="md-heading">
        <h1 ref={heading} tabIndex={-1}>{recommendations.length ? '까꿍! 찾아봤어요.' : '조건에 맞는 상품이 없어요.'}</h1>
        <p>{conditions.join(' · ')}</p>
        <p>{recommendations.length ? '요청한 조건에 맞춰 골라본 샘플 상품이에요.' : '예산을 높이거나 우선 조건을 줄여 다시 찾아보세요.'}</p>
      </header>
      {request.note && <p className="md-memo">내 메모 · {request.note}</p>}
      {recommendations.map(({ product, total, reasons }, index) => <article className="md-pick" key={product.id}>
        <p className="fine">{index === 0 ? 'MD의 첫 번째 추천' : `MD의 ${index + 1}번째 추천`}</p>
        <div className="md-pick-product">
          <ProductImage product={product} />
          <div><p className="fine">{product.brand}</p><h2>{product.name}</h2><p className="fine">{product.option}</p><strong>{won(total)}</strong></div>
        </div>
        <dl className="md-pick-details">
          <div><dt>이 상품을 고른 이유</dt><dd>{reasons.length > 0 ? `${reasons.join(' · ')} / ` : ''}배송비 포함 {won(total)}으로 예산에 맞아요.</dd></div>
          <div><dt>구매 전 확인할 점</dt><dd>{product.option} 옵션이에요. 구매처에서 옵션과 결제 금액을 확인해 주세요.</dd></div>
        </dl>
        <div className="md-pick-actions"><CompareProductButton id={product.id} label="비교함 담기" /><Link href={`/products/${product.id}`} className="button md-dark">가격 비교하기</Link></div>
      </article>)}
      {recommendations.length > 0 && <aside className="md-banner"><div><strong>결제 전에, 까꿍!</strong><p>마음에 드는 상품의 쇼핑몰별 가격과 할인 조건을 확인해 보세요.</p></div></aside>}
      <button type="button" className="button secondary md-wide" onClick={() => setRequest(null)}>조건을 바꿔서 다시 추천받기</button>
    </div>;
  }

  const validBudget = Number.isSafeInteger(Number(budget)) && Number(budget) > 0 && Number(budget) <= 100000000;
  return <div className="md-screen">
    <header className="md-heading"><h1 ref={heading} tabIndex={-1}>나의 MD</h1><p>당신만을 위한 쇼핑 큐레이션</p></header>
    <aside className="md-banner">
      <div><strong>사기 전에, 살짝!</strong><p>고민은 피카바이에게 맡겨주세요.<br />딱 맞는 상품을 찾아볼게요.</p></div>
      <span className="md-mascot" aria-hidden="true"><i /></span>
    </aside>
    <form className="md-request" onSubmit={submit}>
      <div className="md-step">
        <label htmlFor="md-query"><span aria-hidden="true">01</span>무엇을 사려고 하세요?</label>
        <input id="md-query" value={query} maxLength={100} onChange={(event) => setQuery(event.target.value)} placeholder="예: 립밤" />
        <p>구체적인 상품을 정하지 않아도 괜찮아요.</p>
      </div>
      <div className="md-step">
        <label htmlFor="md-budget"><span aria-hidden="true">02</span>예산은 어느 정도인가요?</label>
        <div className="md-budget-input"><input id="md-budget" type="number" inputMode="numeric" min={1} max={100000000} step={1} required value={budget} onChange={(event) => setBudget(event.target.value)} /><span>원 이하</span></div>
        <div className="md-presets">{budgets.map((amount) => <button key={amount} type="button" className="md-choice" aria-pressed={Number(budget) === amount} onClick={() => setBudget(String(amount))}>{amount / 10000}만원</button>)}</div>
      </div>
      <fieldset className="md-step">
        <legend><span aria-hidden="true">03</span>어떤 점이 중요하세요?</legend>
        <p>여러 가지를 선택해도 좋아요.</p>
        <div className="md-priorities">{purposes.map((purpose) => <button key={purpose} type="button" className="md-choice" aria-pressed={priorities.includes(purpose)} onClick={() => togglePriority(purpose)}>{priorities.includes(purpose) && <span aria-hidden="true">✓ </span>}{purpose}</button>)}</div>
      </fieldset>
      <div className="md-step">
        <label htmlFor="md-note"><span aria-hidden="true">04</span>더 알려주고 싶은 것이 있나요?</label>
        <p>선택 사항 · 조건과 함께 참고 메모로 남겨요.</p>
        <textarea id="md-note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} rows={2} placeholder="예: 끈적이지 않고 자기 전에 바르기 좋은 제품이면 좋겠어요." />
      </div>
      <div className="md-brief">
        <h2>나의 쇼핑 의뢰서</h2>
        <dl><div><dt>찾는 상품</dt><dd>{query.trim() || '전체 샘플'}</dd></div><div><dt>최대 예산</dt><dd>{validBudget ? won(Number(budget)) : '예산 입력'}</dd></div><div><dt>우선 조건</dt><dd>{priorities.length ? priorities.join(' · ') : '선택 없음'}</dd></div></dl>
      </div>
      <button className="button md-dark md-wide" type="submit" disabled={!validBudget}>나의 MD에게 부탁하기 <span aria-hidden="true">→</span></button>
    </form>
    <p className="md-footer">필요한 것만, 당신에게 맞는 것으로.</p>
  </div>;
}
