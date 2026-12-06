import { describe, expect, it } from 'vitest';
import { setDeep } from '../../scripts/localeSyncUtils.mjs';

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
