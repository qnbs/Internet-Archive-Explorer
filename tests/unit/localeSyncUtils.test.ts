import { describe, expect, it } from 'vitest';
import { setDeep } from '../../scripts/localeSyncUtils.mjs';

describe('locale sync deep writes', () => {
  it('creates nested locale values', () => {
    const target: Record<string, unknown> = {};

    setDeep(target, 'messages.offline.title', 'Offline');

    expect(target).toEqual({ messages: { offline: { title: 'Offline' } } });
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
