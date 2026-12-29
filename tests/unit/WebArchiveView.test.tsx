import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import WebArchiveView from '@/pages/WebArchiveView';
import { getClosestSnapshot } from '@/services/archiveService';
import { sharedAddressAtom } from '@/store/app';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key.replace('webArchive:', '');
  return { useLanguage: () => ({ language: 'en', t }) };
});
vi.mock('@/services/archiveService', () => ({ getClosestSnapshot: vi.fn() }));

const closest = vi.mocked(getClosestSnapshot);
/** The dates that were asked for, in order. */
const asked = () => closest.mock.calls.map(([, date]) => date);

const show = (shared: string | null = null) => {
  const store = createStore();
  store.set(sharedAddressAtom, shared);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: 0 } } })}>
      <Provider store={store}>
        <WebArchiveView />
      </Provider>
    </QueryClientProvider>,
  );
};
const press = async (name: string) => fireEvent.click(await screen.findByRole('button', { name }));
const lookUp = (address: string) => {
  fireEvent.change(screen.getByLabelText('address'), { target: { value: address } });
  fireEvent.click(screen.getByRole('button', { name: 'lookUp' }));
};
const openLink = () => screen.findByRole('link', { name: 'openCopy' });

beforeEach(() => {
  localStorage.clear();
  closest.mockReset();
  closest.mockImplementation(async (_address, date) => {
    if (!date) return '20040312000000';
    return date === '19960101' ? '20020120142510' : `${date.padEnd(8, '0')}081500`;
  });
});

describe('WebArchiveView', () => {
  it('shows the newest copy with two small requests', async () => {
    show();
    lookUp('example.com');
    expect((await openLink()).getAttribute('href')).toBe(
      'https://web.archive.org/web/20040312000000/https://example.com',
    );
    expect(screen.getByText('March 12, 2004')).toBeTruthy();
    await screen.findByRole('button', { name: '2002' });
    expect(screen.queryByRole('button', { name: '2005' })).toBeNull();
    expect(asked()).toEqual(['', '19960101']);
  });

  it('goes from the year to the month and the day, one request each', async () => {
    show();
    lookUp('example.com');
    await press('2003');
    await screen.findByText('July 2, 2003');
    expect(document.activeElement?.tagName).toBe('FIELDSET');
    await press('February 2003');
    await screen.findByText('February 15, 2003');
    await press('February 14, 2003');
    await screen.findByText('February 14, 2003');
    expect(asked().slice(2)).toEqual(['20030702120000', '20030215000000', '20030214120000']);
    await press('allYears');
    await screen.findByRole('button', { name: '2002' });
    expect(asked()).toHaveLength(5);
  });

  it('says so when the closest copy is from another time', async () => {
    closest.mockImplementation(async (_address, date) =>
      date === '19960101' ? '20020120142510' : '20040312000000',
    );
    show();
    lookUp('example.com');
    await press('2003');
    await screen.findByText('nothingFrom');
    expect(screen.getByText('March 12, 2004')).toBeTruthy();
  });

  it('offers the start page of the site when a page is not saved', async () => {
    closest.mockResolvedValueOnce(null);
    show();
    lookUp('example.com/lost?a=1');
    await screen.findByRole('heading', { name: 'noCopy' });
    expect(closest).toHaveBeenCalledTimes(1);
    await press('lookUpSite');
    await openLink();
    expect(closest).toHaveBeenLastCalledWith('https://example.com', '19960101', expect.anything());
  });

  it('can try again after an error', async () => {
    closest.mockRejectedValueOnce(new Error('down'));
    show();
    lookUp('example.com');
    await press('common:retry');
    await openLink();
  });

  it.each([
    ['example.com', 'https://example.com'],
    ['HTTPS://Example.com/Page', 'https://example.com/Page'],
    ['en.wikipedia.org/wiki/Cassette_tape', 'https://en.wikipedia.org/wiki/Cassette_tape'],
    ['http://www.example.co.uk', 'http://www.example.co.uk'],
    ['https://bücher.example', 'https://bücher.example'],
    ['https://192.0.2.1/index.html', 'https://192.0.2.1/index.html'],
    ['https://[2001:db8::1]/', 'https://[2001:db8::1]/'],
  ])('looks up the address %s', async (typed, address) => {
    show();
    lookUp(typed);
    await openLink();
    expect(closest.mock.calls[0][0]).toBe(address);
  });

  it.each([
    '',
    'example',
    'two words.com',
    'javascript:alert(1)',
    'https://',
    '1.5',
    'mailto:a@example.com',
    'ftp://example.com',
  ])('explains that "%s" is no address', (address) => {
    show();
    lookUp(address);
    expect(screen.getByRole('alert').textContent).toBe('invalidAddress');
    expect(screen.getByLabelText('address').getAttribute('aria-invalid')).toBe('true');
    expect(closest).not.toHaveBeenCalled();
  });

  it('keeps what was looked up, and forgets it on request', async () => {
    show();
    lookUp('example.com');
    await openLink();
    lookUp('example.org');
    await press('https://example.com');
    await waitFor(() =>
      expect(screen.getByLabelText('address')).toHaveProperty('value', 'https://example.com'),
    );
    expect(screen.getByRole('button', { name: 'https://example.org' })).toBeTruthy();
    await press('clearHistory');
    expect(screen.queryByText('searchHistory')).toBeNull();
    expect(localStorage.getItem('wayback-history')).toBe('[]');
  });

  it('opens an address that was shared with the app', async () => {
    show('https://example.com/100%');
    expect((await openLink()).getAttribute('href')).toContain('https://example.com/100%');
  });
});
