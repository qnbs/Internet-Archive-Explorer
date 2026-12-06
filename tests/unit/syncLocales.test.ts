import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('locale sync filesystem safety', () => {
  let fixtureRoot: string | undefined;
  let outsideRoot: string | undefined;

  afterEach(() => {
    if (fixtureRoot) {
      rmSync(fixtureRoot, { recursive: true, force: true });
      fixtureRoot = undefined;
    }
    if (outsideRoot) {
      rmSync(outsideRoot, { recursive: true, force: true });
      outsideRoot = undefined;
    }
  });

  it('rejects symlinked locale files without modifying files outside the project', () => {
    fixtureRoot = mkdtempSync(path.join(os.tmpdir(), 'iae-sync-locales-'));
    outsideRoot = mkdtempSync(path.join(os.tmpdir(), 'iae-sync-locales-outside-'));

    const scriptsDir = path.join(fixtureRoot, 'scripts');
    const sourceLangDir = path.join(fixtureRoot, 'locales', 'en');
    const targetLangDir = path.join(fixtureRoot, 'locales', 'de');
    const outsideFile = path.join(outsideRoot, 'outside.json');
    const syncScript = path.join(scriptsDir, 'sync-locales.mjs');

    mkdirSync(scriptsDir, { recursive: true });
    mkdirSync(sourceLangDir, { recursive: true });
    mkdirSync(targetLangDir, { recursive: true });
    mkdirSync(path.join(fixtureRoot, 'public'), { recursive: true });
    copyFileSync(path.join(repositoryRoot, 'scripts', 'sync-locales.mjs'), syncScript);
    copyFileSync(
      path.join(repositoryRoot, 'scripts', 'localeSyncUtils.mjs'),
      path.join(scriptsDir, 'localeSyncUtils.mjs'),
    );

    const outsideContent = '{}\n';
    writeFileSync(outsideFile, outsideContent);
    writeFileSync(path.join(sourceLangDir, 'common.json'), '{"title":"Archive"}\n');
    symlinkSync(outsideFile, path.join(targetLangDir, 'common.json'));

    const result = spawnSync(process.execPath, [syncScript], {
      cwd: fixtureRoot,
      encoding: 'utf8',
    });

    expect(result.error).toBeUndefined();
    expect(readFileSync(outsideFile, 'utf8')).toBe(outsideContent);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/symlink/i);
  });

  it('creates a missing public directory before copying locales', () => {
    fixtureRoot = mkdtempSync(path.join(os.tmpdir(), 'iae-sync-locales-'));

    const scriptsDir = path.join(fixtureRoot, 'scripts');
    const sourceLangDir = path.join(fixtureRoot, 'locales', 'en');
    const targetLangDir = path.join(fixtureRoot, 'locales', 'de');
    const publicDir = path.join(fixtureRoot, 'public');
    const syncScript = path.join(scriptsDir, 'sync-locales.mjs');

    mkdirSync(scriptsDir, { recursive: true });
    mkdirSync(sourceLangDir, { recursive: true });
    mkdirSync(targetLangDir, { recursive: true });
    copyFileSync(path.join(repositoryRoot, 'scripts', 'sync-locales.mjs'), syncScript);
    copyFileSync(
      path.join(repositoryRoot, 'scripts', 'localeSyncUtils.mjs'),
      path.join(scriptsDir, 'localeSyncUtils.mjs'),
    );
    writeFileSync(path.join(sourceLangDir, 'common.json'), '{"title":"Archive"}\n');
    writeFileSync(path.join(targetLangDir, 'common.json'), '{"title":"Archiv"}\n');

    const result = spawnSync(process.execPath, [syncScript], {
      cwd: fixtureRoot,
      encoding: 'utf8',
    });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(readFileSync(path.join(publicDir, 'locales', 'en', 'common.json'), 'utf8')).toBe(
      '{"title":"Archive"}\n',
    );
  });

  it('publishes generated placeholders for a missing namespace file', () => {
    fixtureRoot = mkdtempSync(path.join(os.tmpdir(), 'iae-sync-locales-'));

    const scriptsDir = path.join(fixtureRoot, 'scripts');
    const sourceLangDir = path.join(fixtureRoot, 'locales', 'en');
    const targetLangDir = path.join(fixtureRoot, 'locales', 'de');
    const publicDir = path.join(fixtureRoot, 'public');
    const syncScript = path.join(scriptsDir, 'sync-locales.mjs');
    const generatedLocale = '{\n  "title": "[DE] Missing translation"\n}\n';

    mkdirSync(scriptsDir, { recursive: true });
    mkdirSync(sourceLangDir, { recursive: true });
    mkdirSync(targetLangDir, { recursive: true });
    mkdirSync(publicDir, { recursive: true });
    copyFileSync(path.join(repositoryRoot, 'scripts', 'sync-locales.mjs'), syncScript);
    copyFileSync(
      path.join(repositoryRoot, 'scripts', 'localeSyncUtils.mjs'),
      path.join(scriptsDir, 'localeSyncUtils.mjs'),
    );
    writeFileSync(path.join(sourceLangDir, 'common.json'), '{"title":"Archive"}\n');

    const result = spawnSync(process.execPath, [syncScript], {
      cwd: fixtureRoot,
      encoding: 'utf8',
    });

    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(readFileSync(path.join(targetLangDir, 'common.json'), 'utf8')).toBe(generatedLocale);
    expect(readFileSync(path.join(publicDir, 'locales', 'de', 'common.json'), 'utf8')).toBe(
      generatedLocale,
    );
  });
});
