import { useState } from 'react';

/** Groups shown before the rest is unfolded, as some lists have over forty. */
const FIRST = 12;

/** Picks one group of a list, largest first, with the leftovers at the end. */
export function GroupButtons({ groups, picked, onPick }: { groups: string[]; picked: string | null; onPick: (group: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const counts = new Map<string, number>();
  for (const name of groups) counts.set(name, (counts.get(name) ?? 0) + 1);
  const names = [...counts.keys()].sort((a, b) => Number(a === '기타') - Number(b === '기타') || counts.get(b)! - counts.get(a)!);
  if (names.length < 2) return null;
  // Folding keeps the picked group in sight.
  const visible = open ? names : names.filter((name, i) => i < FIRST || name === picked);
  return (
    <div className="groups" role="group" aria-label="상세 분류">
      <button type="button" aria-pressed={!picked} onClick={() => onPick(null)}>전체 <span>{groups.length}</span></button>
      {visible.map(name => (
        <button key={name} type="button" aria-pressed={picked === name} onClick={() => onPick(name)}>
          {name} <span>{counts.get(name)}</span>
        </button>
      ))}
      {names.length > FIRST && (
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '접기' : `분류 ${names.length - visible.length}개 더`}</button>
      )}
    </div>
  );
}
