import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';

type Statement = {
  bind(...values: unknown[]): Statement;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};

/** The bindings in wrangler.jsonc that the app uses itself. */
type Bindings = {
  DB: { prepare(sql: string): Statement; batch(statements: Statement[]): Promise<unknown> };
  LOGIN_LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
};

export const bindings = async () => (await getCloudflareContext({ async: true })).env as unknown as Bindings;
