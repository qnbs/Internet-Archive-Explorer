import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import WebArchiveView from '@/pages/WebArchiveView';
import { searchWaybackMachine } from '@/services/archiveService';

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
    const link = await screen.findByRole('link', { name: /January 26, 1997/ });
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
  ])('accepts the address %s', async (address) => {
    render(<WebArchiveView />);
    lookUp(address);
    await screen.findByRole('link', { name: /1997/ });
    expect(search).toHaveBeenCalledWith(address);
  });

  it.each(['example', 'two words.com', 'javascript:alert(1)', 'https://', '1.5'])(
    'explains that "%s" is no address',
    (address) => {
      render(<WebArchiveView />);
      lookUp(address);
      expect(screen.getByText('webArchive:errorInvalidUrl')).toBeTruthy();
      expect(search).not.toHaveBeenCalled();
    },
  );

  it('looks an address up again from the history', async () => {
    render(<WebArchiveView />);
    lookUp('example.com');
    fireEvent.click(await screen.findByRole('button', { name: 'https://example.com' }));
    await screen.findByRole('link', { name: /1997/ });
    expect(search).toHaveBeenLastCalledWith('https://example.com');
  });

  it('opens an address that was shared with the app', async () => {
    sessionStorage.setItem('sharedUrl', 'https://example.com/100%');
    render(<WebArchiveView />);
    await screen.findByRole('link', { name: /1997/ });
    expect(search).toHaveBeenCalledWith('https://example.com/100%');
  });
});
