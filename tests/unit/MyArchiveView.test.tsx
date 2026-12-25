import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, expect, it, vi } from 'vitest';
import MyArchiveView from '@/pages/MyArchiveView';
import { searchArchive } from '@/services/archiveService';
import { myArchiveProfileAtom } from '@/store/archive';

vi.mock('@/services/archiveService', () => ({ searchArchive: vi.fn() }));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));
vi.mock('@/pages/UploaderDetailView', () => ({ default: () => <p>profile</p> }));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const answer = (docs: object[]) =>
  ({ response: { numFound: docs.length, start: 0, docs } }) as Awaited<
    ReturnType<typeof searchArchive>
  >;
const upload = (identifier: string, uploader?: string) => ({
  identifier,
  title: identifier,
  mediatype: 'texts',
  uploader,
});

let store = createStore();
const searchFor = (name: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Provider store={store}>
        <MyArchiveView />
      </Provider>
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByRole('textbox'), { target: { value: name } });
  fireEvent.click(screen.getByRole('button', { name: 'myArchive:connect.button' }));
};

beforeEach(() => {
  localStorage.clear();
  store = createStore();
  vi.mocked(searchArchive).mockReset();
});

it('does not claim that the account is missing when the archive is out of reach', async () => {
  vi.mocked(searchArchive).mockRejectedValueOnce(new Error('offline'));
  searchFor('Ada');
  expect(await screen.findByText('common:loadFailed')).toBeTruthy();
  expect(screen.queryByText('myArchive:connect.errorTitle')).toBeNull();

  vi.mocked(searchArchive).mockResolvedValueOnce(answer([upload('one', 'ada@example.org')]));
  fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
  expect(await screen.findByText('myArchive:connect.confirmTitle')).toBeTruthy();
});

it('keeps the name for another try when nothing was found', async () => {
  vi.mocked(searchArchive).mockResolvedValueOnce(answer([]));
  searchFor('Adda');
  expect(await screen.findByText('myArchive:connect.errorTitle')).toBeTruthy();
  expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('Adda');
});

it('connects the chosen account', async () => {
  vi.mocked(searchArchive).mockResolvedValueOnce(
    answer([upload('one', 'ada@example.org'), upload('two', 'other@example.org')]),
  );
  searchFor(' Ada ');
  fireEvent.click(await screen.findByRole('radio', { name: 'other@example.org' }));
  fireEvent.click(screen.getByRole('button', { name: 'myArchive:connect.confirmButton' }));
  expect(await screen.findByText('profile')).toBeTruthy();
  expect(store.get(myArchiveProfileAtom)).toMatchObject({
    name: 'Ada',
    searchIdentifier: 'other@example.org',
    type: 'uploader',
  });
});

it('takes the name itself when no account stands at the finds', async () => {
  vi.mocked(searchArchive).mockResolvedValueOnce(answer([upload('one')]));
  searchFor('Ada');
  fireEvent.click(await screen.findByRole('button', { name: 'myArchive:connect.confirmButton' }));
  expect(store.get(myArchiveProfileAtom)?.searchIdentifier).toBe('Ada');
});

it('takes the known profile that belongs to the chosen account, not to the name', async () => {
  vi.mocked(searchArchive).mockResolvedValueOnce(answer([upload('one', 'The LEGO Archive')]));
  searchFor('jakej');
  fireEvent.click(await screen.findByRole('button', { name: 'myArchive:connect.confirmButton' }));
  const profile = store.get(myArchiveProfileAtom);
  expect(profile?.curatedData?.searchUploader).toBe('The LEGO Archive');
});

it('moves the focus to the question when the uploads arrive', async () => {
  vi.mocked(searchArchive).mockResolvedValueOnce(answer([upload('one', 'ada@example.org')]));
  searchFor('Ada');
  const heading = await screen.findByRole('heading', { name: 'myArchive:connect.confirmTitle' });
  expect(document.activeElement).toBe(heading);
});

it('searches again when the same name is sent once more', async () => {
  vi.mocked(searchArchive).mockResolvedValueOnce(answer([]));
  searchFor('Ada');
  await screen.findByText('myArchive:connect.errorTitle');
  vi.mocked(searchArchive).mockResolvedValueOnce(answer([upload('one', 'ada@example.org')]));
  fireEvent.click(screen.getByRole('button', { name: 'myArchive:connect.button' }));
  expect(await screen.findByText('myArchive:connect.confirmTitle')).toBeTruthy();
});

it('moves the focus to the form on the way back', async () => {
  vi.mocked(searchArchive).mockResolvedValueOnce(answer([upload('one', 'ada@example.org')]));
  searchFor('Ada');
  const back = await screen.findByRole('button', { name: 'myArchive:connect.otherName' });
  back.focus();
  fireEvent.click(back);
  const heading = screen.getByRole('heading', { name: 'myArchive:connect.title' });
  expect(document.activeElement).toBe(heading);
});
