// Deploys the current commit to Cloudflare Workers.
// Builds in a clean copy because OpenNext copies .env.local into its output, and because
// pnpm's symlinks need extra privileges on Windows. Runtime keys live in Worker secrets.
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = process.cwd();
const dryRun = process.argv.includes('--dry-run');
// Running through npx also puts pnpm on PATH, which OpenNext and Wrangler call internally.
const pnpm = 'npx --yes pnpm@10.32.1';
const dir = mkdtempSync(path.join(tmpdir(), 'peekabuy-'));
const run = (command, cwd = dir) => execSync(command, { cwd, stdio: 'inherit', env: { ...process.env, CI: '1' } });

try {
  if (execSync('git status --porcelain', { cwd: root }).length) console.warn('Uncommitted changes are not deployed.');
  run(`git clone --quiet --no-local --depth 1 "${root}" "${dir}"`, root);
  run(`${pnpm} install --frozen-lockfile --config.node-linker=hoisted`);
  run(`${pnpm} exec opennextjs-cloudflare build`);
  run(`${pnpm} exec wrangler deploy${dryRun ? ' --dry-run' : ''}`);
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
