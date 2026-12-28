import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LibraryItemCard } from '@/components/library/LibraryItemCard';
import { FindCard } from '@/components/shelf/FindCard';
import { type ArchiveItemSummary, type LibraryItem, MediaType } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const restricted = (mediatype: string, more: Partial<ArchiveItemSummary> = {}) =>
  ({
    identifier: 'find',
    title: 'Find',
    publicdate: '2015-01-01T00:00:00Z',
    mediatype: mediatype as MediaType,
    'access-restricted-item': 'true',
    ...more,
  }) satisfies ArchiveItemSummary;

const labelOf = (view: React.ReactElement) =>
  /itemCard:(borrow|restricted)/.exec(render(view).container.textContent ?? '')?.[1];

const CASES: readonly [string, ArchiveItemSummary, string | undefined][] = [
  ['a book of the lending library', restricted('texts', { collection: ['inlibrary'] }), 'borrow'],
  [
    'a book for print-disabled readers only',
    restricted('texts', { collection: ['printdisabled'] }),
    'restricted',
  ],
  ['a game that runs in the browser', restricted('software', { emulator: 'dosbox' }), undefined],
  ['a program without an emulator', restricted('software'), 'restricted'],
  ['a collection', restricted('collection'), undefined],
  ['crawl data', restricted('web'), 'restricted'],
  ['a film with limited access', restricted('movies'), 'restricted'],
  ['a free book', { ...restricted('texts'), 'access-restricted-item': 'false' }, undefined],
];

afterEach(cleanup);

describe.each(CASES)('the label of %s', (_name, item, label) => {
  it('is honest on a shelf', () => {
    expect(labelOf(<FindCard item={item} />)).toBe(label);
  });

  it('is honest in the library', () => {
    const saved: LibraryItem = { ...item, notes: '', tags: [], addedAt: 0, collections: [] };
    const card = (
      <LibraryItemCard
        item={saved}
        onClick={vi.fn()}
        isOpen={false}
        isSelecting={false}
        isSelected={false}
      />
    );
    expect(labelOf(card)).toBe(label);
  });
});
