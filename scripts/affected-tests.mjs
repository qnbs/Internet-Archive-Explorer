/**
 * Runs the unit tests that the changes since `main` can break: those that import a changed file,
 * directly or through others. With --list it only names them.
 * Tests that depend on something else, such as a text file, are not found. CI runs everything.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { importersOf, reachedFrom } from './importGraph.mjs';

/** What every test runs with, although none imports it. */
const SHARED = ['tests/setup.ts', 'vitest.config.ts', 'pnpm-lock.yaml'];
const isCode = (file) => /\.(tsx?|mts|m?js)$/.test(file);
const say = (text) => console.log(`[affected-tests] ${text}`);

const git = (args, hint = '') => {
  const { status, stdout, stderr } = spawnSync('git', args, { encoding: 'utf8' });
  if (status === 0) return stdout;
  console.error(`[affected-tests] git ${args[0]} failed. ${stderr.trim()}${hint}`);
  process.exit(1);
};
/** With `-z` names with an accent or a space come as they are. */
const files = (command, ...args) =>
  git([command, '-z', ...args])
    .split('\0')
    .filter(Boolean);

const NO_BASE = `
Without origin/main it is unknown what has changed. Get it with:
  git fetch origin main:refs/remotes/origin/main
In a shallow clone also: git fetch --unshallow`;

process.chdir(git(['rev-parse', '--show-toplevel']).trim());
const base = git(['merge-base', 'origin/main', 'HEAD'], NO_BASE).trim();
const untracked = files('ls-files', '--others', '--exclude-standard');
// Also what was deleted or renamed: its importers are the ones that break.
const changed = [...new Set([...files('diff', '--name-only', '--no-renames', base), ...untracked])];

const sources = new Map(
  [...files('ls-files'), ...untracked]
    .filter((file) => isCode(file) && fs.existsSync(file))
    .map((file) => [file, fs.readFileSync(file, 'utf8')]),
);
const isTest = (file) => /^tests\/unit\/.*\.test\.tsx?$/.test(file) && sources.has(file);

const importers = importersOf(sources, changed);
const reached = reachedFrom(changed, importers);
const shared = SHARED.filter((file) => reached.has(file));
const tests = [...(shared.length > 0 ? sources.keys() : reached)].filter(isTest).sort();

say(`${changed.length} changed files can break ${tests.length} unit tests:`);
for (const file of tests) console.log(`  ${file}`);

const isCovered = (file) => isCode(file) || importers.has(file) || SHARED.includes(file);
const others = changed.filter((file) => !isCovered(file));
if (others.length > 0) {
  say(
    `${others.length} of the changed files are imported by nothing. Tests that read them are not found.`,
  );
}

if (shared.length > 0) {
  // Too much for a small computer to begin without being asked.
  say(`Every test runs with ${shared.join(', ')}. Leave that to CI, or: pnpm run test:unit`);
} else if (tests.length > 0 && !process.argv.includes('--list')) {
  // One worker, so that it also runs next to an editor on a small computer.
  const args = ['exec', 'vitest', 'run', '--maxWorkers=1', ...tests];
  process.exit(spawnSync('pnpm', args, { stdio: 'inherit' }).status ?? 1);
}
