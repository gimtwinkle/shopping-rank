import Link from 'next/link';
import { guideFor } from '@/lib/guides';

/** What each type of the item is like, folded; picking one searches for it on the same tab. */
export function TypeGuide({ query, naver }: { query: string; naver: boolean }) {
  const guide = guideFor(query);
  if (!guide) return null;
  return (
    <details className="card fold">
      <summary>{guide.item}, 어떻게 사야 할까?</summary>
      <ul className="type-guide">
        {guide.types.map(({ name, pro, con, search }) => (
          <li key={name}>
            <Link href={{ pathname: '/', query: { q: search ?? `${name} ${guide.item}`, ...(naver && { channel: 'naver' }) } }} prefetch={false}>
              <strong>{name}</strong>
              <span>
                <span><em>장점</em>{pro}</span>
                <span className="con"><em>단점</em>{con}</span>
              </span>
              <b aria-hidden>›</b>
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
