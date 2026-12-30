import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const SCRIPT = resolve('scripts/affected-tests.mjs');
const TESTS = ['tests/unit/a.test.ts', 'tests/unit/alone.test.ts'];

// Neither the settings of the computer nor a hook that runs the tests may play a part.
const env: NodeJS.ProcessEnv = {
  PATH: process.env.PATH,
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
};

// Every question starts git and node a few times.
describe('the unit tests of a change, in a small repository', { timeout: 60_000 }, () => {
  let folder: string;

  const run = (command: string, ...args: string[]) =>
    spawnSync(command, args, { cwd: folder, encoding: 'utf8', env });
  const git = (...args: string[]) => {
    const who = ['-c', 'user.name=Test', '-c', 'user.email=test@example.org'];
    const { status, stderr } = run('git', ...who, ...args);
    if (status !== 0) throw new Error(stderr);
  };
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(folder, file)), { recursive: true });
    writeFileSync(join(folder, file), text);
  };
  const affected = () => {
    const { stdout, stderr, status } = run(process.execPath, SCRIPT, '--list');
    const tests = stdout.split('\n').flatMap((line) => line.match(/^ {2}(tests\/.*)$/)?.[1] ?? []);
    return { tests, text: stdout + stderr, status };
  };

  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'affected-tests-'));
    git('init', '-q');
    write('a.ts', 'export const a = 1;');
    write('late.ts', "export const load = () => import ('./a');");
    write('helper.ts', 'export const help = 1;');
    write('README.md', 'Hello');
    write('tests/setup.ts', "import '../helper';");
    write(TESTS[0], "import { load } from '../../late';");
    write(TESTS[1], 'export {};');
    git('add', '.');
    git('commit', '-qm', 'base');
    git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  });
  afterEach(() => rmSync(folder, { recursive: true, force: true }));

  it('finds a change wherever git keeps it', () => {
    expect(affected().tests).toEqual([]);
    write('a.ts', 'export const a = 2;');
    expect(affected().tests).toEqual([TESTS[0]]);
    git('add', '.');
    expect(affected().tests).toEqual([TESTS[0]]);
    git('commit', '-qm', 'change');
    expect(affected().tests).toEqual([TESTS[0]]);
  });

  it('finds who still imports a file that was renamed or deleted', () => {
    git('mv', 'a.ts', 'b.ts');
    expect(affected().tests).toEqual([TESTS[0]]);
    git('rm', '-qf', 'b.ts');
    expect(affected().tests).toEqual([TESTS[0]]);
  });

  it('finds who imports data, and does not warn about it', () => {
    write(TESTS[1], "import data from '../../data.json';");
    write('data.json', '{}');
    git('add', '.');
    git('commit', '-qm', 'data');
    git('update-ref', 'refs/remotes/origin/main', 'HEAD');
    write('data.json', '{"a":1}');
    expect(affected().tests).toEqual([TESTS[1]]);
    expect(affected().text).not.toContain('imported by nothing');
  });

  it('finds a new test with an accent and a space in its name', () => {
    write('tests/unit/café neu.test.ts', 'export {};');
    expect(affected().tests).toEqual(['tests/unit/café neu.test.ts']);
  });

  it('names every test if the shared setup is reached, also through a helper', () => {
    write('helper.ts', 'export const help = 2;');
    expect(affected()).toMatchObject({ tests: TESTS, status: 0 });
    expect(affected().text).toContain('tests/setup.ts');
  });

  it('tells apart that nothing was found and that nobody can know', () => {
    write('README.md', 'Hello again');
    expect(affected()).toMatchObject({ tests: [], status: 0 });
    expect(affected().text).toContain('1 of the changed files are imported by nothing');
    git('update-ref', '-d', 'refs/remotes/origin/main');
    expect(affected()).toMatchObject({ tests: [], status: 1 });
    expect(affected().text).toContain('git fetch origin main');
  });
});
