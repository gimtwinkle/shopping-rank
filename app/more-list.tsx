'use client';

import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { GroupButtons } from './group-buttons';

const STEP = 20;

/**
 * A long list that grows as its end scrolls into view, or when the button is pressed.
 * `groups` names each row's group, to pick one of them.
 */
export function MoreList({ groups, step = STEP, children }: { groups?: string[] | null; step?: number; children: ReactNode }) {
  const [group, setGroup] = useState<string | null>(null);
  const [shown, setShown] = useState(step);
  const button = useRef<HTMLButtonElement>(null);
  const rows = Children.toArray(children).filter((_, i) => !group || groups?.[i] === group);
  const left = rows.length - shown;

  useEffect(() => {
    if (left <= 0 || !button.current) return;
    // Observed anew after each step, so a list still too short to fill the screen keeps growing.
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setShown(count => count + step);
    });
    observer.observe(button.current);
    return () => observer.disconnect();
  }, [left, step]);

  const pick = (name: string | null) => {
    setGroup(name);
    setShown(step);
  };

  return (
    <>
      {groups && <GroupButtons groups={groups} picked={group} onPick={pick} />}
      <ul className="top-products unranked">{rows.slice(0, shown)}</ul>
      {left > 0 && (
        <button ref={button} type="button" className="more" onClick={() => setShown(count => count + step)}>
          더보기 ({shown}/{rows.length})
        </button>
      )}
    </>
  );
}
