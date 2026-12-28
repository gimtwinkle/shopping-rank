import { defineCloudflareConfig } from '@opennextjs/cloudflare';

export default {
  // No incremental cache: pages are rendered per request and lib/server keeps its own short cache.
  ...defineCloudflareConfig(),
  // The default is `pnpm build`, which needs pnpm on PATH.
  buildCommand: 'npx next build',
};
