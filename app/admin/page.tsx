import type { Metadata } from 'next';
import { isAdmin } from '@/lib/server/admin';
import { listFeatured, MAX_PICKS, type Featured } from '@/lib/server/featured';
import { listPicks, type GroupedPick } from '@/lib/server/picks';
import { logout, remove, removeFeatured, reorder, reorderFeatured } from './actions';
import { LoginForm } from './forms';
import { PickSorter } from './pick-sorter';

export const metadata: Metadata = { title: '피카바이 관리' };

const DONE: Record<string, string> = {
  featured: '피카바이픽으로 등록했어요. 순위는 끌어서 바꿀 수 있어요.',
};

export default async function Admin({ searchParams }: { searchParams: Promise<{ done?: string | string[] }> }) {
  if (!(await isAdmin())) return <LoginForm />;
  const { done } = await searchParams;
  const places = new Map<string, Featured[]>();
  for (const pick of await listFeatured()) places.set(pick.place, [...(places.get(pick.place) ?? []), pick]);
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
        <h2 className="market-title">내가 고른 피카바이픽</h2>
        <p className="market-note">{places.size ? `검색어마다 ${MAX_PICKS}위까지 검색 결과 맨 위에 나와요. 오른쪽 손잡이(≡)를 잡고 끌어 옮기면 순위가 바로 바뀌어요.` : '아직 없어요. 위에 공유한 내용을 붙여 넣고 상품을 찾은 뒤 ‘피카바이픽으로 등록’을 누르세요.'}</p>
        {[...places].map(([place, picks]) => (
          <PickSorter
            // Rows added since start a new list.
            key={picks.map(({ key }) => key).join()}
            group={place === picks[0].category ? `${place} 대표` : `${picks[0].category} > ${place}`}
            initial={picks.map(({ key, query, comment }) => ({ id: String(key), query: comment ? `${query} (써봤어요: ${comment})` : query }))}
            reorder={reorderFeatured.bind(null, place)}
            remove={removeFeatured}
          />
        ))}
      </section>
      {groups.size > 0 && (
        <section className="card admin">
          <h2 className="market-title">예전 추천 순위</h2>
          <p className="market-note">피카바이픽 순위가 생기기 전에 등록한 상품이에요. 직접 고른 피카바이픽이 없는 뷰티 종류에서만 3위까지 나와요.</p>
          {[...groups].map(([group, picks]) => <PickSorter key={group} group={group} initial={picks} reorder={reorder.bind(null, picks[0].category)} remove={remove} />)}
        </section>
      )}
      <form action={logout}><button className="market-link">로그아웃</button></form>
    </>
  );
}
