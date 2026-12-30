import { readFileSync } from 'node:fs';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { useNavigation } from '@/hooks/useNavigation';
import { selectedProfileAtom } from '@/store/app';
import type { Profile } from '@/types';
import { uploaderProfile, withCuratedData } from '@/utils/curatedProfiles';
import { describeProfile } from '@/utils/profileUtils';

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

  it('goes by the list of today, not by what an old page of the history carries', () => {
    const gone: Profile = {
      name: 'The LEGO Archive',
      searchIdentifier: 'The LEGO Archive',
      type: 'uploader',
      curatedData: {
        username: 'The LEGO Archive',
        searchUploader: 'The LEGO Archive',
        descriptionKey: 'uploaders:lego_archive.description',
        category: 'history',
      },
    };
    const today = withCuratedData(gone);
    expect(today.name).toBe('The LEGO Archive');
    expect(describeProfile(today)).toBe('uploaderProfileCard:genericDescription');
  });

  it('stays out of the code that every visit loads', () => {
    for (const file of ['hooks/useNavigation.ts', 'utils/profileAddress.ts']) {
      expect(readFileSync(file, 'utf8')).not.toMatch(/from '.*(uploaderData|curatedProfiles)'/);
    }
  });
});
