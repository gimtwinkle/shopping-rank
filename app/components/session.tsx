'use client';

import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { products } from '../../fixtures/lip-balms';
import { AccountPreview } from './account-preview';

type ProductList = 'compare' | 'saved';
type Selection = Record<ProductList, string[]> & { recent: string[] };
const storageKey = 'personal-md-selection-v1';
const initialSelection: Selection = { compare: [], saved: [], recent: [] };
const Session = createContext<{
  selection: Selection;
  toggle: (list: ProductList, id: string) => void;
  toggleSaved: (id: string) => void;
  openLogin: () => void;
  rememberSearch: (query: string) => void;
  removeSearch: (query: string) => void;
} | null>(null);

function readIds(value: unknown) {
  return Array.isArray(value)
    ? [...new Set(value.filter((id): id is string => products.some((product) => product.id === id)))]
    : [];
}

export function ShoppingSession({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState(initialSelection);
  const [ready, setReady] = useState(false);
  const [accountMode, setAccountMode] = useState<'login' | 'save' | null>(null);

  useEffect(() => {
    try {
      const parsed = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
      const recent = Array.isArray(parsed?.recent)
        ? [...new Set<string>(parsed.recent.filter((query: unknown): query is string => typeof query === 'string' && query.trim().length > 0 && query.length <= 100))].slice(0, 5)
        : [];
      setSelection((current) => ({ compare: readIds(parsed?.compare).slice(0, 3), saved: readIds(parsed?.saved), recent: [...new Set([...current.recent, ...recent])].slice(0, 5) }));
    } catch {
      // The current in-memory selection still works without storage.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify(selection)); } catch { /* In-memory selection remains available. */ }
  }, [ready, selection]);

  function toggle(list: ProductList, id: string) {
    setSelection((current) => {
      const ids = current[list];
      if (ids.includes(id)) return { ...current, [list]: ids.filter((value) => value !== id) };
      if (list === 'compare' && ids.length >= 3) return current;
      return { ...current, [list]: [...ids, id] };
    });
  }

  const rememberSearch = useCallback((query: string) => {
    setSelection((current) => current.recent[0] === query ? current : { ...current, recent: [query, ...current.recent.filter((item) => item !== query)].slice(0, 5) });
  }, []);

  function removeSearch(query: string) {
    setSelection((current) => ({ ...current, recent: current.recent.filter((item) => item !== query) }));
  }

  function toggleSaved(id: string) {
    if (!selection.saved.includes(id)) setAccountMode('save');
    toggle('saved', id);
  }

  return <Session.Provider value={{ selection, toggle, toggleSaved, openLogin: () => setAccountMode('login'), rememberSearch, removeSearch }}>
    {children}
    {accountMode && <AccountPreview mode={accountMode} onClose={() => setAccountMode(null)} />}
  </Session.Provider>;
}

export function useShoppingSession() {
  const session = useContext(Session);
  if (!session) throw new Error('ShoppingSession is required');
  return session;
}

export function RememberSearch({ query }: { query: string }) {
  const { rememberSearch } = useShoppingSession();
  useEffect(() => { if (query) rememberSearch(query); }, [query, rememberSearch]);
  return null;
}

export function ProductActions({ id }: { id: string }) {
  const { selection, toggleSaved } = useShoppingSession();
  const saved = selection.saved.includes(id);
  return (
    <div className="actions">
      <CompareProductButton id={id} />
      <button type="button" className="button quiet" aria-pressed={saved} onClick={() => toggleSaved(id)}>
        {saved ? '♥ 찜 해제' : '♡ 찜하기'}
      </button>
    </div>
  );
}

export function CompareProductButton({ id, label = '비교함 추가' }: { id: string; label?: string }) {
  const { selection, toggle } = useShoppingSession();
  const comparing = selection.compare.includes(id);
  const full = !comparing && selection.compare.length >= 3;
  return <button type="button" className="button secondary" aria-pressed={comparing} disabled={full} onClick={() => toggle('compare', id)}>
    {comparing ? '비교함에서 빼기' : full ? '비교함 가득 참' : label}
  </button>;
}

export function RankingSaveButton({ id, name }: { id: string; name: string }) {
  const { selection, toggleSaved } = useShoppingSession();
  const saved = selection.saved.includes(id);
  return <button
    type="button"
    className="ranking-save"
    aria-label={`${name} ${saved ? '찜 해제' : '찜하기'}`}
    aria-pressed={saved}
    onClick={() => toggleSaved(id)}
  >
    <span aria-hidden="true">{saved ? '✓' : '+'}</span>
  </button>;
}

export function SavedProducts() {
  const { selection, toggle } = useShoppingSession();
  const selected = selection.saved.flatMap((id) => products.filter((product) => product.id === id));
  if (!selected.length) {
    return <div className="empty"><p>관심 있는 상품을 찜해보세요.</p><Link href="/search" className="button secondary">상품 둘러보기</Link></div>;
  }
  return <ul className="saved-list">{selected.map((product) => (
    <li key={product.id}><Link href={`/products/${product.id}`}>{product.name}</Link><button className="button quiet" onClick={() => toggle('saved', product.id)}>찜 해제</button></li>
  ))}</ul>;
}
