import { redirect } from 'next/navigation';
import { GuestHome } from './components/guest-home';

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  if (typeof q === 'string' && q.trim()) redirect(`/search?${new URLSearchParams({ q: q.trim().slice(0, 100) })}`);

  return <GuestHome />;
}
