import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MotifShelf } from '@/components/images/MotifShelf';
import { ToastProvider, useToast } from '@/contexts/ToastContext';
import de from '@/locales/de/imagesHub.json';
import en from '@/locales/en/imagesHub.json';
import type { ArchiveMetadata } from '@/types';
import { creditFor, rightsOf } from '@/utils/imageCredit';
import { MOTIFS } from '@/utils/motifs';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string, values: Record<string, unknown> = {}) =>
      [key, ...Object.values(values)].join(' '),
    language: 'en',
  }),
}));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));

it('has a name for every motif in both languages', () => {
  for (const { key } of MOTIFS) {
    for (const texts of [de.motif, en.motif]) {
      expect((texts as Record<string, string>)[key], key).toBeTruthy();
    }
  }
});

describe('the credit of a picture', () => {
  const metadata = {
    identifier: 'clevelandart-1994.185',
    title: 'Bridge of Shops',
    creator: 'Samuel Bourne',
    date: '1864',
    collection: ['clevelandart'],
    licenseurl: 'https://creativecommons.org/licenses/by/4.0/',
  } as unknown as ArchiveMetadata['metadata'];

  it('names what the archive knows', () => {
    expect(creditFor({ metadata })).toBe(
      'Samuel Bourne: Bridge of Shops (1864). The Cleveland Museum of Art. CC BY 4.0. https://archive.org/details/clevelandart-1994.185',
    );
  });

  it('makes nothing up', () => {
    const bare = { ...metadata, creator: undefined, date: undefined, collection: 'opensource' };
    expect(creditFor({ metadata: { ...bare, licenseurl: undefined } })).toBe(
      'Bridge of Shops. https://archive.org/details/clevelandart-1994.185',
    );
  });

  it('fits on one line, whatever the archive has stored', () => {
    const wrapped = { ...metadata, title: 'Bridge\nof  Shops', creator: ' Samuel\tBourne ' };
    expect(creditFor({ metadata: wrapped })).toMatch(/^Samuel Bourne: Bridge of Shops \(1864\)/);
    const untitled = { ...metadata, title: undefined } as unknown as typeof metadata;
    expect(creditFor({ metadata: untitled })).toContain('clevelandart-1994.185 (1864)');
    const rights = '<p>Use permitted</p><p>with<br>attribution.</p>';
    expect(rightsOf({ ...metadata, rights })?.text).toBe('Use permitted with attribution.');
  });

  it('takes over the words about the rights, but no unsafe address', () => {
    const say = (rights?: string) => rightsOf({ ...metadata, rights });
    expect(say('<a href="https://met.example/terms">Terms &amp; Conditions</a>')).toEqual({
      text: 'Terms & Conditions',
      links: ['https://met.example/terms'],
    });
    expect(
      say('<a href="HTTPS://a.example">Terms</a> or <a href="http://b.example">notes</a>'),
    ).toEqual({ text: 'Terms or notes', links: ['HTTPS://a.example', 'http://b.example'] });
    expect(say('<a href="javascript:alert(1)">Terms</a>')).toEqual({ text: 'Terms', links: [] });
    expect(say('<img src=x onerror=alert(1)>')).toBeNull();
    expect(say()).toBeNull();
  });
});

describe('comparing two pictures', () => {
  const docs = ['one', 'two', 'three'].map((identifier) => ({
    identifier,
    title: `Picture ${identifier}`,
    mediatype: 'image',
  }));
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (address: string) => {
        const { pathname } = new URL(address, 'https://archive.org');
        const identifier = /\/metadata\/(.+)/.exec(pathname)?.[1];
        return new Response(
          JSON.stringify(
            identifier
              ? {
                  metadata: { identifier, title: identifier, mediatype: 'image', publicdate: '' },
                  files: [{ name: `${identifier}.jpg`, source: 'original', format: 'JPEG' }],
                }
              : { response: { numFound: 3, start: 0, docs } },
          ),
        );
      }),
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  const pictures = () =>
    screen.getAllByRole<HTMLImageElement>('img', { name: /^Picture/ }).slice(-2);
  const openBoth = async () => {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <ToastProvider>
          <MotifShelf />
        </ToastProvider>
      </QueryClientProvider>,
    );
    await screen.findByText('Picture one');
    fireEvent.click(screen.getByRole('button', { name: 'imagesHub:compare.open' }));
    await waitFor(() => expect(pictures()[1].src).toContain('/two/two.jpg'));
  };

  it('zooms, turns and moves both with the keyboard', async () => {
    await openBoth();
    const before = pictures()[0].style.transform;
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(pictures()[0].style.transform).toBe(before);
    fireEvent.keyDown(window, { key: '+' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(screen.getAllByText('common:imageViewer.movedLeft')).toHaveLength(1);
    fireEvent.keyDown(window, { key: 'r' });
    for (const { style } of pictures()) {
      expect(style.transform).toBe('translate(60px, 0px) scale(1.2) rotate(90deg)');
    }
    fireEvent.keyDown(window, { key: '0' });
    for (const { style } of pictures()) expect(style.transform).toBe(before);
  });

  it('also says in a message that the motif could not be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const Messages = () => <output>{useToast().toasts.map(({ type }) => type)}</output>;
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false, networkMode: 'always' } } })
        }
      >
        <ToastProvider>
          <MotifShelf />
          <Messages />
        </ToastProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('error'));
    expect(screen.getByRole('button', { name: 'common:retry' })).toBeTruthy();
    vi.restoreAllMocks();
  });

  it('says every movement, also when only the second picture is enlarged', async () => {
    await openBoth();
    const said = () => screen.queryByText('common:imageViewer.movedLeft');
    // Turning the wheel enlarges only the picture below the pointer.
    fireEvent.wheel(pictures()[1], { deltaY: -500 });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    const once = said();
    expect(once).not.toBeNull();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(said()).not.toBeNull();
    expect(said()).not.toBe(once);
  });

  it('shows another picture on one side and leaves the other alone', async () => {
    await openBoth();
    fireEvent.click(screen.getByRole('button', { name: 'imagesHub:compare.second' }));
    fireEvent.click(screen.getByRole('button', { name: /^Picture three/ }));
    await waitFor(() => expect(pictures()[1].src).toContain('/three/three.jpg'));
    expect(pictures()[0].src).toContain('/one/one.jpg');
  });

  it('changes places instead of showing one picture twice', async () => {
    await openBoth();
    const old = pictures()[1];
    fireEvent.click(screen.getByRole('button', { name: 'imagesHub:compare.second' }));
    fireEvent.click(screen.getByRole('button', { name: /^Picture one/ }));
    await waitFor(() => expect(pictures()[1].src).toContain('/one/one.jpg'));
    expect(pictures()[0].src).toContain('/two/two.jpg');
    // Browsers keep painting the old picture in the same element until the new one is ready.
    expect(old.isConnected).toBe(false);
  });
});
