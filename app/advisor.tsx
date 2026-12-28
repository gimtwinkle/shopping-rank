'use client';

import { useRef, useState, type FormEvent } from 'react';
import {
  PICK_SLOTS,
  SLOT_LABEL,
  VERDICT_LABEL,
  type Answer,
  type AskEvent,
  type AskRequest,
  type Pick,
  type PickSlot,
  type Verdict,
} from '@/lib/judge/types';

const EXAMPLES = ['핸드크림', '노트북', '코바늘', '칫솔', '러닝화', '여행용 칫솔'];

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

type Search = { query: string; source: 'web' | 'coupang' };

type State =
  | { status: 'idle' }
  | { status: 'loading'; searches: Search[] }
  | { status: 'done'; verdict: Verdict }
  | { status: 'error'; message: string };

export function Advisor() {
  const [question, setQuestion] = useState('');
  const [context, setContext] = useState('');
  const [state, setState] = useState<State>({ status: 'idle' });
  const [asked, setAsked] = useState<AskRequest | null>(null);
  const abort = useRef<AbortController | null>(null);

  async function ask(request: AskRequest) {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setAsked(request);
    setState({ status: 'loading', searches: [] });

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.message ?? '잠깐 문제가 생겼어요.');
      }

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = '';
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as AskEvent;
          if (event.type === 'search') {
            setState(s => (s.status === 'loading' ? { ...s, searches: [...s.searches, { query: event.query, source: event.source }] } : s));
          } else if (event.type === 'result') {
            finished = true;
            setState({ status: 'done', verdict: event.verdict });
          } else {
            finished = true;
            setState({ status: 'error', message: event.message });
          }
        }
      }
      if (!finished) throw new Error('응답이 중간에 끊겼어요. 다시 시도해 주세요.');
    } catch (error) {
      if (controller.signal.aborted) return;
      setState({ status: 'error', message: error instanceof Error ? error.message : '잠깐 문제가 생겼어요.' });
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const q = question.trim();
    if (q) ask({ question: q, context: context.trim() || undefined });
  }

  function reset() {
    abort.current?.abort();
    setState({ status: 'idle' });
    setAsked(null);
    setQuestion('');
    setContext('');
  }

  const busy = state.status === 'loading';

  return (
    <div className="advisor">
      <section className="hero">
        <p className="eyebrow">살까 말까, 얼마짜리를 살까</p>
        <h1>뭐 사려고?</h1>
        <p className="lede">제일 좋은 거 말고, 네가 여기에 돈을 얼마나 써야 하는지 알려줄게.</p>

        <form className="ask" onSubmit={submit}>
          <label className="field">
            <span className="sr-only">살 물건</span>
            <input
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="예: 핸드크림, 노트북, 코바늘"
              maxLength={200}
              disabled={busy}
              autoFocus
            />
          </label>
          <label className="field field-sub">
            <span className="sr-only">상황이나 예산 (선택)</span>
            <input
              value={context}
              onChange={e => setContext(e.target.value)}
              placeholder="상황·예산 (선택) 예: 처음 해봄, 10만 원 이하"
              maxLength={300}
              disabled={busy}
            />
          </label>
          <button type="submit" disabled={busy || !question.trim()}>
            {busy ? '알아보는 중…' : '물어보기'}
          </button>
        </form>

        {state.status === 'idle' && (
          <div className="examples" aria-label="예시">
            {EXAMPLES.map(example => (
              <button key={example} type="button" onClick={() => ask({ question: example })}>
                {example}
              </button>
            ))}
          </div>
        )}
      </section>

      <section aria-live="polite">
        {state.status === 'loading' && <Loading searches={state.searches} />}
        {state.status === 'error' && (
          <div className="card error">
            <p>{state.message}</p>
            {asked && <button onClick={() => ask(asked)}>다시 시도</button>}
          </div>
        )}
        {state.status === 'done' && asked && (
          <Result
            verdict={state.verdict}
            question={asked.question}
            onAnswer={answers => ask({ ...asked, answers: [...(asked.answers ?? []), ...answers] })}
            onReset={reset}
          />
        )}
      </section>
    </div>
  );
}

