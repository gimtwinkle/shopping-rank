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

export const viewport: Viewport = { themeColor: '#f7f6ef' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="masthead">
          <Link href="/" className="wordmark" aria-label="피카바이 홈">
            peekabuy<span>!</span>
          </Link>
        </header>
        <main className="main">{children}</main>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
