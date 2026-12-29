import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { bindings } from './cloudflare';

// One person runs the site, so a password kept as a Worker secret is the whole account.
const COOKIE = 'peekabuy-admin';
const DAYS = 180;
const MIN_LENGTH = 12;

/** Null, which keeps everyone out, unless a long enough password is set. */
function password() {
  const value = process.env.ADMIN_PASSWORD?.trim();
  return value && value.length >= MIN_LENGTH ? value : null;
}

const sign = (key: string, text: string) => createHmac('sha256', key).update(text).digest();
const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

/** Changing the password ends every session, as it signs them. */
export async function isAdmin() {
  const key = password();
  const [expires, signature] = (await cookies()).get(COOKIE)?.value.split('.') ?? [];
  if (!key || !expires || !signature || !(Number(expires) > Date.now())) return false;
  return same(Buffer.from(signature, 'hex'), sign(key, `session:${expires}`));
}

/** Returns what went wrong, or null once signed in. */
export async function signIn(input: string) {
  const key = password();
  if (!key) return `관리자 비밀번호가 아직 설정되지 않았어요. (ADMIN_PASSWORD, ${MIN_LENGTH}자 이상)`;
  const { LOGIN_LIMIT } = await bindings();
  const ip = (await headers()).get('cf-connecting-ip') ?? 'local';
  if (!(await LOGIN_LIMIT.limit({ key: ip })).success) return '너무 많이 시도했어요. 1분 뒤에 다시 해 주세요.';
  if (!same(sign(key, `password:${input.trim()}`), sign(key, `password:${key}`))) return '비밀번호가 맞지 않아요.';

  const expires = String(Date.now() + DAYS * 86_400_000);
  (await cookies()).set(COOKIE, `${expires}.${sign(key, `session:${expires}`).toString('hex')}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', // Opening the site from a phone's share menu must stay signed in.
    maxAge: DAYS * 86_400,
  });
  return null;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}
