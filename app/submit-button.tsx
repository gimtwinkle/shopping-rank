'use client';

import { useFormStatus } from 'react-dom';

export function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-label={pending ? '찾는 중' : '검색'}>
      {pending ? '…' : (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
      )}
    </button>
  );
}
