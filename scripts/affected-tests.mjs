/**
 * Runs the unit tests that the changes since `main` can break: those that import a changed file,
 * directly or through others. With --list it only names them.
 * Tests that depend on something else, such as a text file, are not found. CI runs everything.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { importersOf, reachedFrom } from './importGraph.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** What every test runs with, although none imports it. */
const SHARED = ['tests/setup.ts', 'vitest.config.ts', 'pnpm-lock.yaml'];

const git = (...args) => {
  const { status, stdout, stderr } = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (status === 0) return stdout;
  console.error(`[affected-tests] git ${args[0]} failed: ${stderr}`);
  process.exit(1);
};
/** With `-z` names with an accent or a space come as they are. */
const files = (command, ...args) =>
  git(command, '-z', ...args)
    .split('\0')
    .filter(Boolean);

const untracked = files('ls-files', '--others', '--exclude-standard');
const base = git('merge-base', 'origin/main', 'HEAD').trim();
// Also what was deleted: its importers are the ones that break.
const changed = [...files('diff', '--name-only', '--no-renames', base), ...untracked];

const sources = new Map(
  [...files('ls-files'), ...untracked]
    .filter((file) => /\.(tsx?|m?js)$/.test(file) && fs.existsSync(path.join(root, file)))
    .map((file) => [file, fs.readFileSync(path.join(root, file), 'utf8')]),
);

const isForAll = changed.some((file) => SHARED.includes(file));
const reached = isForAll ? sources.keys() : reachedFrom(changed, importersOf(sources, changed));

const tests = [...reached]
  .filter((file) => /^tests\/unit\/.*\.test\.tsx?$/.test(file) && sources.has(file))
  .sort();

console.log(
  `[affected-tests] ${changed.length} changed files can break ${tests.length} unit tests:`,
);
for (const file of tests) console.log(`  ${file}`);

if (tests.length > 0 && !process.argv.includes('--list')) {
  // One worker, so that it also runs next to an editor on a small computer.
  const args = ['exec', 'vitest', 'run', '--maxWorkers=1', ...tests];
  process.exit(spawnSync('pnpm', args, { cwd: root, stdio: 'inherit' }).status ?? 1);
}
