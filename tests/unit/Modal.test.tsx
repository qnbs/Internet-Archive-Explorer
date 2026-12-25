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
      <Modal title="Titel" onClose={onClose}>
        Inhalt
      </Modal>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Titel' });

    pressEscape();
    fireEvent.click(screen.getByRole('button', { name: 'common:close' }));
    fireEvent.click(dialog.parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);

    fireEvent.click(screen.getByText('Inhalt'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('closes only the top dialog on Escape', () => {
    const closeLower = vi.fn();
    const closeUpper = vi.fn();
    render(
      <>
        <Modal title="Unten" onClose={closeLower}>
          a
        </Modal>
        <Modal title="Oben" onClose={closeUpper}>
          b
        </Modal>
      </>,
    );
    pressEscape();
    expect(closeUpper).toHaveBeenCalledTimes(1);
    expect(closeLower).not.toHaveBeenCalled();
  });

  it('does not pass clicks on to the component that opened it', () => {
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <Modal title="Titel" onClose={vi.fn()}>
          Inhalt
        </Modal>
      </div>,
    );
    fireEvent.click(screen.getByText('Inhalt'));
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
            <Modal title="Titel" onClose={() => setIsOpen(false)}>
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
