import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ReactNode, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { useModalFocusTrap } from '@/hooks/useModalFocusTrap';

function TrapFixture({
  isOpen,
  onClose,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  children?: ReactNode;
}) {
  const modalRef = useRef<HTMLDivElement>(null);
  useModalFocusTrap({ modalRef, isOpen, onClose });
  if (!isOpen) return null;
  return (
    <div ref={modalRef} role="dialog">
      <button type="button">First</button>
      <button type="button">Last</button>
      {children}
    </div>
  );
}

describe('useModalFocusTrap', () => {
  it('invokes onClose when Escape is pressed', () => {
    const onClose = vi.fn();
    render(<TrapFixture isOpen onClose={onClose} />);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('wraps Tab focus from last to first element', () => {
    render(<TrapFixture isOpen onClose={vi.fn()} />);
    const first = screen.getByRole('button', { name: 'First' });
    const last = screen.getByRole('button', { name: 'Last' });

    last.focus();
    fireEvent.keyDown(window, { key: 'Tab' });

    expect(document.activeElement).toBe(first);
  });

  it('takes the focus back if what had it goes away', async () => {
    const { rerender } = render(
      <TrapFixture isOpen onClose={vi.fn()}>
        <button type="button">Retry</button>
      </TrapFixture>,
    );
    const first = screen.getByRole('button', { name: 'First' });
    await waitFor(() => expect(document.activeElement).toBe(first));
    act(() => screen.getByRole('button', { name: 'Retry' }).focus());
    rerender(<TrapFixture isOpen onClose={vi.fn()} />);
    await waitFor(() => expect(document.activeElement).toBe(first));
  });

  it('keeps the focus inside if it is on something that only takes it for now', async () => {
    render(
      <TrapFixture isOpen onClose={vi.fn()}>
        <p tabIndex={-1} data-autofocus>
          Loading
        </p>
      </TrapFixture>,
    );
    await waitFor(() => expect(document.activeElement).toBe(screen.getByText('Loading')));
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'First' }));
  });

  it('takes the focus as soon as there is something to take it', async () => {
    const Late = ({ children }: { children?: ReactNode }) => {
      const modalRef = useRef<HTMLDivElement>(null);
      useModalFocusTrap({ modalRef, isOpen: true, onClose: vi.fn() });
      return <div ref={modalRef}>{children}</div>;
    };
    const Page = ({ children }: { children?: ReactNode }) => (
      <>
        <button type="button">Opener</button>
        <Late>{children}</Late>
      </>
    );
    const { rerender } = render(<Page />);
    const opener = screen.getByRole('button', { name: 'Opener' });
    act(() => opener.focus());
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(document.activeElement).toBe(opener);
    rerender(
      <Page>
        <button type="button">Late</button>
      </Page>,
    );
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Late' })),
    );
  });

  it('also wraps if buttons follow at which Tab does not stop', () => {
    render(
      <TrapFixture isOpen onClose={vi.fn()}>
        <button type="button" tabIndex={-1}>
          Next line
        </button>
      </TrapFixture>,
    );
    screen.getByRole('button', { name: 'Last' }).focus();
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'First' }));
  });
});