function Loading({ searches }: { searches: Search[] }) {
  return (
    <div className="card loading">
      <p className="loading-title">
        <span className="dot" aria-hidden /> 요즘 가격이랑 제품 알아보는 중…
      </p>
      {searches.length > 0 && (
        <ul className="searches">
          {searches.map((s, i) => (
            <li key={i}>{s.source === 'coupang' ? '쿠팡에서' : '웹에서'} “{s.query}” 찾는 중</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Result({
  verdict,
  question,
  onAnswer,
  onReset,
}: {
  verdict: Verdict;
  question: string;
  onAnswer: (answers: Answer[]) => void;
  onReset: () => void;
}) {
  const slots = PICK_SLOTS.filter(slot => verdict.picks[slot]);
  const asking = verdict.follow_up_questions.length > 0 && slots.length === 0;

  return (
    <article className={`card result verdict-${verdict.verdict}`}>
      <p className="result-q">{question}</p>
      <span className="badge">{VERDICT_LABEL[verdict.verdict]}</span>
      <h2 className="one-liner">{verdict.one_liner}</h2>

      {verdict.reasons.length > 0 && (
        <ul className="reasons">
          {verdict.reasons.map((reason, i) => (
            <li key={i}>{reason}</li>
          ))}
        </ul>
      )}

      {slots.length > 0 && (
        <div className="picks">
          {slots.map(slot => (
            <PickCard key={slot} slot={slot} pick={verdict.picks[slot]!} recommended={verdict.recommended === slot} />
          ))}
        </div>
      )}

      {verdict.cost_per_year && (
        <div className="per-year">
          <p className="per-year-title">1년에 실제로 드는 돈</p>
          <div className="per-year-row">
            <div>
              <span>추천</span>
              <strong>약 {won(verdict.cost_per_year.this)}</strong>
            </div>
            <div>
              <span>다른 픽</span>
              <strong>약 {won(verdict.cost_per_year.alternative)}</strong>
            </div>
          </div>
          {verdict.cost_per_year.note && <p className="per-year-note">{verdict.cost_per_year.note}</p>}
        </div>
      )}

      {slots.some(slot => verdict.picks[slot]?.coupang) && (
        <p className="disclosure">
          이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 추천은 수수료와 상관없이 판단해요.
        </p>
      )}

      {asking && <FollowUp questions={verdict.follow_up_questions} onSubmit={onAnswer} />}

      <div className="result-footer">
        <p>가격은 확인한 시점 기준이에요. 구매 전에 판매처에서 한 번 더 확인해 주세요.</p>
        <button onClick={onReset}>다른 거 물어보기</button>
      </div>
    </article>
  );
}

function PickCard({ slot, pick, recommended }: { slot: PickSlot; pick: Pick; recommended: boolean }) {
  const offer = pick.coupang;
  const price = offer?.price ?? pick.price;
  return (
    <div className={recommended ? 'pick pick-recommended' : 'pick'}>
      <div className="pick-head">
        <span className="pick-slot">{SLOT_LABEL[slot]}</span>
        {recommended && <span className="pick-buy">이거 사</span>}
      </div>
      {offer?.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="pick-image" src={offer.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" />
      )}
      <h3>{pick.name}</h3>
      <p className="pick-price">
        {price != null ? won(price) : '가격 미확인'}
        {offer && <span className="pick-store">{offer.rocket ? '쿠팡 · 로켓배송' : '쿠팡'}</span>}
      </p>
      <p className="pick-why">{pick.why}</p>
      {offer ? (
        <a className="pick-coupang" href={offer.url} target="_blank" rel="noopener noreferrer nofollow sponsored">
          쿠팡에서 보기 ↗
        </a>
      ) : pick.source_url && /^https?:\/\//.test(pick.source_url) && (
        <a href={pick.source_url} target="_blank" rel="noopener noreferrer nofollow">
          가격 확인한 곳 ↗
        </a>
      )}
    </div>
  );
}

function FollowUp({ questions, onSubmit }: { questions: string[]; onSubmit: (answers: Answer[]) => void }) {
  const [values, setValues] = useState<string[]>(() => questions.map(() => ''));
  const filled = values.some(v => v.trim());

  return (
    <form
      className="follow-up"
      onSubmit={e => {
        e.preventDefault();
        onSubmit(
          questions
            .map((question, i) => ({ question, answer: values[i].trim() }))
            .filter(a => a.answer),
        );
      }}
    >
      <p className="follow-up-title">고르기 전에 이것만 알려줘</p>
      {questions.map((q, i) => (
        <label key={i} className="follow-up-item">
          <span>{q}</span>
          <input
            value={values[i]}
            maxLength={300}
            onChange={e => setValues(v => v.map((old, j) => (j === i ? e.target.value : old)))}
          />
        </label>
      ))}
      <button type="submit" disabled={!filled}>
        답하고 추천받기
      </button>
    </form>
  );
}
