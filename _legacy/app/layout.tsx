import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ShoppingSession } from './components/session';
import { Navigation } from './components/navigation';
import { RoutePeek } from './components/peek';
import './globals.css';

export const metadata: Metadata = {
  title: 'peekabuy! · 피카바이',
  description: '사기 전에, 살짝! 결제 전에, 까꿍! 나의 개인 쇼핑 MD 피카바이',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body>
    <ShoppingSession>
      <header className="masthead"><Link href="/" className="wordmark" aria-label="피카바이 홈">peekabuy<span>!</span></Link><span className="sample-tag">샘플 데이터</span></header>
      <main className="main">{children}</main>
      <Navigation />
      <RoutePeek />
    </ShoppingSession>
  </body></html>;
}
