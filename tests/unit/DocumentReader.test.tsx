import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DocumentReader } from '@/components/scriptorium/DocumentReader';
import { WorkspacePanel } from '@/components/scriptorium/WorkspacePanel';
import { getItemPlainText } from '@/services/archiveService';
import { MediaType } from '@/types';

vi.mock('@/services/archiveService', () => ({
  getItemPlainText: vi.fn().mockResolvedValue('<script>alert(1)</script> plain'),
}));

const saveNote = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/useWorksets', () => ({
  useWorksets: () => ({
    updateDocumentNotes: saveNote,
  }),
}));

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/components/scriptorium/AnalysisToolbar', () => ({
  AnalysisToolbar: ({ textContent }: { textContent: string }) => (
    <button type="button">Analyze {textContent === 'First' ? 'First' : 'document'}</button>
  ),
}));

vi.mock('@/components/scriptorium/DocumentSearchBar', () => ({
  DocumentSearchBar: () => null,
}));

vi.mock('@/components/scriptorium/ResizablePanel', () => ({
  ResizablePanel: ({ panelA, panelB }: { panelA: React.ReactNode; panelB: React.ReactNode }) => (
    <div>
      {panelA}
      {panelB}
    </div>
  ),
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
  expect(await screen.findByText('Analyze First')).toBeTruthy();
  fireEvent.click(screen.getByText('Edit note'));
  page.rerender(view(next));
  expect(screen.queryByText('Analyze First')).toBeNull();
  expect(saveNote).toHaveBeenCalledWith({ worksetId: 'w', documentId: 'a', notes: 'Draft' });
});
