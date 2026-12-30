'use client';

import Link, { useLinkStatus } from 'next/link';

/** Present while its tab loads; the styles fade the list below meanwhile. */
function Waiting() {
  return useLinkStatus().pending && <span className="tab-waiting" />;
}

/** `params` is the search or category both tabs show. */
export function ChannelTabs({ params, current }: { params: { q: string } | { c: number }; current: 'naver' | 'coupang' }) {
  return (
    <nav id="channel-best" className="channel-tabs" aria-label="채널">
      <Link href={{ pathname: '/', query: params }} aria-current={current === 'coupang' ? 'page' : undefined} prefetch={false} scroll={false}>쿠팡<Waiting /></Link>
      <Link href={{ pathname: '/', query: { ...params, channel: 'naver' } }} aria-current={current === 'naver' ? 'page' : undefined} prefetch={false} scroll={false}>네이버<Waiting /></Link>
    </nav>
  );
}
