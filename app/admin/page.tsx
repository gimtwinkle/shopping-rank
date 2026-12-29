import type { Metadata } from 'next';
import { isAdmin } from '@/lib/server/admin';
import { listPicks, type GroupedPick } from '@/lib/server/picks';
import { logout } from './actions';
import { LoginForm } from './forms';
import { PickSorter } from './pick-sorter';

export const metadata: Metadata = { title: '피카바이 관리' };

const DONE: Record<string, string> = {
  added: '등록했어요. 그 분류의 맨 아래에 들어갔어요.',
  exists: '이미 등록된 상품이에요.',
};

export default async function Admin({ searchParams }: { searchParams: Promise<{ done?: string | string[] }> }) {
  if (!(await isAdmin())) return <LoginForm />;
  const { done } = await searchParams;
  const groups = new Map<string, GroupedPick[]>();
  for (const pick of await listPicks()) groups.set(pick.group, [...(groups.get(pick.group) ?? []), pick]);

  return (
    <>
      {typeof done === 'string' && DONE[done] && <p className="how" role="status">{DONE[done]}</p>}
      <section className="card admin">
        <h1 className="market-title">상품 등록</h1>
        <p className="market-note">쿠팡 공유하기로 복사한 내용이나 상품 이름을 붙여 넣으세요.</p>
        <form action="/admin/add">
          <textarea name="text" rows={3} maxLength={1000} aria-label="쿠팡에서 공유한 내용" required />
          <button className="buy buy-wide">상품 찾기</button>
        </form>
      </section>
      <section className="card admin">
        <h2 className="market-title">순위 바꾸기</h2>
        <p className="market-note">{groups.size ? '오른쪽 손잡이(≡)를 잡고 끌어 옮기면 바로 저장돼요. 뷰티 상품은 종류를 검색하면 3위까지 추천에 나와요. 토너·세럼·크림처럼 피카바이픽이 있는 종류는 고른 상품 하나만 보여줘서 이 순위가 나오지 않아요.' : '아직 등록한 상품이 없어요.'}</p>
        {[...groups].map(([group, picks]) => <PickSorter key={group} group={group} category={picks[0].category} initial={picks} />)}
      </section>
      <form action={logout}><button className="market-link">로그아웃</button></form>
    </>
  );
}
