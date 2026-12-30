import 'server-only';
import data from '@/content/picks.json';
import { bindings } from './cloudflare';
import { kindOf } from './picks';
import { coupangLinks, coupangPhoto } from './popular';

// content/picks.json is written by hand and holds only what the page shows.
/** `wow`: the price is the one Coupang's 와우 members pay. */
type Offer = { name: string; size: string; price: number; store: string; checkedOn: string; soldOut: boolean; wow?: boolean; coupangId: string };
type BetaPicks = {
  /** Other searches that mean this kind, without spaces. */
  words?: string[];
  section: string;
  category: string;
  channels: string[];
  dataDate: string;
  pick: Offer & { reason: string; comment: string };
  alternatives: (Offer & { label: string; fits: string })[];
  /** What was merged or left out when choosing. */
  note: string;
};

/** By beauty kind, as kindOf names it. */
const answers = new Map<string, BetaPicks>(Object.entries(data));

export const answerFor = (kind: string) => answers.get(kind);

/** The kind a search asks for as a whole, when there is an answer for it. */
export function answeredKind(query: string) {
  const word = kindOf(query);
  if (answers.has(word)) return word;
  for (const [kind, { words }] of answers) if (words?.includes(word)) return kind;
  return null;
}

/** Where to buy each product, by Coupang id: the affiliate link, or the plain page while there is none. */
export async function buyLinks({ pick, alternatives }: BetaPicks): Promise<Record<string, string>> {
  const ids = [pick, ...alternatives].map(({ coupangId }) => coupangId);
  const links = await coupangLinks(ids);
  return Object.fromEntries(ids.map(id => [id, links[id] ?? `https://www.coupang.com/vp/products/${id}`]));
}

/**
 * The product's photo from Coupang's API, or null when its search doesn't return that very product.
 * Coupang's terms forbid storing it, so it is looked up when shown.
 */
export async function photoOf({ name, coupangId }: { name: string; coupangId: string }) {
  const { products } = await coupangPhoto(name);
  return products.find(({ id }) => id === coupangId.split('?')[0])?.imageUrl ?? null;
}

let ready: Promise<unknown> | undefined;

/** Keeps the answer, the words and the day. Nothing about who sent it. */
export async function saveFeedback(product: string, trusted: boolean, comment: string) {
  const { DB } = await bindings();
  ready ??= DB.prepare(
    'CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY, product TEXT NOT NULL, trusted INTEGER NOT NULL, comment TEXT NOT NULL, day TEXT NOT NULL)',
  ).run();
  try {
    await ready;
  } catch (error) {
    ready = undefined;
    throw error;
  }
  const day = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10);
  await DB.prepare('INSERT INTO feedback (product, trusted, comment, day) VALUES (?, ?, ?, ?)').bind(product, trusted ? 1 : 0, comment, day).run();
}
