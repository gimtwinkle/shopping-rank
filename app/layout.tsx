import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { RegisterServiceWorker } from './register-sw';
import './globals.css';

export const metadata: Metadata = {
  title: 'peekabuy! · 피카바이',
  description: '살 물건을 입력하면 쿠팡과 네이버 쇼핑의 인기 제품을 알려줘요.',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: '피카바이', statusBarStyle: 'default' },
};

export const viewport: Viewport = { themeColor: '#FFFFFF' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <div className="launch-screen" aria-hidden="true">
          <img src="/splash.webp" alt="" fetchPriority="high" width="852" height="1846" />
        </div>
        <header className="masthead">
          <Link href="/" className="wordmark" aria-label="피카바이 홈">
            <img src="/peekabuy-logo.png" width="180" height="60" alt="피카바이" />
          </Link>
        </header>
        <main className="main">{children}</main>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
