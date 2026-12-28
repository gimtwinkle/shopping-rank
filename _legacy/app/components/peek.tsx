'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import styles from './peek.module.css';

export function RoutePeek() {
  const path = usePathname();
  const [initialPath, setInitialPath] = useState(path);
  if (initialPath && initialPath !== path) setInitialPath('');
  return initialPath === '/' ? null : <Peek key={path} />;
}

export function Peek() {
  const [done, setDone] = useState(false);
  if (done) return null;
  return <div className={styles.screen} aria-hidden="true" onAnimationEnd={event => {
    if (event.target === event.currentTarget) setDone(true);
  }}>
    <span className={styles.brand}>PEEKABUY!</span>
    <svg width="96" height="78" viewBox="0 0 96 78" fill="#efb56f">
      <g className={styles.bear}>
        <circle cx="25" cy="30" r="12"/><circle cx="71" cy="30" r="12"/>
        <circle cx="25" cy="30" r="7" fill="#e99468"/><circle cx="71" cy="30" r="7" fill="#e99468"/>
        <rect x="14" y="26" width="68" height="63" rx="31" fill="#f9ce93"/>
        <g fill="#f19f86"><circle cx="24" cy="60" r="6"/><circle cx="72" cy="60" r="6"/></g>
        <g className={styles.eyes} fill="#523827">
          <ellipse cx="35" cy="49" rx="4.6" ry="6"/><ellipse cx="61" cy="49" rx="4.6" ry="6"/>
        </g>
        <ellipse cx="48" cy="61" rx="12" ry="9" fill="#fff4df"/>
        <ellipse cx="48" cy="57" rx="5" ry="3.5" fill="#523827"/>
        <path d="M43 63Q48 69 53 63" fill="none" stroke="#523827" strokeWidth="2" strokeLinecap="round"/>
      </g>
      <path d="M7 77H89" stroke="#db8841" strokeWidth="2" strokeLinecap="round"/>
    </svg>
    <strong>살짝 알아보고 있어요!</strong>
    <span className={styles.hint}>어디서 사는 게 가장 좋을까요?</span>
    <div className={styles.stores}>
      <span>네이버</span><span>G마켓</span>
    </div>
  </div>;
}
