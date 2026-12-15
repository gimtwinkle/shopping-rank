'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navigation = [['/', '홈'], ['/rankings', '랭킹'], ['/md', '나의 MD'], ['/compare', '비교함'], ['/me', '마이']];

export function Navigation() {
  const path = usePathname();
  return <nav aria-label="주 메뉴" className="navigation"><div>
    {navigation.map(([href, label]) => <Link href={href} key={href} aria-current={path === href ? 'page' : undefined} className={href === '/md' ? 'nav-md' : undefined}>{label}</Link>)}
  </div></nav>;
}
