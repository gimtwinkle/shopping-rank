'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

type Pick = { id: string; query: string };
/** Both resolve to what went wrong, or null. */
type Actions = { reorder: (ids: string[]) => Promise<string | null>; remove: (id: string) => Promise<string | null> };
type Drag = { from: number; to: number; by: number; height: number };

const moved = (items: Pick[], from: number, to: number) => {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

/** One group's picks, reordered by dragging a handle or with its arrow keys. */
export function PickSorter({ group, initial, reorder, remove }: { group: string; initial: Pick[] } & Actions) {
  const [items, setItems] = useState(initial);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);

  async function save(next: Pick[], request: () => Promise<string | null>) {
    const before = items;
    setItems(next);
    setMessage('저장하는 중…');
    const error = await request().catch(() => '연결이 끊겨 저장하지 못했어요. 다시 해 주세요.');
    if (error) setItems(before);
    setMessage(error ?? '저장했어요.');
  }

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= items.length) return;
    const next = moved(items, from, to);
    void save(next, () => reorder(next.map(({ id }) => id)));
  };

  // Rows only shift by transforms until the drop: moving the held row in the page would end a touch.
  function start(event: PointerEvent<HTMLButtonElement>, from: number) {
    if (event.button !== 0 || stop.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rows = [...list.current!.children].map(row => row.getBoundingClientRect());
    const middles = rows.map(({ top, height }) => top + height / 2);
    const pointer = event.pointerId;
    const startY = event.clientY;
    const startScroll = window.scrollY;
    let y = startY;
    let to = from;
    let frame = 0;

    const update = () => {
      // Holding a row near the top or bottom edge scrolls the page.
      if (y !== startY) {
        if (y < 70) window.scrollBy(0, -8);
        else if (y > window.innerHeight - 70) window.scrollBy(0, 8);
      }
      const by = y - startY + window.scrollY - startScroll;
      to = middles.filter((middle, i) => i !== from && middle < middles[from] + by).length;
      setDrag({ from, to, by, height: rows[from].height });
      frame = requestAnimationFrame(update);
    };
    const track = (e: globalThis.PointerEvent) => {
      if (e.pointerId === pointer) y = e.clientY;
    };
    const end = (e: globalThis.PointerEvent) => {
      if (e.pointerId !== pointer) return;
      stop.current?.();
      setDrag(null);
      if (e.type === 'pointerup') move(from, to);
    };
    stop.current = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', track);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      stop.current = undefined;
    };
    window.addEventListener('pointermove', track);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    update();
  }

  function press(event: KeyboardEvent, from: number) {
    const step = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    if (!step) return;
    event.preventDefault();
    move(from, from + step);
  }

  function shift(i: number) {
    if (!drag) return undefined;
    const { from, to, by, height } = drag;
    const y = i === from ? by : i > from && i <= to ? -height : i < from && i >= to ? height : 0;
    return { transform: `translateY(${y}px)` };
  }

  if (!items.length) return null;
  return (
    <div className="sorter">
      <h3>{group}</h3>
      <ol ref={list} className={drag ? 'dragging' : undefined}>
        {items.map(({ id, query }, i) => (
          <li key={id} style={shift(i)} className={drag?.from === i ? 'held' : undefined}>
            <b>{i + 1}</b>
            <span>{query}</span>
            <button
              type="button"
              className="sorter-remove"
              onClick={() => {
                if (confirm(`"${query}" 상품을 뺄까요?`)) void save(items.filter(item => item.id !== id), () => remove(id));
              }}
            >
              빼기
            </button>
            <button type="button" className="handle" aria-label={`${query} 순위 옮기기, 위아래 화살표 키로도 옮겨요`} onPointerDown={event => start(event, i)} onKeyDown={event => press(event, i)}>
              ≡
            </button>
          </li>
        ))}
      </ol>
      <p className="market-note" role="status">{message}</p>
    </div>
  );
}
