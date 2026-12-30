import { readFileSync } from 'node:fs';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useNavigation } from '@/hooks/useNavigation';
import { selectedProfileAtom } from '@/store/app';
import type { Profile } from '@/types';
import { uploaderProfile, withCuratedData } from '@/utils/curatedProfiles';

const openUploader = (uploader: string): Profile => {
  const store = createStore();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <Provider store={store}>{children}</Provider>
  );
  const { result } = renderHook(() => useNavigation(), { wrapper });
  act(() => result.current.navigateToUploader(uploader));
  return store.get(selectedProfileAtom) as Profile;
};

describe('what the hub knows about an uploader', () => {
  it('is added when the profile opens from a find, also by an older name', () => {
    for (const uploader of ['@brewster', 'brewster@archive.org']) {
      const profile = withCuratedData(openUploader(uploader));
      expect(profile.name).toBe('Brewster Kahle');
      expect(profile.curatedData?.category).toBe('archivist');
    }
  });

  it('is not made up for anybody else', () => {
    expect(uploaderProfile('somebody@example.org')).toEqual({
      name: 'somebody',
      searchIdentifier: 'somebody@example.org',
      type: 'uploader',
    });
    const creator: Profile = { name: 'prelinger', searchIdentifier: 'prelinger', type: 'creator' };
    expect(withCuratedData(creator)).toBe(creator);
    const exact: Profile = { ...creator, type: 'uploader', exactUploader: true };
    expect(withCuratedData(exact)).toBe(exact);
  });

  it('stays out of the code that every visit loads', () => {
    expect(readFileSync('hooks/useNavigation.ts', 'utf8')).not.toContain('uploaderData');
  });
});
