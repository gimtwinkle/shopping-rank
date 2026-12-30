'use client';

import { useActionState } from 'react';
import { CATEGORIES } from '@/lib/categories';
import { feature, login } from './actions';

export function LoginForm() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <section className="card admin">
      <h1 className="market-title">관리자 로그인</h1>
      <form action={action}>
        <label>
          비밀번호
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="buy buy-wide" disabled={pending}>{pending ? '확인하는 중…' : '로그인'}</button>
      </form>
      {error && <p className="admin-error" role="alert">{error}</p>}
    </section>
  );
}

type Chosen = { id: string; query: string; link: string; category?: number; word?: string };

/** Without an `id` the product wasn't found on Coupang, so its name is typed and its shared link used as is. */
export function FeatureForm({ id, query, link, category, word }: Chosen) {
  const [error, action, pending] = useActionState(feature, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="link" value={link} />
      {id ? <input type="hidden" name="query" value={query} /> : (
        <label>상품 이름<input name="query" defaultValue={query} maxLength={100} required /></label>
      )}
      <label>
        카테고리
        <select name="category" defaultValue={category ?? ''} required>
          <option value="" disabled>골라 주세요</option>
          {CATEGORIES.map(({ id: value, name }) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
      <label>검색어 (비우면 카테고리 대표)<input name="word" defaultValue={word} maxLength={30} placeholder="예: 립밤" /></label>
      <label>추천 이유 한 줄 (비우면 순위와 가격으로 자동)<input name="reason" maxLength={60} placeholder="예: 끈적이지 않아 낮에 바르기 좋아요" /></label>
      <label>써본 느낌 (써봤을 때만)<textarea name="comment" rows={2} maxLength={200} /></label>
      <button className="buy" disabled={pending}>{pending ? '등록하는 중…' : '피카바이픽으로 등록'}</button>
      {error && <p className="admin-error" role="alert">{error}</p>}
    </form>
  );
}
