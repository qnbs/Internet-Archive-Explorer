/**
 * Runs the two code graphs, CodeGraph and graphify, the same way for everybody.
 * See docs/CODE_GRAPHS.md. Both are optional tools on the own computer, never a dependency.
 *
 *   update   brings both graphs up to date
 *   status   tells how old they are
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const say = (text) => console.log(`[code-graphs] ${text}`);

const PROJECT = 'Internet-Archive-Explorer';

/** How to get the versions that were tried here. */
const INSTALL = {
  codegraph: 'npm install -g @colbymchenry/codegraph@1.6.7',
  graphify: 'uv tool install graphifyy==0.9.139',
};

// Nothing about the code leaves the computer: no usage data, no question for updates.
const env = { ...process.env, DO_NOT_TRACK: '1', CODEGRAPH_NO_UPDATE_CHECK: '1' };

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, { cwd: root, env, encoding: 'utf8', ...options });
  if (result.error?.code === 'ENOENT') {
    const hint = INSTALL[command];
    throw new Error(`${command} is not installed.${hint ? ` Get it with: ${hint}` : ''}`);
  }
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`"${command} ${args[0]}" failed. ${result.stderr ?? ''}`.trim());
  }
  return result.stdout ?? '';
};

const show = (command, args) => run(command, args, { stdio: 'inherit' });
const git = (...args) => run('git', args).trim();

/** graphify names the report after the folder, which is any name in a second working copy. */
const nameReport = () => {
  const file = path.join(root, 'graphify-out', 'GRAPH_REPORT.md');
  const report = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(
    file,
    report.replace(/^# Graph Report - .*?(?= {2}\()/, `# Graph Report - ${PROJECT}`),
  );
};

const update = () => {
  const isNew = !fs.existsSync(path.join(root, '.codegraph', 'codegraph.db'));
  show('codegraph', isNew ? ['init', '--yes'] : ['sync']);
  // Without --force it keeps the old graph if code was deleted.
  show('graphify', ['update', '.', '--force']);
  nameReport();
};

/** Counted from when the graph was last committed: the commit it names is gone after a squash. */
const reportAge = () => {
  const commit = git('log', '-1', '--format=%h', '--', 'graphify-out/GRAPH_REPORT.md');
  if (!commit) return 'graphify: there is no graph in the repository yet';
  const age = Number(git('rev-list', '--count', `${commit}..HEAD`));
  return `graphify: the graph in the repository is ${age} commits old (${commit})`;
};

const status = () => {
  say(reportAge());
  show('codegraph', ['status']);
};

const task = process.argv[2] ?? '';
const tasks = { update, status };

try {
  if (!Object.hasOwn(tasks, task)) throw new Error(`Choose: ${Object.keys(tasks).join(', ')}`);
  tasks[task]();
} catch (error) {
  console.error(`[code-graphs] ${error.message}`);
  process.exit(1);
}
