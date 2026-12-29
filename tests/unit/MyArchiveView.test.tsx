import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, expect, it, vi } from 'vitest';
import MyArchiveView from '@/pages/MyArchiveView';
import { getAccountUploads, searchArchive } from '@/services/archiveService';
import { myArchiveProfileAtom } from '@/store/archive';
import type { AccountUploads, OwnAccountActions, Profile } from '@/types';

vi.mock('@/services/archiveService', () => ({
  searchArchive: vi.fn(),
  getAccountUploads: vi.fn(),
}));
vi.mock('@/services/searchCache', () => ({
  buildSearchCacheKey: () => 'key',
  getCachedSearchEntry: async () => undefined,
  setCachedSearchResult: async () => undefined,
}));
vi.mock('@/pages/UploaderDetailView', () => ({
  default: ({ profile, ownAccount }: { profile: Profile; ownAccount: OwnAccountActions }) => (
    <>
      <p>profile of {profile.searchIdentifier}</p>
      <button type="button" onClick={ownAccount.onChange}>
        change
      </button>
      <button type="button" onClick={ownAccount.onForget}>
        forget
      </button>
    </>
  ),
}));
const addToast = vi.fn();
vi.mock('@/contexts/ToastContext', () => ({ useToast: () => ({ addToast }) }));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', t: (key: string) => key }),
}));

const docs = [{ identifier: 'one', title: 'one', mediatype: 'texts' }];
const found = (finds: object[]) => ({ numFound: finds.length, start: 0, docs: finds });
const ada = {
  account: { id: '@ada_l', name: 'Ada L', since: '2014-02-03' },
  counts: { texts: 1 },
  response: found(docs),
} as unknown as AccountUploads;
const works = (finds: object[]) =>
  ({ response: found(finds) }) as Awaited<ReturnType<typeof searchArchive>>;

let store = createStore();
const open = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <Provider store={store}>
        <MyArchiveView />
      </Provider>
    </QueryClientProvider>,
  );
};
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const searchFor = (name: string) => {
  fireEvent.change(screen.getByRole('textbox'), { target: { value: name } });
  press('myArchive:connect.button');
};

beforeEach(() => {
  localStorage.clear();
  store = createStore();
  addToast.mockReset();
  vi.mocked(searchArchive).mockReset();
  vi.mocked(getAccountUploads).mockReset();
});

it('keeps the exact account, and only after a yes', async () => {
  vi.mocked(getAccountUploads).mockResolvedValueOnce(ada);
  open();
  searchFor(' https://archive.org/details/@Ada_L?tab=uploads ');
  const heading = await screen.findByRole('heading', { name: 'myArchive:connect.confirmTitle' });
  expect(document.activeElement).toBe(heading);
  expect(vi.mocked(getAccountUploads).mock.calls[0][0]).toBe('@ada_l');
  expect(store.get(myArchiveProfileAtom)).toBeNull();
  press('myArchive:connect.confirmButton');
  expect(store.get(myArchiveProfileAtom)).toEqual({
    name: 'Ada L',
    searchIdentifier: '@ada_l',
    type: 'uploader',
  });
  expect(screen.getByText('profile of @ada_l')).toBeTruthy();
});

it('never sends an email address', () => {
  open();
  searchFor('ada@example.org');
  expect(screen.getByRole('alert').textContent).toBe('myArchive:connect.noEmail');
  expect(getAccountUploads).not.toHaveBeenCalled();
  expect(searchArchive).not.toHaveBeenCalled();
});

it('looks for works by that name only when somebody asks for it', async () => {
  vi.mocked(getAccountUploads).mockResolvedValueOnce(null);
  vi.mocked(searchArchive).mockResolvedValueOnce(works(docs));
  open();
  searchFor('Ada "L"');
  expect(await screen.findByText('myArchive:connect.missingTitle')).toBeTruthy();
  expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('Ada "L"');
  expect(searchArchive).not.toHaveBeenCalled();
  press('myArchive:connect.searchWorks');
  await screen.findByRole('heading', { name: 'myArchive:connect.worksTitle' });
  expect(vi.mocked(searchArchive).mock.calls[0][0]).toBe('creator:("Ada \\"L\\"")');
  press('myArchive:connect.confirmButton');
  expect(store.get(myArchiveProfileAtom)).toMatchObject({ name: 'Ada "L"', type: 'creator' });
});

