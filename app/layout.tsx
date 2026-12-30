import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { RegisterServiceWorker } from './register-sw';
import { ThemeButton } from './theme-button';
import { THEME_SCRIPT } from './theme-script';
import './globals.css';

export const metadata: Metadata = {
  title: 'peekabuy! · 피카바이',
  description: '살 물건을 입력하면 쿠팡과 네이버 쇼핑의 인기 제품을 알려줘요.',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: '피카바이', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#161514' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script adds data-theme before React takes over.
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <div className="launch-screen" aria-hidden="true">
          <img src="/splash.svg" alt="" fetchPriority="high" width="852" height="1846" />
        </div>
        <header className="masthead">
          <Link href="/" className="wordmark" aria-label="피카바이 홈">
            <img className="on-light" src="/peekabuy-logo.png" width="180" height="60" alt="피카바이" />
            <img className="on-dark" src="/peekabuy-logo-dark.png" width="180" height="60" alt="피카바이" loading="lazy" />
          </Link>
          <ThemeButton />
        </header>
        <main className="main">{children}</main>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
