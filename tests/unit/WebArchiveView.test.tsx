import { fireEvent, render, screen } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebArchiveView from '@/pages/WebArchiveView';
import { searchWaybackMachine } from '@/services/archiveService';
import { sharedAddressAtom } from '@/store/app';

vi.mock('@/hooks/useLanguage', () => {
  const t = (key: string) => key;
  return { useLanguage: () => ({ language: 'en', t }) };
});
vi.mock('@/services/archiveService', () => ({ searchWaybackMachine: vi.fn() }));

const search = vi.mocked(searchWaybackMachine);

const lookUp = (address: string) => {
  const field = screen.getByPlaceholderText('webArchive:urlPlaceholder');
  fireEvent.change(field, { target: { value: address } });
  fireEvent.submit(field.closest('form') as HTMLFormElement);
};

beforeEach(() => {
  search.mockResolvedValue([['19970126045828', 'http://example.com/']]);
});

afterEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

describe('WebArchiveView', () => {
  it('shows when the snapshot was taken', async () => {
    render(<WebArchiveView />);
    lookUp('example.com');
    // The view shows local time, so the expected text depends on where the test runs.
    const taken = new Date('1997-01-26T04:58:28Z').toLocaleString('en', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const link = await screen.findByRole('link', { name: taken });
    expect(link.getAttribute('href')).toBe(
      'https://web.archive.org/web/19970126045828/http://example.com/',
    );
  });

  it.each([
    'example.com',
    'en.wikipedia.org/wiki/Cassette_tape',
    'https://example.com/page?x=1',
    'http://www.example.co.uk',
    'https://bücher.example',
    'example.com:8080/path',
    'example.com.',
    'https://192.0.2.1/index.html',
    'https://[2001:db8::1]/',
  ])('accepts the address %s', async (address) => {
    render(<WebArchiveView />);
    lookUp(address);
    await screen.findByRole('link', { name: /1997/ });
    expect(search).toHaveBeenCalledWith(address);
  });

  it.each([
    'example',
    'two words.com',
    'javascript:alert(1)',
    'https://',
    '1.5',
    '1.5/1.0.0.5',
    'mailto:a@example.com',
    'ftp://example.com',
  ])('explains that "%s" is no address', (address) => {
    render(<WebArchiveView />);
    lookUp(address);
    expect(screen.getByText('webArchive:errorInvalidUrl')).toBeTruthy();
    expect(search).not.toHaveBeenCalled();
  });

  it.each([
    ['example.com', 'https://example.com'],
    ['HTTPS://Example.com/Page', 'https://example.com/Page'],
  ])('looks %s up again from the history', async (typed, stored) => {
    render(<WebArchiveView />);
    lookUp(typed);
    fireEvent.click(await screen.findByRole('button', { name: stored }));
    await screen.findByRole('link', { name: /1997/ });
    expect(search).toHaveBeenLastCalledWith(stored);
  });

  it('opens an address that was shared with the app', async () => {
    getDefaultStore().set(sharedAddressAtom, 'https://example.com/100%');
    render(<WebArchiveView />);
    await screen.findByRole('link', { name: /1997/ });
    expect(search).toHaveBeenCalledWith('https://example.com/100%');
  });
});
