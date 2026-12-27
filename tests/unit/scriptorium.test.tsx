import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createStore, Provider } from 'jotai';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AddDocumentModal } from '@/components/scriptorium/AddDocumentModal';
import { DocumentListItem } from '@/components/scriptorium/DocumentListItem';
import { ScriptoriumHub } from '@/components/scriptorium/ScriptoriumHub';
import { ToastProvider } from '@/contexts/ToastContext';
import ScriptoriumView from '@/pages/ScriptoriumView';
import { searchArchive } from '@/services/archiveService';
import { worksetsAtom } from '@/store/scriptorium';
import { MediaType, type Workset, type WorksetDocument } from '@/types';

vi.mock('@/services/archiveService', () => ({
  searchArchive: vi.fn(),
  getItemPlainText: vi.fn(),
}));
vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({
    language: 'de',
    t: (key: string, values?: Record<string, string | number>) => {
      if (values?.name) return `${key} ${values.name}`;
      if (values?.title) return `${key} ${values.title}`;
      if (values?.worksetName) return `${key} ${values.worksetName}`;
      return key;
    },
  }),
}));

const sampleDoc: WorksetDocument = {
  identifier: 'doc-1',
  title: 'A Very Long Manuscript Title About Historical Botany',
  creator: ['Clara Lindner', 'Archive Press'],
  publicdate: '2020-01-01T00:00:00Z',
  mediatype: MediaType.Texts,
  notes: '',
  worksetId: 'ws-1',
};

const sampleWorkset: Workset = {
  id: 'ws-1',
  name: 'Botany Notes',
  documents: [sampleDoc],
};

let store = createStore();
const renderWithProviders = (content: ReactNode) =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <Provider store={store}>
        <ToastProvider>{content}</ToastProvider>
      </Provider>
    </QueryClientProvider>,
  );

describe('Scriptorium design system, accessibility, and search (#117)', () => {
  beforeEach(() => {
    localStorage.clear();
    store = createStore();
    vi.mocked(searchArchive).mockReset();
  });

  it('renders workset controls as sibling buttons (no nested buttons) with visible rename and delete actions', () => {
    const onSelect = vi.fn();
    const onRename = vi.fn();
    const onDelete = vi.fn();
    const onCreate = vi.fn();

    renderWithProviders(
      <ScriptoriumHub
        worksets={[sampleWorkset]}
        onSelectWorkset={onSelect}
        onCreateWorkset={onCreate}
        onDeleteWorkset={onDelete}
        onRenameWorkset={onRename}
      />,
    );

    const openBtn = screen.getByRole('button', { name: 'scriptorium:openWorkset Botany Notes' });
    const renameBtn = screen.getByRole('button', {
      name: 'scriptorium:renameWorkset: Botany Notes',
    });
    const deleteBtn = screen.getByRole('button', { name: 'common:delete: Botany Notes' });

    // No nested interactive controls inside the open button
    expect(openBtn.contains(renameBtn)).toBe(false);
    expect(openBtn.contains(deleteBtn)).toBe(false);

    fireEvent.click(openBtn);
    expect(onSelect).toHaveBeenCalledWith(sampleWorkset);

    fireEvent.click(renameBtn);
    const editInput = screen.getByLabelText('scriptorium:renameWorkset');
    fireEvent.change(editInput, { target: { value: 'Botany 1900' } });
    fireEvent.keyDown(editInput, { key: 'Enter' });
    expect(onRename).toHaveBeenCalledWith({ id: 'ws-1', newName: 'Botany 1900' });

    fireEvent.click(deleteBtn);
    expect(onDelete).toHaveBeenCalledWith('ws-1');
  });

  it('renders document rows without nested buttons and shows localized selection and removal controls', () => {
    const onSelect = vi.fn();
    const onRemove = vi.fn();

    renderWithProviders(
      <DocumentListItem
        document={sampleDoc}
        isSelected={true}
        onSelect={onSelect}
        onRemove={onRemove}
      />,
    );

    const selectBtn = screen.getByRole('button', {
      name: `scriptorium:selectDocumentLabel ${sampleDoc.title}`,
    });
    const removeBtn = screen.getByRole('button', { name: `common:remove ${sampleDoc.title}` });
    expect(selectBtn.contains(removeBtn)).toBe(false);
    expect(selectBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(selectBtn);
    expect(onSelect).toHaveBeenCalledTimes(1);
    fireEvent.click(removeBtn);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('uses localized confirmation copy when deleting a workset from ScriptoriumView', async () => {
    store.set(worksetsAtom, [sampleWorkset]);
    const showConfirmation = vi.fn();

    renderWithProviders(<ScriptoriumView showConfirmation={showConfirmation} />);

    const deleteBtn = await screen.findByRole('button', {
      name: 'common:delete: Botany Notes',
    });
    fireEvent.click(deleteBtn);

    expect(showConfirmation).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'scriptorium:deleteConfirmTitle',
        message: 'scriptorium:deleteConfirmMessage Botany Notes',
      }),
    );
  });

  it('searches texts via TanStack Query in AddDocumentModal with error retry recovery', async () => {
    vi.mocked(searchArchive)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce({
        response: { numFound: 1, start: 0, docs: [sampleDoc] },
      });

    const onAdd = vi.fn();
    const onClose = vi.fn();
    renderWithProviders(
      <AddDocumentModal workset={sampleWorkset} onAdd={onAdd} onClose={onClose} />,
    );

    fireEvent.change(screen.getByPlaceholderText('scriptorium:searchPlaceholder'), {
      target: { value: 'Botany "1900"' },
    });

    const retryBtn = await screen.findByRole('button', { name: 'common:retry' });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(
        vi
          .mocked(searchArchive)
          .mock.calls.some(
            ([q]) => q.includes('Botany \\"1900\\"') && q.includes('mediatype:(texts)'),
          ),
      ).toBe(true);
    });

    const addBtn = await screen.findByRole('button', { name: 'common:add' });
    fireEvent.click(addBtn);
    expect(onAdd).toHaveBeenCalledWith(sampleDoc);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
