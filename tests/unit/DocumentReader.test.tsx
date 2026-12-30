import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DocumentReader } from '@/components/scriptorium/DocumentReader';
import { WorkspacePanel } from '@/components/scriptorium/WorkspacePanel';
import { getItemPlainText } from '@/services/archiveService';
import { MediaType } from '@/types';

vi.mock('@/services/archiveService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/services/archiveService')>();
  return {
    ...actual,
    getItemPlainText: vi.fn().mockResolvedValue('<script>alert(1)</script> plain'),
  };
});

const saveNote = vi.hoisted(() => vi.fn());
const updateRestriction = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/useWorksets', () => ({
  useWorksets: () => ({
    updateDocumentNotes: saveNote,
    updateDocumentRestriction: updateRestriction,
  }),
}));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/components/AIToolsTab', () => ({
  AIToolsTab: ({ textContent }: { textContent: string | null }) => (
    <p>{textContent ? `Analyze ${textContent}` : 'Nothing to analyze'}</p>
  ),
}));

vi.mock('@/components/scriptorium/DocumentSearchBar', () => ({
  DocumentSearchBar: () => null,
}));

vi.mock('@/components/RichTextEditor', () => ({
  RichTextEditor: ({ onChange }: { onChange: (text: string) => void }) => (
    <button type="button" onClick={() => onChange('Draft')}>
      Edit note
    </button>
  ),
}));

describe('DocumentReader', () => {
  it('renders hostile archive plain text as inert text nodes', async () => {
    render(
      <DocumentReader
        document={{
          identifier: 'x',
          title: 'Doc',
          publicdate: '2020',
          mediatype: MediaType.Texts,
          notes: '',
          worksetId: 'w1',
        }}
        onBack={() => undefined}
      />,
    );

    expect(await screen.findByText('<script>alert(1)</script> plain')).toBeTruthy();
    expect(document.querySelector('script')).toBeNull();
  });
});

it('offers another try when the text cannot be loaded', async () => {
  vi.mocked(getItemPlainText).mockRejectedValueOnce(new Error('raw text'));
  const book = { identifier: 'y', title: 'Doc', publicdate: '2020', mediatype: MediaType.Texts };
  render(
    <DocumentReader document={{ ...book, worksetId: 'w', notes: '' }} onBack={() => undefined} />,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'common:retry' }));
  expect(await screen.findByText(/plain/)).toBeTruthy();
});

it('never offers the previous text to AI while the next document loads', async () => {
  const book = {
    identifier: 'a',
    title: 'Doc',
    publicdate: '2020',
    mediatype: MediaType.Texts,
    worksetId: 'w',
    notes: '',
  };
  const next = { ...book, identifier: 'b' };
  const workset = { id: 'w', name: 'Test', documents: [book, next] };
  const view = (selectedDocument: typeof book) => (
    <WorkspacePanel
      workset={workset}
      selectedDocument={selectedDocument}
      onSelectDocument={vi.fn()}
      onBack={vi.fn()}
    />
  );
  vi.mocked(getItemPlainText)
    .mockResolvedValueOnce('First')
    .mockReturnValueOnce(new Promise(() => undefined));
  const page = render(view(book));
  await screen.findByText('First');
  // Nothing may be sent before the tools are opened.
  expect(screen.queryByText('Analyze First')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'scriptorium:reader.tabAi' }));
  expect(screen.getByText('Analyze First')).toBeTruthy();
  fireEvent.click(screen.getByText('Edit note'));
  page.rerender(view(next));
  fireEvent.click(screen.getByRole('button', { name: 'scriptorium:reader.tabAi' }));
  expect(screen.queryByText('Analyze First')).toBeNull();
  expect(screen.getByText('Nothing to analyze')).toBeTruthy();
  expect(saveNote).toHaveBeenCalledWith({ worksetId: 'w', documentId: 'a', notes: 'Draft' });
});

