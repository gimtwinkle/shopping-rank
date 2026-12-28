'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { HomeWatchlist } from './home-watchlist';
import { Peek } from './peek';
import { useShoppingSession } from './session';

export const welcomeKey = 'peekabuy-started-v1';

export function GuestHome() {
  const { openLogin } = useShoppingSession();
  const [started, setStarted] = useState(false);
  const [showPeek, setShowPeek] = useState(false);
  const focusOnStart = useRef(false);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try { setStarted(localStorage.getItem(welcomeKey) === 'yes'); } catch { /* The start button works without storage. */ }
  }, []);

  useEffect(() => {
    if (started && focusOnStart.current) {
      focusOnStart.current = false;
      search.current?.focus();
    }
  }, [started]);

  function start() {
    try { localStorage.setItem(welcomeKey, 'yes'); } catch { /* Continue in memory. */ }
    focusOnStart.current = true;
    setShowPeek(true);
    setStarted(true);
  }

  if (!started) return <section className="peek-home welcome-screen" aria-labelledby="welcome-title">
    <div className="welcome-copy">
      <h1 id="welcome-title">사기 전에, 살짝!<br />결제 전에, 까꿍!</h1>
      <div className="welcome-illustration" aria-hidden="true"><span><i /></span></div>
      <p>나만의 쇼핑 MD</p>
    </div>
    <button type="button" className="button md-dark" onClick={start}>시작하기</button>
    <p className="welcome-login">이미 계정이 있나요? <button type="button" onClick={openLogin}>로그인</button></p>
  </section>;

  return <div className="peek-home guest-search-home">
    {showPeek && <Peek />}
    <section className="peek-intro">
      <h1>오늘은<br />무엇을 살까요?</h1>
      <form action="/search" className="peek-search">
        <span className="peek-search-icon" aria-hidden="true" />
        <input ref={search} name="q" type="search" maxLength={100} aria-label="찾고 싶은 상품" placeholder="내가 지금 사려는 이거" required />
        <button type="submit" aria-label="검색">→</button>
      </form>
    </section>
    <HomeWatchlist />
    <Link href="/md" className="peek-md">피카바이에게 물어보기 <span aria-hidden="true">↗</span></Link>
    <footer className="peek-footer"><p>필요한 것만, 더 현명하게.</p><strong>peekabuy!</strong></footer>
  </div>;
}
