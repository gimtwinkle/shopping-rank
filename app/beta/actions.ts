'use server';

import { headers } from 'next/headers';
import { saveFeedback } from '@/lib/server/beta-picks';
import { bindings } from '@/lib/server/cloudflare';

/** Returns what went wrong, or null once saved. Anyone can call this, so nothing in it is trusted. */
export async function sendFeedback(trusted: boolean, comment: string) {
  if (typeof trusted !== 'boolean' || typeof comment !== 'string') return '네 또는 아니요를 골라 주세요.';
  try {
    const { FEEDBACK_LIMIT } = await bindings();
    // The address only counts attempts within a minute; it is never stored.
    const ip = (await headers()).get('cf-connecting-ip') ?? 'local';
    if (!(await FEEDBACK_LIMIT.limit({ key: ip })).success) return '너무 자주 보냈어요. 1분 뒤에 다시 해 주세요.';
    await saveFeedback(trusted, comment.trim().slice(0, 300));
    return null;
  } catch (cause) {
    console.error('[feedback]', cause);
    return '저장하지 못했어요. 잠시 후 다시 해 주세요.';
  }
}