it('aborts in-flight OCR requests on document switch and discards stale responses', async () => {
  const signals: AbortSignal[] = [];
  let resolveFirst: (text: string) => void = () => undefined;
  let resolveSecond: (text: string) => void = () => undefined;
  vi.mocked(getItemPlainText)
    .mockImplementationOnce((_id, options) => {
      if (options?.signal) signals.push(options.signal);
      return new Promise((resolve) => {
        resolveFirst = resolve;
      });
    })
    .mockImplementationOnce((_id, options) => {
      if (options?.signal) signals.push(options.signal);
      return new Promise((resolve) => {
        resolveSecond = resolve;
      });
    });

  const first = {
    identifier: 'doc-a',
    title: 'Doc A',
    publicdate: '2020',
    mediatype: MediaType.Texts,
    worksetId: 'w',
    notes: '',
  };
  const second = { ...first, identifier: 'doc-b', title: 'Doc B' };

  const view = render(<DocumentReader document={first} onBack={vi.fn()} />);
  view.rerender(<DocumentReader document={second} onBack={vi.fn()} />);

  expect(signals[0]?.aborted).toBe(true);
  resolveFirst('Stale text from Doc A');
  resolveSecond('Fresh text from Doc B');

  expect(await screen.findByText('Fresh text from Doc B')).toBeTruthy();
  expect(screen.queryByText('Stale text from Doc A')).toBeNull();
});

it('keeps restricted book references editable without auto-fetching OCR and keeps recheck button mounted while checking', async () => {
  vi.mocked(getItemPlainText).mockClear();
  let resolveRecheck: (text: string) => void = () => undefined;
  vi.mocked(getItemPlainText).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveRecheck = resolve;
      }),
  );

  const restrictedDoc = {
    identifier: 'restricted-ref',
    title: 'Restricted Reference',
    publicdate: '2020',
    mediatype: MediaType.Texts,
    'access-restricted-item': 'true' as const,
    worksetId: 'w',
    notes: 'My saved note',
  };

  render(<DocumentReader document={restrictedDoc} onBack={vi.fn()} />);
  expect(screen.getByText('scriptorium:reader.restrictedTitle')).toBeTruthy();
  expect(getItemPlainText).not.toHaveBeenCalled();

  // Notes remain editable
  fireEvent.click(screen.getByRole('button', { name: 'Edit note' }));

  // Explicit recheck keeps notice and button mounted with disabled checking state
  const recheckButton = screen.getByRole('button', { name: 'books:lending.refreshMetadata' });
  recheckButton.focus();
  fireEvent.click(recheckButton);
  expect(screen.getByText('scriptorium:reader.restrictedTitle')).toBeTruthy();
  expect((recheckButton as HTMLButtonElement).disabled).toBe(true);
  expect(getItemPlainText).toHaveBeenCalledWith(
    'restricted-ref',
    expect.objectContaining({ forceRefresh: true }),
  );

  resolveRecheck('Now public text');
  expect(await screen.findByText('Now public text')).toBeTruthy();
  expect(updateRestriction).toHaveBeenCalledWith({
    worksetId: 'w',
    documentId: 'restricted-ref',
    restricted: false,
  });
});

describe('reading aloud', () => {
  const book = {
    identifier: 'r',
    title: 'Doc',
    publicdate: '2020',
    mediatype: MediaType.Texts,
    worksetId: 'w',
    notes: '',
    language: 'eng',
  };
  const start = () => screen.queryByRole('button', { name: 'readAloud:start' });
  const show = (document: typeof book & { 'access-restricted-item'?: 'true' }) =>
    render(<DocumentReader document={document} onBack={vi.fn()} />);

  it('is offered for a text that is there', async () => {
    vi.mocked(getItemPlainText).mockResolvedValueOnce('A text to hear.');
    show(book);
    expect(start()).toBeNull();
    expect(await screen.findByText('A text to hear.')).toBeTruthy();
    expect(start()).toBeTruthy();
  });

  it('is not offered for a book that can only be borrowed', () => {
    vi.mocked(getItemPlainText).mockClear();
    show({ ...book, 'access-restricted-item': 'true' });
    expect(screen.getByText('scriptorium:reader.restrictedTitle')).toBeTruthy();
    expect(start()).toBeNull();
    expect(getItemPlainText).not.toHaveBeenCalled();
  });

  it('is not offered for a text that could not be loaded', async () => {
    vi.mocked(getItemPlainText).mockRejectedValueOnce(new Error('busy'));
    show(book);
    expect(await screen.findByRole('button', { name: 'common:retry' })).toBeTruthy();
    expect(start()).toBeNull();
  });
});
