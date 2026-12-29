'use client';

import { useActionState } from 'react';
import { login, register } from './actions';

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

export function RegisterButton({ id, query }: { id: string; query: string }) {
  const [error, action, pending] = useActionState(register, null);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="query" value={query} />
      <button className="buy" disabled={pending}>{pending ? '등록하는 중…' : '이 상품 등록'}</button>
      {error && <p className="admin-error" role="alert">{error}</p>}
    </form>
  );
}
