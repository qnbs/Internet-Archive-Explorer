import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ItemDetailFilesTab } from '@/components/ItemDetailFilesTab';
import type { ArchiveFile } from '@/types';

vi.mock('@/hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key }) }));

it('shows all files and fewer again, and the focus stays on the button', () => {
  const files = Array.from({ length: 30 }, (_, index) => ({
    name: `${index}.txt`,
    format: 'Text',
  }));
  render(<ItemDetailFilesTab files={files as ArchiveFile[]} itemIdentifier="many" />);
  expect(screen.getAllByRole('link')).toHaveLength(20);

  const button = screen.getByRole('button');
  button.focus();
  fireEvent.click(button);
  expect(screen.getAllByRole('link')).toHaveLength(30);
  expect(document.activeElement).toBe(screen.getByRole('button'));

  fireEvent.click(screen.getByRole('button'));
  expect(screen.getAllByRole('link')).toHaveLength(20);
});
