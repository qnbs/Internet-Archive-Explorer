import fs, {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { readFileNoFollow, setDeep, writeFileNoFollow } from '../../scripts/localeSyncUtils.mjs';

describe('locale sync deep writes', () => {
  it('creates nested locale values', () => {
    const target: Record<string, unknown> = {};

    setDeep(target, 'messages.offline.title', 'Offline');

    expect(target).toEqual({ messages: { offline: { title: 'Offline' } } });
  });

  it('replaces array intermediates with serializable objects', () => {
    const target: Record<string, unknown> = { messages: ['obsolete'] };

    setDeep(target, 'messages.offline.title', 'Offline');

    expect(JSON.stringify(target)).toBe('{"messages":{"offline":{"title":"Offline"}}}');
  });

  it('replaces non-plain object intermediates', () => {
    const target: Record<string, unknown> = { messages: new Date('2026-01-01T00:00:00.000Z') };

    setDeep(target, 'messages.offline.title', 'Offline');

    expect(target).toEqual({ messages: { offline: { title: 'Offline' } } });
  });

  it('rejects malformed paths with empty segments', () => {
    const target: Record<string, unknown> = {};

    for (const path of ['', '.messages', 'messages..title', 'messages.']) {
      expect(() => setDeep(target, path, 'Offline')).toThrow(
        'Locale key paths must not contain empty segments.',
      );
    }

    expect(target).toEqual({});
  });

  it('rejects prototype-sensitive path segments without mutating prototypes', () => {
    const target: Record<string, unknown> = {};
    const prototype = Object.prototype;

    for (const path of [
      '__proto__.polluted',
      'constructor.prototype.polluted',
      'prototype.polluted',
    ]) {
      expect(() => setDeep(target, path, 'polluted')).toThrow(
        'Cannot write a prototype-sensitive locale key path.',
      );
    }

    expect(Object.keys(prototype)).not.toContain('polluted');
    expect(target).toEqual({});
  });
});

describe('locale sync no-follow file operations', () => {
  it('rejects symlinked read and write paths without touching the target', () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'iae-locale-root-'));
    const outsideRoot = mkdtempSync(path.join(os.tmpdir(), 'iae-locale-outside-'));
    const outsideFile = path.join(outsideRoot, 'outside.json');
    const symlinkPath = path.join(root, 'locale.json');
    const outsideContent = '{"title":"outside"}\n';

    try {
      writeFileSync(outsideFile, outsideContent);
      symlinkSync(outsideFile, symlinkPath);

      expect(() => readFileNoFollow(root, symlinkPath)).toThrow(/symlink/i);
      expect(() => writeFileNoFollow(root, symlinkPath, '{"title":"changed"}\n')).toThrow(
        /symlink/i,
      );
      expect(readFileSync(outsideFile, 'utf8')).toBe(outsideContent);
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(outsideRoot, { recursive: true, force: true });
    }
  });

  it('does not write through a symlink introduced during file opening', () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'iae-locale-root-'));
    const outsideRoot = mkdtempSync(path.join(os.tmpdir(), 'iae-locale-outside-'));
    const outsideFile = path.join(outsideRoot, 'outside.json');
    const localeFile = path.join(root, 'locale.json');
    const outsideContent = '{"title":"outside"}\n';
    const originalOpenSync = fs.openSync.bind(fs);
    let opensForLocaleFile = 0;

    try {
      writeFileSync(outsideFile, outsideContent);
      writeFileSync(localeFile, '{"title":"inside"}\n');

      const openSpy = vi.spyOn(fs, 'openSync').mockImplementation((filePath, flags, mode) => {
        if (
          typeof filePath === 'string' &&
          path.resolve(filePath) === path.resolve(localeFile) &&
          typeof flags === 'number'
        ) {
          opensForLocaleFile += 1;
          if (opensForLocaleFile === 2) {
            unlinkSync(localeFile);
            symlinkSync(outsideFile, localeFile);
            const noFollow = fs.constants.O_NOFOLLOW ?? 0;
            return originalOpenSync(filePath, flags & ~noFollow, mode);
          }
        }

        return originalOpenSync(filePath, flags, mode);
      });

      try {
        expect(() => writeFileNoFollow(root, localeFile, '{"title":"changed"}\n')).toThrow(
          /symlink/i,
        );
        expect(readFileSync(outsideFile, 'utf8')).toBe(outsideContent);
      } finally {
        openSpy.mockRestore();
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(outsideRoot, { recursive: true, force: true });
    }
  });

  it('rejects a parent-directory swap before writing to the opened file', () => {
    const root = mkdtempSync(path.join(os.tmpdir(), 'iae-locale-root-'));
    const outsideRoot = mkdtempSync(path.join(os.tmpdir(), 'iae-locale-outside-'));
    const localeDirectory = path.join(root, 'locales');
    const originalDirectory = path.join(root, 'locales-original');
    const localeFile = path.join(localeDirectory, 'locale.json');
    const outsideFile = path.join(outsideRoot, 'locale.json');
    const outsideContent = '{"title":"outside"}\n';
    const originalOpenSync = fs.openSync.bind(fs);
    let opensForLocaleFile = 0;

    try {
      mkdirSync(localeDirectory);
      writeFileSync(outsideFile, outsideContent);
      writeFileSync(localeFile, '{"title":"inside"}\n');

      const openSpy = vi.spyOn(fs, 'openSync').mockImplementation((filePath, flags, mode) => {
        if (
          typeof filePath === 'string' &&
          path.resolve(filePath) === path.resolve(localeFile) &&
          typeof flags === 'number'
        ) {
          opensForLocaleFile += 1;
          if (opensForLocaleFile === 2) {
            renameSync(localeDirectory, originalDirectory);
            symlinkSync(outsideRoot, localeDirectory, 'dir');
            const descriptor = originalOpenSync(
              filePath,
              flags & ~(fs.constants.O_NOFOLLOW ?? 0),
              mode,
            );
            unlinkSync(localeDirectory);
            renameSync(originalDirectory, localeDirectory);
            return descriptor;
          }
        }

        return originalOpenSync(filePath, flags, mode);
      });

      try {
        expect(() => writeFileNoFollow(root, localeFile, '{"title":"changed"}\n')).toThrow(
          /changed|symlink/i,
        );
        expect(readFileSync(outsideFile, 'utf8')).toBe(outsideContent);
      } finally {
        openSpy.mockRestore();
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
      rmSync(outsideRoot, { recursive: true, force: true });
    }
  });
});