it('looks for the name in a pasted address, not for the address', async () => {
  vi.mocked(getAccountUploads).mockResolvedValueOnce(null);
  vi.mocked(searchArchive).mockResolvedValueOnce(works(docs));
  open();
  searchFor('https://archive.org/details/@ada_l?tab=uploads');
  await screen.findByText('myArchive:connect.missingTitle');
  press('myArchive:connect.searchWorks');
  await screen.findByRole('heading', { name: 'myArchive:connect.worksTitle' });
  expect(vi.mocked(searchArchive).mock.calls[0][0]).toBe('creator:("ada_l")');
});

it('does not claim that the account is missing when the archive is out of reach', async () => {
  vi.mocked(getAccountUploads).mockRejectedValueOnce(new Error('offline'));
  open();
  searchFor('ada_l');
  expect(await screen.findByText('common:loadFailed')).toBeTruthy();
  expect(screen.queryByText('myArchive:connect.missingTitle')).toBeNull();
  vi.mocked(getAccountUploads).mockResolvedValueOnce(ada);
  press('common:retry');
  expect(await screen.findByText('myArchive:connect.confirmTitle')).toBeTruthy();
});

it('says only that it failed when the same name is out of reach the second time', async () => {
  vi.mocked(getAccountUploads).mockResolvedValueOnce(null);
  open();
  searchFor('ada_l');
  await screen.findByText('myArchive:connect.missingTitle');
  vi.mocked(getAccountUploads).mockRejectedValueOnce(new Error('offline'));
  press('myArchive:connect.button');
  expect(await screen.findByText('common:loadFailed')).toBeTruthy();
  expect(screen.queryByText('myArchive:connect.missingTitle')).toBeNull();
});

it('shows that it looks for works and does not start over', async () => {
  vi.mocked(getAccountUploads).mockResolvedValueOnce(null);
  let answer: (found: Awaited<ReturnType<typeof searchArchive>>) => void = () => undefined;
  vi.mocked(searchArchive).mockReturnValueOnce(
    new Promise((resolve) => {
      answer = resolve;
    }),
  );
  open();
  searchFor('Ada');
  await screen.findByText('myArchive:connect.missingTitle');
  press('myArchive:connect.searchWorks');
  await waitFor(() => expect(searchArchive).toHaveBeenCalled());
  press('myArchive:connect.searching');
  expect(getAccountUploads).toHaveBeenCalledTimes(1);
  answer(works(docs));
  await screen.findByRole('heading', { name: 'myArchive:connect.worksTitle' });
});

it('searches again when the same name is sent once more', async () => {
  vi.mocked(getAccountUploads).mockResolvedValueOnce(null);
  open();
  searchFor('ada_l');
  await screen.findByText('myArchive:connect.missingTitle');
  vi.mocked(getAccountUploads).mockResolvedValueOnce(ada);
  press('myArchive:connect.button');
  expect(await screen.findByText('myArchive:connect.confirmTitle')).toBeTruthy();
});

it('moves the focus to the form on the way back', async () => {
  vi.mocked(getAccountUploads).mockResolvedValueOnce(ada);
  open();
  searchFor('ada_l');
  const back = await screen.findByRole('button', { name: 'myArchive:connect.otherName' });
  back.focus();
  fireEvent.click(back);
  const heading = screen.getByRole('heading', { name: 'myArchive:connect.title' });
  expect(document.activeElement).toBe(heading);
});

const grace: Profile = { name: 'Grace', searchIdentifier: '@grace', type: 'uploader' };

it('keeps the account until another one is confirmed', async () => {
  store.set(myArchiveProfileAtom, grace);
  open();
  press('change');
  expect(store.get(myArchiveProfileAtom)).toEqual(grace);
  press('myArchive:connect.keep');
  expect(screen.getByText('profile of @grace')).toBeTruthy();

  press('change');
  vi.mocked(getAccountUploads).mockResolvedValueOnce(ada);
  searchFor('ada_l');
  await screen.findByText('myArchive:connect.confirmTitle');
  expect(store.get(myArchiveProfileAtom)).toEqual(grace);
  press('myArchive:connect.confirmButton');
  expect(screen.getByText('profile of @ada_l')).toBeTruthy();
});

it('forgets the account on this device and says so', () => {
  store.set(myArchiveProfileAtom, grace);
  open();
  press('forget');
  expect(store.get(myArchiveProfileAtom)).toBeNull();
  expect(addToast).toHaveBeenCalledWith('myArchive:dashboard.forgotten', 'info');
  expect(screen.getByRole('heading', { name: 'myArchive:connect.title' })).toBeTruthy();
});
