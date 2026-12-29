'use client';

import { useState, useTransition } from 'react';
import { sendFeedback } from './actions';

export function Feedback({ kind }: { kind: string }) {
  const [trusted, setTrusted] = useState<boolean | null>(null);
  const [comment, setComment] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (sent) return <section className="card beta-feedback"><p role="status">고마워요. 다음 추천에 참고할게요.</p></section>;

  const send = () => start(async () => {
    const problem = await sendFeedback(kind, trusted!, comment).catch(() => '연결이 끊겼어요. 다시 보내 주세요.');
    setError(problem);
    setSent(!problem);
  });

  return (
    <section className="card beta-feedback">
      <h2 className="market-title">이 이유가 믿음이 가나요?</h2>
      <div className="beta-answers">
        {[true, false].map(answer => (
          <button key={String(answer)} type="button" aria-pressed={trusted === answer} onClick={() => setTrusted(answer)}>
            {answer ? '네' : '아니요'}
          </button>
        ))}
      </div>
      {trusted !== null && (
        <>
          <label>
            <span>{trusted ? '어떤 점이 좋았나요?' : '무엇이 부족했나요?'} (선택)</span>
            <textarea rows={3} maxLength={300} value={comment} onChange={event => setComment(event.target.value)} placeholder="이름이나 연락처는 적지 마세요." />
          </label>
          <button type="button" className="buy buy-wide" disabled={pending} onClick={send}>{pending ? '보내는 중…' : '보내기'}</button>
        </>
      )}
      {error && <p className="admin-error" role="alert">{error}</p>}
    </section>
  );
}
