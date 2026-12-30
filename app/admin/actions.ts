'use server';

import { redirect } from 'next/navigation';
import { CATEGORIES } from '@/lib/categories';
import { isAdmin, signIn, signOut } from '@/lib/server/admin';
import { addFeatured, deleteFeatured, MAX_PICKS, orderFeatured, placeOf } from '@/lib/server/featured';
import { deletePick, orderPicks } from '@/lib/server/picks';
import { coupangLink } from '@/lib/shared-product';

// Anyone can call these directly, so each one checks for itself who is asking.
const SIGNED_OUT = '로그인이 풀렸어요. 새로고침해서 다시 로그인해 주세요.';
const FAILED = '저장하지 못했어요. 잠시 후 다시 해 주세요.';

export async function login(_: string | null, form: FormData) {
  return signIn(String(form.get('password') ?? ''));
}

export async function logout() {
  await signOut();
  redirect('/admin');
}

/** Adds a 피카바이픽 to a kind, or to the whole category when no kind is given. */
export async function feature(_: string | null, form: FormData) {
  if (!(await isAdmin())) return SIGNED_OUT;
  const field = (name: string, length: number) => String(form.get(name) ?? '').trim().slice(0, length);
  const category = CATEGORIES.find(({ id }) => String(id) === field('category', 10));
  const id = field('id', 20);
  const link = coupangLink(field('link', 500)) ?? '';
  const query = field('query', 100);
  if (!category) return '카테고리를 골라 주세요.';
  if (!query) return '상품 이름을 입력해 주세요.';
  if (id ? !/^\d+$/.test(id) : !link) return '쿠팡 상품 링크가 없어요. 공유한 내용을 다시 붙여 넣어 주세요.';
  const place = placeOf(field('word', 30)) || category.name;
  let added: boolean;
  try {
    added = await addFeatured({ place, category: category.name, id, query, link, reason: field('reason', 60), comment: field('comment', 200) });
  } catch (cause) {
    console.error('[featured]', cause);
    return FAILED;
  }
  if (!added) return `“${place}” 피카바이픽은 이미 ${MAX_PICKS}위까지 찼어요. 관리 화면에서 하나를 빼고 다시 등록해 주세요.`;
  redirect('/admin?done=featured');
}

export async function reorderFeatured(place: string, keys: string[]) {
  if (!(await isAdmin())) return SIGNED_OUT;
  if (typeof place !== 'string' || !Array.isArray(keys) || !keys.length || keys.length > MAX_PICKS) return FAILED;
  return attempt(() => orderFeatured(place, keys.map(Number)));
}

export async function removeFeatured(key: string) {
  if (!(await isAdmin())) return SIGNED_OUT;
  return attempt(() => deleteFeatured(Number(key)));
}

/** These return what went wrong, or null. */
export async function reorder(category: string, ids: string[]) {
  if (!(await isAdmin())) return SIGNED_OUT;
  if (typeof category !== 'string' || !Array.isArray(ids) || !ids.length || ids.length > 500) return FAILED;
  return attempt(() => orderPicks(category, ids.map(String)));
}

export async function remove(id: string) {
  if (!(await isAdmin())) return SIGNED_OUT;
  return attempt(() => deletePick(String(id)));
}

async function attempt(save: () => Promise<void>) {
  try {
    await save();
    return null;
  } catch (cause) {
    console.error('[picks]', cause);
    return FAILED;
  }
}
