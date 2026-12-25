import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Modal } from '@/components/ui/Modal';

vi.mock('@/hooks/useLanguage', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
}));

const pressEscape = () => fireEvent.keyDown(window, { key: 'Escape' });

describe('Modal', () => {
  afterEach(cleanup);

  it('is a labelled dialog that closes on Escape, the close button and the backdrop', () => {
    const onClose = vi.fn();
    render(
      <Modal title="Title" onClose={onClose}>
        Content
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Title' });

    pressEscape();
    fireEvent.click(screen.getByRole('button', { name: 'common:close' }));
    fireEvent.click(dialog.parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);

    fireEvent.click(screen.getByText('Content'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('closes only the top dialog on Escape', () => {
    const closeLower = vi.fn();
    const closeUpper = vi.fn();
    render(
      <>
        <Modal title="Lower" onClose={closeLower}>
          a
        </Modal>
        <Modal title="Upper" onClose={closeUpper}>
          b
        </Modal>
      </>,
    );
    pressEscape();
    expect(closeUpper).toHaveBeenCalledTimes(1);
    expect(closeLower).not.toHaveBeenCalled();
  });

  it('returns focus to the lower dialog when the upper one closes', async () => {
    const Harness = () => {
      const [isUpperOpen, setIsUpperOpen] = useState(false);
      return (
        <Modal title="Lower" onClose={vi.fn()}>
          <button type="button" onClick={() => setIsUpperOpen(true)}>
            open upper
          </button>
          {isUpperOpen && (
            <Modal title="Upper" onClose={() => setIsUpperOpen(false)}>
              <input data-autofocus aria-label="upper field" />
            </Modal>
          )}
        </Modal>
      );
    };
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'open upper' });
    opener.focus();
    fireEvent.click(opener);
    const field = await screen.findByRole('textbox', { name: 'upper field' });
    await waitFor(() => expect(document.activeElement).toBe(field));

    pressEscape();
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it('does not pass clicks on to the component that opened it', () => {
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <Modal title="Title" onClose={vi.fn()}>
          Content
        </Modal>
      </div>,
    );
    fireEvent.click(screen.getByText('Content'));
    expect(onParentClick).not.toHaveBeenCalled();
  });

  it('focuses the marked field once, keeps it on rerender, and restores focus afterwards', async () => {
    const Harness = () => {
      const [isOpen, setIsOpen] = useState(false);
      const [text, setText] = useState('');
      return (
        <>
          <button type="button" onClick={() => setIsOpen(true)}>
            open
          </button>
          {isOpen && (
            <Modal title="Title" onClose={() => setIsOpen(false)}>
              <input aria-label="first" />
              <input
                aria-label="field"
                data-autofocus
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </Modal>
          )}
        </>
      );
    };
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'open' });
    opener.focus();
    fireEvent.click(opener);

    const field = await screen.findByRole('textbox', { name: 'field' });
    await waitFor(() => expect(document.activeElement).toBe(field));
    expect(document.body.style.overflow).toBe('hidden');

    screen.getByRole('textbox', { name: 'first' }).focus();
    fireEvent.change(field, { target: { value: 'x' } });
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'first' }));

    pressEscape();
    await waitFor(() => expect(document.activeElement).toBe(opener));
    expect(document.body.style.overflow).toBe('');
  });
});
