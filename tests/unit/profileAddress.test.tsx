import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProfileCard } from '@/components/uploader/ProfileCard';
import { UPLOADER_DATA } from '@/pages/uploaderData';
import { activeViewAtom, profileReturnViewAtom, selectedProfileAtom } from '@/store/app';
import { startAppHistory } from '@/store/appHistory';
import type { Profile } from '@/types';
import { uploaderProfile, withCuratedData } from '@/utils/curatedProfiles';
import { creatorProfile, profileHref, readProfile } from '@/utils/profileAddress';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ addToast: vi.fn() }) }));

/** What the page of the profile makes of its address. */
const throughAddress = (profile: Profile) => {
  const read = readProfile(new URLSearchParams(profileHref(profile) ?? ''));
  return read && withCuratedData(read);
};

afterEach(cleanup);

describe('address of a profile', () => {
  it.each(UPLOADER_DATA.map(({ searchUploader }) => searchUploader))(
    'leads back to %s and shows no email address',
    (searchUploader) => {
      const profile = uploaderProfile(searchUploader);
      expect(throughAddress(profile)).toEqual(profile);
      expect(decodeURIComponent(profileHref(profile) ?? '')).not.toMatch(/[^=]@/);
    },
  );

  it('works for accounts and for creators with unusual names', () => {
    for (const profile of [
      uploaderProfile('@some_body'),
      creatorProfile('Müller & Söhne = 100%'),
    ]) {
      expect(throughAddress(profile)).toEqual(profile);
    }
  });

  it('does not exist for somebody who is only known by an email address', () => {
    expect(profileHref(uploaderProfile('somebody@example.org'))).toBeUndefined();
  });

  it('opens the profile in a new tab', () => {
    window.history.replaceState(null, '', profileHref(uploaderProfile('@jeff_kaplan')));
    const store = createStore();
    const stop = startAppHistory(store);
    expect(store.get(activeViewAtom)).toBe('uploaderDetail');
    expect(store.get(selectedProfileAtom)?.searchIdentifier).toBe('@jeff_kaplan');
    expect(store.get(profileReturnViewAtom)).toBe('uploaderHub');
    stop();
  });

  it('is written while a profile is open, and goes away with it', async () => {
    window.history.replaceState(null, '', '/');
    const store = createStore();
    const stop = startAppHistory(store);
    store.set(selectedProfileAtom, creatorProfile('Jules Verne'));
    store.set(activeViewAtom, 'uploaderDetail');
    await vi.waitFor(() =>
      expect(new URLSearchParams(window.location.search).get('creator')).toBe('Jules Verne'),
    );
    store.set(activeViewAtom, 'movies');
    await vi.waitFor(() => expect(window.location.search).toBe('?view=movies'));
    stop();
  });
});

describe('line of a profile', () => {
  const show = (profile: Profile) => {
    const onSelect = vi.fn();
    render(
      <Provider store={createStore()}>
        <ProfileCard profile={profile} onSelect={onSelect} />
      </Provider>,
    );
    return onSelect;
  };

  it('opens in the app, and leaves a click with Ctrl to the browser', () => {
    const onSelect = show(uploaderProfile('@brewster'));
    const link = screen.getByRole('link', { name: 'Brewster Kahle' });
    const click = createEvent.click(link, { ctrlKey: true });
    fireEvent(link, click);
    expect(click.defaultPrevented).toBe(false);
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('stays reachable by keyboard without an address', () => {
    const onSelect = show(uploaderProfile('somebody@example.org'));
    fireEvent.click(screen.getByRole('button', { name: 'somebody' }));
    expect(onSelect).toHaveBeenCalledOnce();
  });
});
