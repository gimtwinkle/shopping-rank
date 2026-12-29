'use server';

import { redirect } from 'next/navigation';
import { isAdmin, signIn, signOut } from '@/lib/server/admin';
import { addPick, deletePick, orderPicks } from '@/lib/server/picks';
import { coupangTop } from '@/lib/server/popular';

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

export async function register(_: string | null, form: FormData) {
  if (!(await isAdmin())) return SIGNED_OUT;
  const id = String(form.get('id') ?? '');
  const query = String(form.get('query') ?? '').trim().slice(0, 100);
  const { products, error } = await coupangTop(query);
  const product = products.find(p => p.id === id);
  if (!product) return error ?? '쿠팡에서 이 상품을 다시 찾지 못했어요. 이름을 바꿔 다시 찾아 주세요.';
  let added: boolean;
  try {
    added = await addPick({ id, query, category: product.category ?? '기타' });
  } catch (cause) {
    console.error('[picks]', cause);
    return FAILED;
  }
  redirect(`/admin?done=${added ? 'added' : 'exists'}`);
}

/** Both return what went wrong, or null. */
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
