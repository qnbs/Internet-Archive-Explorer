import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RelatedItems } from '@/components/RelatedItems';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary, ArchiveMetadata, ArchiveSearchResponse } from '@/types';
import { MediaType } from '@/types';

const { mockTranslate } = vi.hoisted(() => ({
  mockTranslate: (key: string) => key,
}));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: mockTranslate,
    language: 'en',
  }),
}));

vi.mock('@/services/archiveService', () => ({
  searchArchive: vi.fn(),
}));

vi.mock('@/utils/logger', () => ({
  logger: { error: vi.fn() },
}));

vi.mock('@/components/ContentCarousel', () => ({
  ContentCarousel: ({
    items,
    isLoading,
    error,
  }: {
    items: ArchiveItemSummary[];
    isLoading: boolean;
    error: string | null;
  }) => (
    <div data-testid="related-carousel" data-loading={isLoading ? 'true' : 'false'}>
      {error}
      {items.map((item) => (
        <span key={item.identifier}>{item.title}</span>
      ))}
    </div>
  ),
}));

const emptyResponse: ArchiveSearchResponse = {
  response: { numFound: 0, start: 0, docs: [] },
};

const baseMetadata: ArchiveMetadata = {
  metadata: {
    identifier: 'current-item',
    title: 'Current item',
    publicdate: '2020-01-01',
    mediatype: MediaType.Texts,
  },
  files: [],
};

const relatedItem: ArchiveItemSummary = {
  identifier: 'related-item',
  title: 'Latest result',
  publicdate: '2021-01-01',
  mediatype: MediaType.Texts,
};

function makeMetadata(metadata: Partial<ArchiveMetadata['metadata']> = {}): ArchiveMetadata {
  return { ...baseMetadata, metadata: { ...baseMetadata.metadata, ...metadata } };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
}

describe('RelatedItems', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(searchArchive).mockReset();
    vi.mocked(searchArchive).mockResolvedValue(emptyResponse);
  });

  it('prefers and escapes a collection query over the creator', async () => {
    render(
      <RelatedItems
        metadata={makeMetadata({
          collection: ['My "Collection"\\Archive'],
          creator: 'A Creator',
        })}
        currentItemIdentifier="current-item"
      />,
    );

    await waitFor(() =>
      expect(searchArchive).toHaveBeenCalledWith(
        'collection:("My \\"Collection\\"\\\\Archive")',
        1,
        ['-downloads'],
      ),
    );
  });

  it('skips empty creator values and escapes the first usable creator', async () => {
    render(
      <RelatedItems
        metadata={makeMetadata({ collection: [], creator: ['', '  ', 'A "Creator"'] })}
        currentItemIdentifier="current-item"
      />,
    );

    await waitFor(() =>
      expect(searchArchive).toHaveBeenCalledWith('creator:("A \\"Creator\\"")', 1, ['-downloads']),
    );
  });

  it('finishes loading without searching when creator and collection are empty', async () => {
    const { container } = render(
      <RelatedItems
        metadata={makeMetadata({ collection: [], creator: [] })}
        currentItemIdentifier="current-item"
      />,
    );

    await waitFor(() => expect(container.firstChild).toBeNull());
    expect(searchArchive).not.toHaveBeenCalled();
  });

  it('shows an error and finishes loading when the search fails', async () => {
    vi.mocked(searchArchive).mockRejectedValue(new Error('network unavailable'));
    render(
      <RelatedItems
        metadata={makeMetadata({ creator: 'A Creator' })}
        currentItemIdentifier="current-item"
      />,
    );

    expect(await screen.findByText('common:error')).toBeTruthy();
    expect(screen.getByTestId('related-carousel').getAttribute('data-loading')).toBe('false');
  });

  it('ignores a stale response after metadata changes', async () => {
    const firstRequest = deferred<ArchiveSearchResponse>();
    const latestRequest = deferred<ArchiveSearchResponse>();
    vi.mocked(searchArchive)
      .mockReturnValueOnce(firstRequest.promise)
      .mockReturnValueOnce(latestRequest.promise);

    const { rerender } = render(
      <RelatedItems
        metadata={makeMetadata({ creator: 'First Creator' })}
        currentItemIdentifier="current-item"
      />,
    );
    await waitFor(() => expect(searchArchive).toHaveBeenCalledTimes(1));

    rerender(
      <RelatedItems
        metadata={makeMetadata({ creator: 'Latest Creator' })}
        currentItemIdentifier="current-item"
      />,
    );
    await waitFor(() => expect(searchArchive).toHaveBeenCalledTimes(2));

    await act(async () => {
      latestRequest.resolve({ response: { numFound: 1, start: 0, docs: [relatedItem] } });
      await latestRequest.promise;
    });
    expect(await screen.findByText('Latest result')).toBeTruthy();

    await act(async () => {
      firstRequest.resolve({
        response: {
          numFound: 1,
          start: 0,
          docs: [{ ...relatedItem, identifier: 'stale-item', title: 'Stale result' }],
        },
      });
      await firstRequest.promise;
    });

    expect(screen.getByText('Latest result')).toBeTruthy();
    expect(screen.queryByText('Stale result')).toBeNull();
  });
});
