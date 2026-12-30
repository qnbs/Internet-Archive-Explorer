import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RelatedItems } from '@/components/RelatedItems';
import { searchArchive } from '@/services/archiveService';
import type { ArchiveItemSummary, ArchiveMetadata } from '@/types';
import { MediaType } from '@/types';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string, values?: Record<string, string>) =>
    values?.name ? `${key} ${values.name}` : key;
  return { useLanguage: () => ({ t, language: 'en' }) };
});
vi.mock('@/services/archiveService', () => ({ searchArchive: vi.fn() }));
vi.mock('@/components/shelf/FindCard', async (load) => ({
  ...(await load<object>()),
  FindCard: ({ item }: { item: ArchiveItemSummary }) => <span>{item.title}</span>,
}));

const find = (title: string, extra: Partial<ArchiveItemSummary> = {}): ArchiveItemSummary => ({
  identifier: title,
  title,
  publicdate: '',
  mediatype: MediaType.Movies,
  collection: ['prelinger'],
  ...extra,
});
const many = (name: string, extra?: Partial<ArchiveItemSummary>) =>
  ['one', 'two', 'three', 'four', 'five', 'six'].map((word) => find(`${name} ${word}`, extra));

type Answers = Partial<Record<'creator' | 'subject' | 'collection', ArchiveItemSummary[] | Error>>;
/** Answers by what the search begins with. */
const answerWith = (answers: Answers) =>
  vi.mocked(searchArchive).mockImplementation(async (query) => {
    const field = query.slice(0, query.indexOf(':')) as keyof Answers;
    const docs = answers[field] ?? [];
    if (docs instanceof Error) throw docs;
    return { response: { numFound: docs.length, start: 0, docs } };
  });

const metadataOf = (extra: Partial<ArchiveMetadata['metadata']>): ArchiveMetadata => ({
  metadata: {
    identifier: 'own',
    title: 'Own',
    publicdate: '',
    mediatype: MediaType.Movies,
    collection: 'prelinger',
    ...extra,
  },
  files: [],
});

const show = (extra: Partial<ArchiveMetadata['metadata']> = {}) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const element = () => (
    <QueryClientProvider client={client}>
      <RelatedItems metadata={metadataOf(extra)} />
    </QueryClientProvider>
  );
  const view = render(element());
  return { ...view, again: () => render(element()) };
};

const rows = () => screen.queryAllByRole('region').map((row) => row.getAttribute('aria-label'));
const BY_CASTLE = 'modals:details.alsoBy Castle Films';

describe('RelatedItems', () => {
  beforeEach(() => {
    vi.mocked(searchArchive).mockReset();
  });

  it('says why a find is there, and names the topics', async () => {
    answerWith({
      creator: many('Castle'),
      subject: [find('Castle one', { subject: 'Trains' }), find('Rails', { subject: 'trains' })],
    });
    show({ creator: 'Castle Films', subject: ['Trains', 'Bananas'] });
    expect(await screen.findByText('Rails')).toBeTruthy();
    expect(rows()).toEqual([BY_CASTLE, 'modals:details.sameTopic']);
    expect(screen.getByText('Trains')).toBeTruthy();
    // The title of the dialog is the second level.
    expect(screen.queryAllByRole('heading', { level: 2 })).toEqual([]);
    expect(screen.getAllByRole('heading', { level: 3 }).length).toBeGreaterThan(0);
    // It already stands in the row above.
    expect(screen.getAllByText('Castle one')).toHaveLength(1);
    expect(searchArchive).toHaveBeenCalledTimes(2);
  });

  it('shows a work in one row only, also if another row found another copy', async () => {
    const copy = (identifier: string) =>
      find('The Great Gatsby', { identifier, creator: 'Fitzgerald', subject: 'Trains' });
    answerWith({
      creator: [copy('first')],
      subject: [copy('second'), find('Rails', { subject: 'Trains' })],
      collection: [copy('third'), find('Rails', { identifier: 'rails-again' }), find('Museum')],
    });
    show({ creator: 'Castle Films', subject: 'Trains' });
    expect(await screen.findByText('Museum')).toBeTruthy();
    expect(screen.getAllByText('The Great Gatsby')).toHaveLength(1);
    expect(screen.getAllByText('Rails')).toHaveLength(1);
  });

  it('only turns to the collection if there is too little else', async () => {
    answerWith({ creator: [find('Castle')], collection: [find('Castle'), ...many('Museum')] });
    show({ creator: 'Castle Films' });
    expect(await screen.findByText('Museum one')).toBeTruthy();
    expect(rows()).toEqual([BY_CASTLE, 'modals:details.sameCollection']);
    expect(screen.getAllByText('Castle')).toHaveLength(1);
  });

  it('says so if nothing goes with a find, without asking when there is nothing to go by', () => {
    show({ collection: 'opensource_movies' });
    expect(
      screen.getByRole('heading', { level: 3, name: 'modals:details.noSimilar' }),
    ).toBeTruthy();
    expect(searchArchive).not.toHaveBeenCalled();
  });

  it('offers to try again next to the row that failed, and keeps the other', async () => {
    answerWith({ creator: new Error('offline'), subject: many('Rails', { subject: 'Trains' }) });
    show({ creator: 'Castle Films', subject: 'Trains' });
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(await screen.findByText('Rails one')).toBeTruthy();

    answerWith({ creator: many('Castle') });
    fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
    expect(await screen.findByText('Castle one')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('does not ask again when the same find is opened again', async () => {
    answerWith({ creator: many('Castle') });
    const { unmount, again } = show({ creator: 'Castle Films' });
    await screen.findByText('Castle one');
    unmount();
    again();
    expect(screen.getByText('Castle one')).toBeTruthy();
    expect(searchArchive).toHaveBeenCalledTimes(1);
  });

  it('ends its requests when the details are closed', async () => {
    vi.mocked(searchArchive).mockReturnValue(new Promise<never>(() => undefined));
    const { unmount } = show({ creator: 'Castle Films' });
    await waitFor(() => expect(searchArchive).toHaveBeenCalled());
    unmount();
    const [, , , , , options] = vi.mocked(searchArchive).mock.calls[0] ?? [];
    expect(options?.signal?.aborted).toBe(true);
  });
});
