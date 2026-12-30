import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { offlineFiles } from '../../scripts/offlineFiles.mjs';

const folders: string[] = [];

/** Builds a tiny app and returns what its worker knows about it. */
const release = (worker: string) => {
  const root = mkdtempSync(path.join(tmpdir(), 'offline-files-'));
  folders.push(root);
  mkdirSync(path.join(root, 'public/locales'), { recursive: true });
  mkdirSync(path.join(root, 'dist/assets'), { recursive: true });
  const write = (file: string, text: string) => writeFileSync(path.join(root, 'dist', file), text);
  write('index.html', '<meta name="app-version" content="dev" />');
  write('assets/app.js', 'app');
  write('sw.js', `const RELEASE = { version: 'dev', files: {} };\n${worker}`);

  const plugin = offlineFiles();
  plugin.config({ publicDir: path.join(root, 'public') });
  plugin.configResolved({ root, build: { outDir: 'dist' } });
  plugin.closeBundle.handler();

  const read = (file: string) => readFileSync(path.join(root, 'dist', file), 'utf8');
  const [, known = ''] = /const RELEASE = (.*);/.exec(read('sw.js')) ?? [];
  return { page: read('index.html'), ...JSON.parse(known) };
};

afterEach(() => {
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

describe('offlineFiles', () => {
  it('writes the same version into the page and the worker', () => {
    const { page, version } = release('');
    expect(page).toContain(`content="${version}"`);
    expect(release('').version).toBe(version);
  });

  it('does not take the page for the same if only the worker has changed', () => {
    const before = release('// one');
    const after = release('// two');
    expect(after.version).not.toBe(before.version);
    expect(after.files['assets/app.js']).toBe(before.files['assets/app.js']);
    // A new version copies files with the same hash, and this page names the version before.
    expect(after.files['index.html']).not.toBe(before.files['index.html']);
  });
});
