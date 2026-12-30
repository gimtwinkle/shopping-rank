'use client';

import { useEffect } from 'react';
import { THEME_KEY } from './theme-script';

const COLORS = { light: '#FFFFFF', dark: '#161514' };

function show(theme: 'light' | 'dark') {
  document.documentElement.dataset.theme = theme;
  // Colours the phone's status bar.
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.setAttribute('content', COLORS[theme]);
}

function chosen() {
  try {
    const theme = localStorage.getItem(THEME_KEY);
    return theme === 'light' || theme === 'dark' ? theme : null;
  } catch {
    return null; // Storage can be blocked; the button still works for this visit.
  }
}

export function ThemeButton() {
  useEffect(() => {
    const device = matchMedia('(prefers-color-scheme: dark)');
    const follow = () => show(chosen() ?? (device.matches ? 'dark' : 'light'));
    follow();
    device.addEventListener('change', follow);
    return () => device.removeEventListener('change', follow);
  }, []);

  const change = () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    show(theme);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  };

  return (
    <button type="button" className="theme-button" onClick={change} aria-label="밝은 화면과 어두운 화면 바꾸기">
      <svg className="on-light" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" /></svg>
      <svg className="on-dark" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" /></svg>
    </button>
  );
}
