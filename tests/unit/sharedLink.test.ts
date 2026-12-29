import { createStore } from 'jotai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import manifest from '@/public/manifest.template.json';
import { activeViewAtom, sharedAddressAtom } from '@/store/app';
import { startAppHistory } from '@/store/appHistory';
import { searchQueryAtom } from '@/store/search';

vi.mock('@/services/archiveService', () => ({ getItemMetadata: vi.fn() }));

let stop: () => void = () => undefined;
afterEach(() => stop());

/** Opens the app the way the phone does after "Share": a GET form drops the query of `action`. */
const share = (fields: Record<string, string>) => {
  const { action, params } = manifest.share_target;
  const address = new URL(action.replace('__BASE_PATH__', '/app/'), window.location.origin);
  address.search = '';
  for (const [field, value] of Object.entries(fields)) {
    address.searchParams.set(params[field as keyof typeof params], value);
  }
  window.history.pushState(null, '', address);
  const store = createStore();
  stop = startAppHistory(store);
  return store;
};

describe('sharing to the installed app', () => {
  it.each([
    [{ url: 'https://example.com/page?a=1' }, 'https://example.com/page?a=1'],
    [{ title: 'A page', text: 'https://example.com/a' }, 'https://example.com/a'],
    [{ text: 'Look at this: https://example.com/a. Nice!' }, 'https://example.com/a'],
    [
      { text: '(https://en.wikipedia.org/wiki/Moon_(film))' },
      'https://en.wikipedia.org/wiki/Moon_(film)',
    ],
    [{ url: '', text: 'HTTPS://Example.com/A' }, 'https://example.com/A'],
    [{ url: 'not a page', text: 'https://example.com' }, 'https://example.com'],
    [{ title: 'https://example.com/title' }, 'https://example.com/title'],
    // A link that stands alone is taken as it is, whatever sign it ends with.
    [{ url: 'https://en.wikipedia.org/wiki/Yahoo!' }, 'https://en.wikipedia.org/wiki/Yahoo!'],
    [{ text: ' https://example.com/?q=hello! ' }, 'https://example.com/?q=hello!'],
    [{ text: 'See https://en.wikipedia.org/wiki/Yahoo!' }, 'https://en.wikipedia.org/wiki/Yahoo'],
  ])('opens the web archive with the shared page: %o', (fields, page) => {
    const store = share(fields);
    expect(store.get(activeViewAtom)).toBe('webArchive');
    expect(store.get(sharedAddressAtom)).toBe(page);
    expect(window.location.search).toBe('?view=webArchive');
  });

  it('searches for a shared text without a link', () => {
    const store = share({ title: 'Moon', text: '  Georges\n Méliès ' });
    expect(store.get(activeViewAtom)).toBe('explore');
    expect(store.get(searchQueryAtom)).toBe('Georges Méliès');
    expect(store.get(sharedAddressAtom)).toBeNull();
  });

  it.each<Record<string, string>>([{ url: '', text: '', title: '' }, { text: '   ' }, {}])(
    'opens the start page if nothing was shared: %o',
    (fields) => {
      const store = share(fields);
      expect(store.get(activeViewAtom)).toBe('explore');
      expect(window.location.search).toBe('');
    },
  );

  it('still understands links of the kind ?view=webArchive&url=', () => {
    window.history.pushState(null, '', '/?view=webArchive&url=example.com');
    const store = createStore();
    stop = startAppHistory(store);
    expect(store.get(activeViewAtom)).toBe('webArchive');
    expect(store.get(sharedAddressAtom)).toBe('https://example.com');
  });
});
